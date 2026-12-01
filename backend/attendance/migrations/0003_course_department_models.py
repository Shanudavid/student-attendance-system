from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


def move_students_to_departments(apps, schema_editor):
    Course = apps.get_model("attendance", "Course")
    Department = apps.get_model("attendance", "Department")
    Student = apps.get_model("attendance", "Student")

    for student in Student.objects.all():
        old_course = (student.old_course or "BTech").strip().lower()
        course_name = "B.E" if old_course in ["be", "b.e", "b.e."] else "B.Tech"
        course, _ = Course.objects.get_or_create(name=course_name)
        department_name = (student.old_department or "Unassigned").strip() or "Unassigned"
        department, _ = Department.objects.get_or_create(course=course, name=department_name)
        student.department = department
        student.save(update_fields=["department"])


class Migration(migrations.Migration):
    dependencies = [
        ("attendance", "0002_course_department"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.RenameField("student", "department", "old_department"),
        migrations.RenameField("student", "course", "old_course"),
        migrations.CreateModel(
            name="Course",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=50, unique=True)),
            ],
            options={"ordering": ["name"]},
        ),
        migrations.CreateModel(
            name="Department",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=100)),
                ("course", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="departments", to="attendance.course")),
                ("professors", models.ManyToManyField(blank=True, related_name="assigned_departments", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ["course__name", "name"], "unique_together": {("course", "name")}},
        ),
        migrations.AddField(
            model_name="student",
            name="department",
            field=models.ForeignKey(null=True, on_delete=django.db.models.deletion.CASCADE, related_name="students", to="attendance.department"),
        ),
        migrations.RunPython(move_students_to_departments, migrations.RunPython.noop),
        migrations.RemoveField(model_name="student", name="old_department"),
        migrations.RemoveField(model_name="student", name="old_course"),
        migrations.AlterField(
            model_name="student",
            name="department",
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="students", to="attendance.department"),
        ),
    ]
