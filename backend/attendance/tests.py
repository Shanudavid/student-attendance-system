from datetime import timedelta

from django.contrib.auth.models import User
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Attendance, Course, Department, Student, Subject


# These tests check login and the department rules used by the API.
class AttendanceApiTests(APITestCase):
    def setUp(self):
        self.course = Course.objects.create(name="B.E")
        self.own_department = Department.objects.create(course=self.course, name="CSE")
        self.other_department = Department.objects.create(course=self.course, name="ECE")
        self.subject = Subject.objects.create(department=self.own_department, name="Mathematics")
        self.professor = User.objects.create_user(username="professor", password="professor-pass-123")
        self.professor.assigned_departments.add(self.own_department)
        self.second_professor = User.objects.create_user(
            username="second-professor",
            password="second-pass-123",
        )
        self.second_professor.assigned_departments.add(self.own_department)
        self.admin = User.objects.create_superuser(
            username="admin",
            email="admin@example.com",
            password="admin-pass-123",
        )
        self.own_student = Student.objects.create(
            roll_no="BE001",
            name="Own Student",
            department=self.own_department,
        )
        self.other_student = Student.objects.create(
            roll_no="BE002",
            name="Other Student",
            department=self.other_department,
        )

    def test_login_returns_a_professor_token(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "professor", "password": "professor-pass-123"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["role"], "professor")
        self.assertTrue(response.data["token"])

    def test_login_uses_a_secure_standard_message_for_invalid_credentials(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "professor", "password": "incorrect-password"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error"], "Invalid email or password.")

    def test_login_reports_required_credentials_with_standard_messages(self):
        username_response = self.client.post(
            "/api/auth/login/",
            {"username": "  ", "password": "some-password"},
            format="json",
        )
        password_response = self.client.post(
            "/api/auth/login/",
            {"username": "professor", "password": ""},
            format="json",
        )

        self.assertEqual(username_response.data["username"], "Username is required.")
        self.assertEqual(password_response.data["password"], "Password is required.")

    def test_professor_only_sees_students_in_assigned_departments(self):
        self.client.force_authenticate(user=self.professor)

        response = self.client.get("/api/students/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]["id"], self.own_student.id)

    def test_professor_gets_forbidden_for_an_unassigned_department(self):
        self.client.force_authenticate(user=self.professor)

        student_response = self.client.get(
            f"/api/students/?department={self.other_department.id}"
        )
        attendance_response = self.client.get(
            f"/api/attendance/?department={self.other_department.id}"
        )

        self.assertEqual(student_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(attendance_response.status_code, status.HTTP_403_FORBIDDEN)

    def test_professor_cannot_add_a_student(self):
        self.client.force_authenticate(user=self.professor)

        response = self.client.post(
            "/api/students/",
            {
                "roll_no": "BE003",
                "name": "Admin Managed Student",
                "email": "",
                "department": self.own_department.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(Student.objects.filter(roll_no="BE003").exists())

    def test_admin_can_add_a_student(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.post(
            "/api/students/",
            {
                "roll_no": "BE003",
                "name": "Admin Added Student",
                "email": "",
                "department": self.own_department.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(Student.objects.filter(roll_no="BE003").exists())

    def test_student_names_and_emails_are_validated_and_trimmed(self):
        self.client.force_authenticate(user=self.admin)
        invalid_name = self.client.post(
            "/api/students/",
            {"roll_no": "BE003", "name": "123 Student", "email": "", "department": self.own_department.id},
            format="json",
        )
        whitespace_name = self.client.post(
            "/api/students/",
            {"roll_no": "BE006", "name": "   ", "email": "", "department": self.own_department.id},
            format="json",
        )
        invalid_email = self.client.post(
            "/api/students/",
            {"roll_no": "BE004", "name": "Valid Student", "email": "not-an-email", "department": self.own_department.id},
            format="json",
        )
        valid_name = self.client.post(
            "/api/students/",
            {"roll_no": "BE005", "name": "  Anne-Marie O'Neil  ", "email": " student@example.com ", "department": self.own_department.id},
            format="json",
        )

        self.assertEqual(invalid_name.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(whitespace_name.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(invalid_email.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(invalid_name.data["name"][0], "Please enter a valid name.")
        self.assertEqual(whitespace_name.data["name"][0], "Name is required.")
        self.assertEqual(invalid_email.data["email"][0], "Please enter a valid email address.")
        self.assertEqual(valid_name.status_code, status.HTTP_201_CREATED)
        student = Student.objects.get(roll_no="BE005")
        self.assertEqual(student.name, "Anne-Marie O'Neil")
        self.assertEqual(student.email, "student@example.com")

    def test_course_department_and_subject_names_reject_whitespace_only_values(self):
        self.client.force_authenticate(user=self.admin)
        course_response = self.client.post("/api/courses/", {"name": "   "}, format="json")
        department_response = self.client.post(
            "/api/departments/",
            {"name": "   ", "course": self.course.id},
            format="json",
        )
        subject_response = self.client.post(
            "/api/subjects/",
            {"name": "   ", "department": self.own_department.id},
            format="json",
        )

        self.assertEqual(course_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(department_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(subject_response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_admin_can_update_an_existing_student(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.put(
            f"/api/students/{self.own_student.id}/",
            {
                "roll_no": "BE001-EDITED",
                "name": "Updated Student",
                "email": "updated@example.com",
                "department": self.other_department.id,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.own_student.refresh_from_db()
        self.assertEqual(self.own_student.roll_no, "BE001-EDITED")
        self.assertEqual(self.own_student.name, "Updated Student")
        self.assertEqual(self.own_student.email, "updated@example.com")
        self.assertEqual(self.own_student.department, self.other_department)
        self.assertEqual(response.data["name"], "Updated Student")

    def test_admin_can_update_professor_details_and_departments(self):
        self.client.force_authenticate(user=self.admin)
        list_response = self.client.get("/api/professors/")

        self.assertEqual(list_response.status_code, status.HTTP_200_OK)
        self.assertEqual(list_response.data[0]["departments"], [self.own_department.id])

        response = self.client.put(
            f"/api/professors/{self.professor.id}/",
            {
                "username": self.professor.username,
                "first_name": "Updated",
                "last_name": "Professor",
                "email": "updated-professor@example.com",
                "departments": [self.other_department.id],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.professor.refresh_from_db()
        self.assertEqual(self.professor.first_name, "Updated")
        self.assertEqual(self.professor.last_name, "Professor")
        self.assertEqual(self.professor.email, "updated-professor@example.com")
        self.assertEqual(
            list(self.professor.assigned_departments.values_list("id", flat=True)),
            [self.other_department.id],
        )
        self.assertEqual(response.data["departments"], [self.other_department.id])

    def test_professor_creation_requires_valid_names_email_and_password(self):
        self.client.force_authenticate(user=self.admin)
        invalid_response = self.client.post(
            "/api/professors/",
            {
                "username": "new-professor",
                "password": "weakpass",
                "first_name": "New2",
                "last_name": "Professor",
                "email": "bad-email",
                "departments": [self.own_department.id],
            },
            format="json",
        )
        valid_response = self.client.post(
            "/api/professors/",
            {
                "username": "new-professor",
                "password": "StrongPass1!",
                "first_name": "  Anne-Marie ",
                "last_name": " O'Neil ",
                "email": " professor@example.com ",
                "departments": [self.own_department.id],
            },
            format="json",
        )

        self.assertEqual(invalid_response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", invalid_response.data)
        self.assertIn("first_name", invalid_response.data)
        self.assertIn("email", invalid_response.data)
        self.assertEqual(invalid_response.data["first_name"][0], "Please enter a valid name.")
        self.assertEqual(invalid_response.data["email"][0], "Please enter a valid email address.")
        self.assertEqual(invalid_response.data["password"][0], "Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.")
        self.assertEqual(valid_response.status_code, status.HTTP_201_CREATED)
        created = User.objects.get(username="new-professor")
        self.assertEqual(created.first_name, "Anne-Marie")
        self.assertEqual(created.last_name, "O'Neil")
        self.assertEqual(created.email, "professor@example.com")

    def test_professor_password_change_is_optional_but_validated_when_provided(self):
        self.client.force_authenticate(user=self.admin)
        weak_password = self.client.put(
            f"/api/professors/{self.professor.id}/",
            {
                "username": self.professor.username,
                "first_name": "Ada",
                "last_name": "Lovelace",
                "password": "weakpass",
                "departments": [self.own_department.id],
            },
            format="json",
        )
        unchanged_password = self.client.put(
            f"/api/professors/{self.professor.id}/",
            {
                "username": self.professor.username,
                "first_name": "Ada",
                "last_name": "Lovelace",
                "departments": [self.own_department.id],
            },
            format="json",
        )

        self.assertEqual(weak_password.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("password", weak_password.data)
        self.assertEqual(unchanged_password.status_code, status.HTTP_200_OK)

    def test_admin_can_view_students_but_cannot_open_attendance(self):
        self.client.force_authenticate(user=self.admin)

        student_response = self.client.get("/api/students/")
        attendance_response = self.client.get("/api/attendance/")

        self.assertEqual(student_response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(student_response.data), 2)
        self.assertEqual(attendance_response.status_code, status.HTTP_403_FORBIDDEN)

    def test_bulk_attendance_saves_records_for_assigned_students(self):
        self.subject.professor = self.professor
        self.subject.save(update_fields=["professor"])
        self.client.force_authenticate(user=self.professor)
        attendance_date = timezone.localdate()

        response = self.client.post(
            "/api/attendance/bulk/",
            {
                "date": attendance_date.isoformat(),
                "subject": self.subject.id,
                "records": [{"student": self.own_student.id, "status": "Present"}],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(
            Attendance.objects.filter(
                student=self.own_student,
                date=attendance_date,
                status="Present",
            ).exists()
        )

    def test_bulk_attendance_rejects_future_dates(self):
        self.subject.professor = self.professor
        self.subject.save(update_fields=["professor"])
        self.client.force_authenticate(user=self.professor)
        future_date = timezone.localdate() + timedelta(days=1)

        response = self.client.post(
            "/api/attendance/bulk/",
            {
                "date": future_date.isoformat(),
                "subject": self.subject.id,
                "records": [{"student": self.own_student.id, "status": "Present"}],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_history_shows_subject_totals_for_the_selected_date(self):
        self.subject.professor = self.professor
        self.subject.save(update_fields=["professor"])
        self.client.force_authenticate(user=self.professor)
        attendance_date = timezone.localdate()
        Attendance.objects.create(
            student=self.own_student,
            subject=self.subject,
            date=attendance_date,
            status="Absent",
        )

        response = self.client.get(
            f"/api/attendance/history/?date={attendance_date.isoformat()}"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data[0]["subject"], "Mathematics")
        self.assertEqual(response.data[0]["total_students"], 1)
        self.assertEqual(response.data[0]["absent_students"], 1)

    def test_professor_can_choose_a_free_subject_in_an_assigned_department(self):
        self.client.force_authenticate(user=self.professor)

        response = self.client.post(f"/api/subjects/{self.subject.id}/choose/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.subject.refresh_from_db()
        self.assertEqual(self.subject.professor, self.professor)

    def test_second_professor_cannot_choose_a_taken_subject(self):
        self.subject.professor = self.professor
        self.subject.save(update_fields=["professor"])
        self.client.force_authenticate(user=self.second_professor)

        response = self.client.post(f"/api/subjects/{self.subject.id}/choose/")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(response.data["error"], "This subject is already taken")

    def test_professor_cannot_choose_a_subject_outside_assigned_departments(self):
        other_subject = Subject.objects.create(
            department=self.other_department,
            name="Signals",
        )
        self.client.force_authenticate(user=self.professor)

        response = self.client.post(f"/api/subjects/{other_subject.id}/choose/")

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_professor_cannot_mark_attendance_for_another_professors_subject(self):
        self.subject.professor = self.second_professor
        self.subject.save(update_fields=["professor"])
        self.client.force_authenticate(user=self.professor)

        response = self.client.post(
            "/api/attendance/bulk/",
            {
                "date": timezone.localdate().isoformat(),
                "subject": self.subject.id,
                "records": [{"student": self.own_student.id, "status": "Present"}],
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_can_release_a_subject_for_another_professor(self):
        self.subject.professor = self.professor
        self.subject.save(update_fields=["professor"])
        self.client.force_authenticate(user=self.admin)

        release_response = self.client.post(f"/api/subjects/{self.subject.id}/release/")
        self.client.force_authenticate(user=self.second_professor)
        choose_response = self.client.post(f"/api/subjects/{self.subject.id}/choose/")

        self.assertEqual(release_response.status_code, status.HTTP_200_OK)
        self.assertEqual(choose_response.status_code, status.HTTP_200_OK)
        self.subject.refresh_from_db()
        self.assertEqual(self.subject.professor, self.second_professor)
