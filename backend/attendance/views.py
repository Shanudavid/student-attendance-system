from django.contrib.auth import authenticate
from django.contrib.auth.models import User
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from django.utils.dateparse import parse_date
from rest_framework import status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from rest_framework.response import Response

from .models import Attendance, Course, Department, Student, Subject
from .permissions import (
    IsAdminOrProfessorReadOnly,
    IsAdminOrReadOnly,
    IsProfessor,
    allowed_departments,
)
from .serializers import (
    AttendanceSerializer,
    CourseSerializer,
    DepartmentSerializer,
    ProfessorSerializer,
    StudentSerializer,
    SubjectSerializer,
)

LOW_ATTENDANCE_PERCENT = 55


# This view checks staff credentials and returns a token for the frontend.
@api_view(["POST"])
@permission_classes([AllowAny])
def login(request):
    username = str(request.data.get("username", "")).strip()
    password = request.data.get("password", "")
    if not username:
        return Response({"username": "Username is required."}, status=status.HTTP_400_BAD_REQUEST)
    if not password:
        return Response({"password": "Password is required."}, status=status.HTTP_400_BAD_REQUEST)
    user = authenticate(username=username, password=password)
    if user is None:
        return Response({"error": "Invalid email or password."}, status=status.HTTP_400_BAD_REQUEST)
    token, _ = Token.objects.get_or_create(user=user)
    role = "admin" if user.is_staff else "professor"
    display_name = user.get_full_name() or user.username
    return Response({
        "token": token.key,
        "username": user.username,
        "name": display_name,
        "role": role,
    })


# This view returns the signed-in user's basic profile and assigned departments.
@api_view(["GET"])
def profile(request):
    departments = allowed_departments(request.user).select_related("course")
    department_names = [str(department) for department in departments]
    return Response({
        "username": request.user.username,
        "name": request.user.get_full_name() or request.user.username,
        "first_name": request.user.first_name,
        "last_name": request.user.last_name,
        "email": request.user.email,
        "role": "admin" if request.user.is_staff else "professor",
        "departments": department_names,
    })


# This viewset lets admins manage courses and professors read their own courses.
class CourseViewSet(viewsets.ModelViewSet):
    serializer_class = CourseSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        courses = Course.objects.all()
        if not self.request.user.is_staff:
            courses = courses.filter(departments__in=allowed_departments(self.request.user)).distinct()
        return courses


# This viewset lets admins manage departments and professors see assigned ones.
class DepartmentViewSet(viewsets.ModelViewSet):
    serializer_class = DepartmentSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        departments = allowed_departments(self.request.user)
        course_id = self.request.query_params.get("course")
        if course_id:
            departments = departments.filter(course_id=course_id)
        return departments.select_related("course")


# This viewset lets admins manage subjects and professors claim assigned subjects.
class SubjectViewSet(viewsets.ModelViewSet):
    serializer_class = SubjectSerializer
    permission_classes = [IsAdminOrReadOnly]

    def get_queryset(self):
        subjects = Subject.objects.filter(
            department__in=allowed_departments(self.request.user)
        ).select_related("department", "professor")
        department_id = self.request.query_params.get("department")
        if department_id:
            if not allowed_departments(self.request.user).filter(id=department_id).exists():
                raise PermissionDenied("You are not assigned to this department.")
            subjects = subjects.filter(department_id=department_id)
        return subjects

    def get_permissions(self):
        if self.action == "choose":
            return [IsProfessor()]
        if self.action == "release":
            return [IsAuthenticated()]
        return super().get_permissions()

    # This action claims a free subject with one conditional database update.
    @action(detail=True, methods=["post"])
    def choose(self, request, pk=None):
        subject = Subject.objects.filter(id=pk).first()
        if subject is None:
            return Response({"error": "Subject not found."}, status=404)
        if not allowed_departments(request.user).filter(id=subject.department_id).exists():
            raise PermissionDenied("You are not assigned to this subject's department.")
        if subject.professor_id:
            return Response({"error": "This subject is already taken"}, status=400)

        with transaction.atomic():
            updated_rows = Subject.objects.filter(
                id=pk,
                professor__isnull=True,
            ).update(professor=request.user)
        if not updated_rows:
            return Response({"error": "This subject is already taken"}, status=400)

        subject.refresh_from_db()
        return Response(self.get_serializer(subject).data)

    # This action lets the subject owner or an admin make the subject free again.
    @action(detail=True, methods=["post"])
    def release(self, request, pk=None):
        subject = Subject.objects.filter(id=pk).first()
        if subject is None:
            return Response({"error": "Subject not found."}, status=404)
        if not request.user.is_staff and subject.professor_id != request.user.id:
            raise PermissionDenied("Only the subject owner or an admin can release it.")
        subject.professor = None
        subject.save(update_fields=["professor"])
        return Response(self.get_serializer(subject).data)


