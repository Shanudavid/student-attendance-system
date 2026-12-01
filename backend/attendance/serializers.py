from django.contrib.auth.models import User
from django.core.validators import RegexValidator
from rest_framework import serializers

from .models import Attendance, Course, Department, Student, Subject

PERSON_NAME_VALIDATOR = RegexValidator(
    regex=r"^[^\W\d_]+(?:[ '-][^\W\d_]+)*$",
    message="Please enter a valid name.",
)


# This serializer reads and writes course names.
class CourseSerializer(serializers.ModelSerializer):
    name = serializers.CharField(
        max_length=50,
        trim_whitespace=True,
        error_messages={
            "required": "Name is required.",
            "blank": "Name is required.",
            "invalid": "Please enter a valid name.",
        },
    )

    class Meta:
        model = Course
        fields = ["id", "name"]


# This serializer includes the course name and assigned professor names.
class DepartmentSerializer(serializers.ModelSerializer):
    name = serializers.CharField(
        max_length=100,
        trim_whitespace=True,
        error_messages={
            "required": "Name is required.",
            "blank": "Name is required.",
            "invalid": "Please enter a valid name.",
        },
    )
    course_name = serializers.CharField(source="course.name", read_only=True)
    professor_usernames = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = ["id", "course", "course_name", "name", "professor_usernames"]

    def get_professor_usernames(self, department):
        return list(department.professors.values_list("username", flat=True))


# This serializer returns course and department details with each student.
class StudentSerializer(serializers.ModelSerializer):
    name = serializers.CharField(
        max_length=100,
        validators=[PERSON_NAME_VALIDATOR],
        trim_whitespace=True,
        error_messages={"required": "Name is required.", "blank": "Name is required."},
    )
    email = serializers.EmailField(
        max_length=254,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        error_messages={"invalid": "Please enter a valid email address."},
    )
    department_name = serializers.CharField(source="department.name", read_only=True)
    course = serializers.IntegerField(source="department.course_id", read_only=True)
    course_name = serializers.CharField(source="department.course.name", read_only=True)

    class Meta:
        model = Student
        fields = [
            "id", "roll_no", "name", "email", "department",
            "department_name", "course", "course_name",
        ]


# This serializer returns a subject and the department where it is taught.
class SubjectSerializer(serializers.ModelSerializer):
    name = serializers.CharField(
        max_length=100,
        trim_whitespace=True,
        error_messages={
            "required": "Name is required.",
            "blank": "Name is required.",
            "invalid": "Please enter a valid name.",
        },
    )
    department_name = serializers.CharField(source="department.name", read_only=True)
    professor_name = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()

    class Meta:
        model = Subject
        fields = [
            "id", "department", "department_name", "name",
            "professor_name", "is_mine",
        ]

    def get_is_mine(self, subject):
        request = self.context.get("request")
        return bool(request and subject.professor_id == request.user.id)

    def get_professor_name(self, subject):
        if subject.professor is None:
            return None
        return subject.professor.get_full_name() or subject.professor.username


# This serializer provides student names in attendance lists and reports.
class AttendanceSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source="student.name", read_only=True)
    roll_no = serializers.CharField(source="student.roll_no", read_only=True)
    department_name = serializers.CharField(source="student.department.name", read_only=True)
    subject_name = serializers.CharField(source="subject.name", read_only=True)

    class Meta:
        model = Attendance
        fields = [
            "id", "student", "student_name", "roll_no", "department_name",
            "subject", "subject_name", "date", "status",
        ]


# This serializer creates professors and updates their assigned departments.
class ProfessorSerializer(serializers.ModelSerializer):
    first_name = serializers.CharField(
        max_length=150,
        validators=[PERSON_NAME_VALIDATOR],
        trim_whitespace=True,
        error_messages={"required": "Name is required.", "blank": "Name is required."},
    )
    last_name = serializers.CharField(
        max_length=150,
        validators=[PERSON_NAME_VALIDATOR],
        trim_whitespace=True,
        error_messages={"required": "Name is required.", "blank": "Name is required."},
    )
    email = serializers.EmailField(
        max_length=254,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        error_messages={"invalid": "Please enter a valid email address."},
    )
    password = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        trim_whitespace=False,
        error_messages={"required": "Password is required.", "blank": "Password is required."},
    )
    departments = serializers.PrimaryKeyRelatedField(
        source="assigned_departments",
        many=True,
        queryset=Department.objects.all(),
        required=False,
    )
    department_names = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "password", "first_name", "last_name",
            "email", "departments", "department_names",
        ]

    def get_department_names(self, professor):
        return [str(department) for department in professor.assigned_departments.all()]

    # This check makes a password mandatory only when a professor is created.
    def validate(self, data):
        if self.instance is None and not data.get("password"):
            raise serializers.ValidationError({"password": "Password is required."})
        return data

    def validate_password(self, value):
        if not value and self.instance is not None:
            return value
        if (
            len(value) < 8
            or not any("A" <= character <= "Z" for character in value)
            or not any("a" <= character <= "z" for character in value)
            or not any("0" <= character <= "9" for character in value)
            or not any(not character.isalnum() for character in value if not character.isspace())
        ):
            raise serializers.ValidationError(
                "Password must be at least 8 characters and include uppercase, lowercase, "
                "a number, and a special character."
            )
        return value

    def create(self, validated_data):
        departments = validated_data.pop("assigned_departments", [])
        password = validated_data.pop("password")
        professor = User(**validated_data)
        professor.is_staff = False
        professor.set_password(password)
        professor.save()
        professor.assigned_departments.set(departments)
        return professor

    def update(self, professor, validated_data):
        departments = validated_data.pop("assigned_departments", None)
        password = validated_data.pop("password", None)
        for field, value in validated_data.items():
            setattr(professor, field, value)
        if password:
            professor.set_password(password)
        professor.save()
        if departments is not None:
            professor.assigned_departments.set(departments)
        return professor
