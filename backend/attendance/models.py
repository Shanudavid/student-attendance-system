from django.contrib.auth.models import User
from django.db import models


# A course groups engineering programs such as B.E. and B.Tech.
class Course(models.Model):
    name = models.CharField(max_length=50, unique=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


# A department belongs to one course and can be assigned to many professors.
class Department(models.Model):
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="departments")
    name = models.CharField(max_length=100)
    professors = models.ManyToManyField(User, related_name="assigned_departments", blank=True)

    class Meta:
        ordering = ["course__name", "name"]
        unique_together = ("course", "name")

    def __str__(self):
        return f"{self.course.name} - {self.name}"


# A student belongs to one department so professors can be scoped by assignment.
class Student(models.Model):
    roll_no = models.CharField(max_length=20, unique=True)
    name = models.CharField(max_length=100)
    email = models.EmailField(blank=True)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name="students")

    class Meta:
        ordering = ["roll_no"]

    def __str__(self):
        return f"{self.roll_no} - {self.name}"


# A subject is taught within one department and inherits its professor access.
class Subject(models.Model):
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name="subjects")
    name = models.CharField(max_length=100)
    professor = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        related_name="subjects",
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ["name"]
        unique_together = ("department", "name")

    def __str__(self):
        return f"{self.department} - {self.name}"


# Attendance stores one present or absent mark per student and date.
class Attendance(models.Model):
    STATUS_CHOICES = [("Present", "Present"), ("Absent", "Absent")]

    student = models.ForeignKey(Student, on_delete=models.CASCADE, related_name="attendances")
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="attendances")
    date = models.DateField()
    status = models.CharField(max_length=10, choices=STATUS_CHOICES, default="Present")

    class Meta:
        unique_together = ("student", "subject", "date")
        ordering = ["-date"]

    def __str__(self):
        return f"{self.student.name} {self.date} {self.status}"
