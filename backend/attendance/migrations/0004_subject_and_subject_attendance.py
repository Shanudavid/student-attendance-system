from django.db import migrations, models
import django.db.models.deletion


def add_general_subject_to_old_attendance(apps, schema_editor):
    Attendance = apps.get_model("attendance", "Attendance")
    Subject = apps.get_model("attendance", "Subject")

    for attendance in Attendance.objects.select_related("student__department"):
        subject, _ = Subject.objects.get_or_create(
            department_id=attendance.student.department_id,
            name="General",
        )
        attendance.subject = subject
        attendance.save(update_fields=["subject"])


class Migration(migrations.Migration):
    dependencies = [("attendance", "0003_course_department_models")]

    operations = [
        migrations.CreateModel(
            name="Subject",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("name", models.CharField(max_length=100)),
                ("department", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="subjects", to="attendance.department")),
            ],
            options={"ordering": ["name"], "unique_together": {("department", "name")}},
        ),
        migrations.AddField(
            model_name="attendance",
            name="subject",
            field=models.ForeignKey(null=True, on_delete=django.db.models.deletion.CASCADE, related_name="attendances", to="attendance.subject"),
        ),
        migrations.RunPython(add_general_subject_to_old_attendance, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="attendance",
            name="subject",
            field=models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="attendances", to="attendance.subject"),
        ),
        migrations.AlterUniqueTogether(
            name="attendance",
            unique_together={("student", "subject", "date")},
        ),
    ]
