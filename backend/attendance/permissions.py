from rest_framework.permissions import BasePermission


# Admin users can manage setup data; professors can read it.
class IsAdminOrReadOnly(BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return request.method in ["GET", "HEAD", "OPTIONS"] or request.user.is_staff


# Only professor accounts can use attendance endpoints and claim subjects.
class IsProfessor(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and not request.user.is_staff


# Admins manage students; professors can only read students.
class IsAdminOrProfessorReadOnly(BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if request.method in ["GET", "HEAD", "OPTIONS"]:
            return True
        return request.user.is_staff


# Admins can see every department; professors can see their assignments only.
def allowed_departments(user):
    from .models import Department

    if user.is_staff:
        return Department.objects.all()
    return user.assigned_departments.all()
