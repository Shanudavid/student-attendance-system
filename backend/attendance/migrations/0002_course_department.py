from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("attendance", "0001_initial")]

    operations = [
        migrations.RenameField(
            model_name="student",
            old_name="student_class",
            new_name="department",
        ),
        migrations.AlterField(
            model_name="student",
            name="department",
            field=models.CharField(max_length=100),
        ),
        migrations.AddField(
            model_name="student",
            name="course",
            field=models.CharField(
                choices=[("BE", "BE"), ("BTech", "BTech")],
                default="BTech",
                max_length=10,
            ),
        ),
    ]