# This viewset lets admins manage professor accounts and department assignments.
class ProfessorViewSet(viewsets.ModelViewSet):
    serializer_class = ProfessorSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        return User.objects.filter(is_staff=False, is_superuser=False).prefetch_related("assigned_departments")


# This viewset lets admins manage students and professors read assigned students.
class StudentViewSet(viewsets.ModelViewSet):
    serializer_class = StudentSerializer
    permission_classes = [IsAdminOrProfessorReadOnly]

    def get_queryset(self):
        departments = allowed_departments(self.request.user)
        department_id = self.request.query_params.get("department")
        course_id = self.request.query_params.get("course")
        if department_id:
            if not departments.filter(id=department_id).exists():
                raise PermissionDenied("You are not assigned to this department.")
        students = Student.objects.filter(department__in=departments)
        if department_id:
            students = students.filter(department_id=department_id)
        if course_id:
            students = students.filter(department__course_id=course_id)
        return students.select_related("department", "department__course")

    # This check prevents student records from being saved in an unavailable department.
    def _check_department(self, department_id):
        if not allowed_departments(self.request.user).filter(id=department_id).exists():
            raise PermissionDenied("You are not assigned to this department.")

    def perform_create(self, serializer):
        self._check_department(serializer.validated_data["department"].id)
        serializer.save()

    def perform_update(self, serializer):
        self._check_department(serializer.validated_data.get("department", serializer.instance.department).id)
        serializer.save()


