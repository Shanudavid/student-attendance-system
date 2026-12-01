from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views import (
    AttendanceViewSet,
    CourseViewSet,
    DepartmentViewSet,
    ProfessorViewSet,
    StudentViewSet,
    SubjectViewSet,
    dashboard,
    login,
    profile,
)

router = DefaultRouter()
router.register("courses", CourseViewSet, basename="course")
router.register("departments", DepartmentViewSet, basename="department")
router.register("subjects", SubjectViewSet, basename="subject")
router.register("professors", ProfessorViewSet, basename="professor")
router.register("students", StudentViewSet, basename="student")
router.register("attendance", AttendanceViewSet, basename="attendance")

urlpatterns = [
    path("auth/login/", login, name="api-login"),
    path("dashboard/", dashboard, name="dashboard"),
    path("profile/", profile, name="profile"),
    path("", include(router.urls)),
]
