from django.contrib import admin
from .models import Attendance, Course, Department, Student, Subject

# Register attendance data so admins can inspect it in Django admin.
admin.site.register([Course, Department, Student, Subject, Attendance])