# This viewset shows and changes attendance for the professor's owned subjects.
class AttendanceViewSet(viewsets.ModelViewSet):
    serializer_class = AttendanceSerializer
    permission_classes = [IsProfessor]

    def get_queryset(self):
        records = Attendance.objects.filter(
            student__department__in=allowed_departments(self.request.user),
            subject__professor=self.request.user,
        ).select_related("student", "student__department", "subject")
        date = self.request.query_params.get("date")
        department_id = self.request.query_params.get("department")
        subject_id = self.request.query_params.get("subject")
        if department_id and not allowed_departments(self.request.user).filter(id=department_id).exists():
            raise PermissionDenied("You are not assigned to this department.")
        if subject_id and not Subject.objects.filter(
            id=subject_id, professor=self.request.user
        ).exists():
            raise PermissionDenied("You are not assigned to this subject.")
        if date:
            records = records.filter(date=date)
        if department_id:
            records = records.filter(student__department_id=department_id)
        if subject_id:
            records = records.filter(subject_id=subject_id)
        return records

    def perform_create(self, serializer):
        student = serializer.validated_data["student"]
        subject = serializer.validated_data["subject"]
        date = serializer.validated_data["date"]
        if date > timezone.localdate():
            raise PermissionDenied("Attendance cannot be marked for a future date.")
        if student.department_id != subject.department_id:
            raise PermissionDenied("The subject and student must belong to the same department.")
        if not allowed_departments(self.request.user).filter(id=student.department_id).exists():
            raise PermissionDenied("You are not assigned to this student's department.")
        if subject.professor_id != self.request.user.id:
            raise PermissionDenied("You do not own this subject.")
        serializer.save()

    def perform_update(self, serializer):
        student = serializer.validated_data.get("student", serializer.instance.student)
        subject = serializer.validated_data.get("subject", serializer.instance.subject)
        date = serializer.validated_data.get("date", serializer.instance.date)
        if date > timezone.localdate():
            raise PermissionDenied("Attendance cannot be marked for a future date.")
        if student.department_id != subject.department_id:
            raise PermissionDenied("The subject and student must belong to the same department.")
        if not allowed_departments(self.request.user).filter(id=student.department_id).exists():
            raise PermissionDenied("You are not assigned to this student's department.")
        if subject.professor_id != self.request.user.id:
            raise PermissionDenied("You do not own this subject.")
        serializer.save()

    # This action saves a department's attendance together as one transaction.
    @action(detail=False, methods=["post"])
    def bulk(self, request):
        date = request.data.get("date")
        records = request.data.get("records", [])
        subject_id = request.data.get("subject")
        if not subject_id:
            return Response({"error": "subject is required."}, status=400)
        if not date or not parse_date(date):
            return Response({"error": "date must use YYYY-MM-DD format."}, status=400)
        if parse_date(date) > timezone.localdate():
            return Response({"error": "Attendance cannot be marked for a future date."}, status=400)
        subject = Subject.objects.filter(
            id=subject_id,
            professor=request.user,
            department__in=allowed_departments(request.user),
        ).first()
        if subject is None:
            raise PermissionDenied("You do not own this subject.")
        if not isinstance(records, list) or not records:
            return Response({"error": "date and records are required."}, status=400)
        if any(not isinstance(record, dict) for record in records):
            return Response({"error": "Each record must include a student and status."}, status=400)

        student_ids = [record.get("student") for record in records]
        if len(student_ids) != len(set(student_ids)):
            return Response({"error": "A student can only appear once in this request."}, status=400)
        students = Student.objects.filter(id__in=student_ids)
        if students.count() != len(set(student_ids)):
            return Response({"error": "One or more students were not found."}, status=400)
        allowed_ids = set(
            students.filter(department__in=allowed_departments(request.user)).values_list("id", flat=True)
        )
        if allowed_ids != set(student_ids):
            raise PermissionDenied("One or more students are outside your assigned departments.")
        if students.exclude(department_id=subject.department_id).exists():
            raise PermissionDenied("The subject and students must belong to the same department.")
        for record in records:
            if record.get("status") not in ["Present", "Absent"]:
                return Response({"error": "Status must be Present or Absent."}, status=400)

        with transaction.atomic():
            for record in records:
                Attendance.objects.update_or_create(
                    student_id=record["student"],
                    subject=subject,
                    date=date,
                    defaults={"status": record["status"]},
                )
        return Response({"message": f"Saved attendance for {len(records)} students."})

    # This action groups one date's records by department and subject for the history page.
    @action(detail=False, methods=["get"])
    def history(self, request):
        history_date = request.query_params.get("date")
        if not history_date or not parse_date(history_date):
            return Response({"error": "date must use YYYY-MM-DD format."}, status=400)

        rows = self.get_queryset().filter(date=history_date).values(
            "student__department__course__name",
            "student__department__name",
            "subject__name",
        ).annotate(
            total_students=Count("student", distinct=True),
            present_students=Count("student", filter=Q(status="Present"), distinct=True),
            absent_students=Count("student", filter=Q(status="Absent"), distinct=True),
        ).order_by("student__department__course__name", "student__department__name", "subject__name")

        history = []
        for row in rows:
            history.append({
                "date": history_date,
                "department": (
                    f"{row['student__department__course__name']} - "
                    f"{row['student__department__name']}"
                ),
                "subject": row["subject__name"],
                "total_students": row["total_students"],
                "present_students": row["present_students"],
                "absent_students": row["absent_students"],
            })
        return Response(history)

    # This action returns per-student totals with optional course and date filters.
    @action(detail=False, methods=["get"])
    def report(self, request):
        owned_subjects = Subject.objects.filter(professor=request.user)
        students = Student.objects.filter(
            department__in=owned_subjects.values("department_id")
        ).select_related("department", "department__course")
        course_id = request.query_params.get("course")
        department_id = request.query_params.get("department")
        subject_id = request.query_params.get("subject")
        if department_id and not allowed_departments(request.user).filter(id=department_id).exists():
            raise PermissionDenied("You are not assigned to this department.")
        if subject_id and not owned_subjects.filter(id=subject_id).exists():
            raise PermissionDenied("You do not own this subject.")
        if course_id:
            students = students.filter(department__course_id=course_id)
        if department_id:
            students = students.filter(department_id=department_id)

        from_date = request.query_params.get("from")
        to_date = request.query_params.get("to")
        if from_date and not parse_date(from_date):
            return Response({"error": "from must use YYYY-MM-DD format."}, status=400)
        if to_date and not parse_date(to_date):
            return Response({"error": "to must use YYYY-MM-DD format."}, status=400)
        attendance_filter = Q(attendances__subject__professor=request.user)
        if subject_id:
            attendance_filter &= Q(attendances__subject_id=subject_id)
        if from_date:
            attendance_filter &= Q(attendances__date__gte=from_date)
        if to_date:
            attendance_filter &= Q(attendances__date__lte=to_date)
        students = students.annotate(
            total=Count("attendances", filter=attendance_filter),
            present=Count("attendances", filter=attendance_filter & Q(attendances__status="Present")),
        )
        report_rows = []
        for student in students:
            total = student.total
            present = student.present
            percentage = round(present * 100 / total, 1) if total else 0
            report_rows.append({
                "id": student.id,
                "roll_no": student.roll_no,
                "name": student.name,
                "course": student.department.course.name,
                "department": student.department.name,
                "total": total,
                "present": present,
                "absent": total - present,
                "percentage": percentage,
            })
        return Response(report_rows)


# This endpoint summarizes today's attendance for the signed-in user's departments.
@api_view(["GET"])
def dashboard(request):
    today = timezone.localdate()
    if request.user.is_staff:
        all_subjects = Subject.objects.select_related(
            "department__course", "professor"
        )
        subject_rows = []
        for subject in all_subjects:
            subject_rows.append({
                "id": subject.id,
                "course": subject.department.course.name,
                "department": subject.department.name,
                "subject": subject.name,
                "professor": subject.professor.get_full_name() or subject.professor.username
                if subject.professor else "Not chosen",
            })
        return Response({
            "role": "admin",
            "total_courses": Course.objects.count(),
            "total_departments": Department.objects.count(),
            "total_professors": User.objects.filter(is_staff=False, is_superuser=False).count(),
            "total_subjects": all_subjects.count(),
            "subject_rows": subject_rows,
        })

    owned_subjects = Subject.objects.filter(professor=request.user)
    departments = Department.objects.filter(subjects__professor=request.user).distinct()
    students = Student.objects.filter(department__in=departments)
    student_total = students.count()
    today_records = Attendance.objects.filter(subject__professor=request.user, date=today)
    today_present = today_records.filter(status="Present").count()
    today_absent = today_records.filter(status="Absent").count()
    today_marked = today_present + today_absent
    student_attendance = students.annotate(
        total=Count(
            "attendances",
            filter=Q(attendances__subject__professor=request.user),
        ),
        present=Count(
            "attendances",
            filter=Q(attendances__subject__professor=request.user, attendances__status="Present"),
        ),
    )
    below_threshold = 0
    for student in student_attendance:
        if student.total and student.present * 100 < student.total * LOW_ATTENDANCE_PERCENT:
            below_threshold += 1

    subject_totals = owned_subjects.select_related(
        "department__course"
    ).annotate(
        student_total=Count("department__students", distinct=True),
        today_present=Count(
            "attendances",
            filter=Q(attendances__date=today, attendances__status="Present"),
            distinct=True,
        ),
        today_absent=Count(
            "attendances",
            filter=Q(attendances__date=today, attendances__status="Absent"),
            distinct=True,
        ),
    )
    subject_rows = []
    for subject in subject_totals:
        subject_rows.append({
            "id": subject.id,
            "course": subject.department.course.name,
            "department": subject.department.name,
            "subject": subject.name,
            "students": subject.student_total,
            "present": subject.today_present,
            "absent": subject.today_absent,
        })

    return Response({
        "role": "professor",
        "total_students": student_total,
        "today_present": today_present,
        "today_absent": today_absent,
        "today_percentage": round(today_present * 100 / today_marked, 1) if today_marked else 0,
        "total_courses": Course.objects.filter(departments__subjects__professor=request.user).distinct().count(),
        "total_departments": departments.count(),
        "my_subjects": owned_subjects.count(),
        "below_threshold": below_threshold,
        "subject_rows": subject_rows,
    })
