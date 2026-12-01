from django.core.management.base import BaseCommand

from attendance.models import Course, Department, Subject


# This command creates the starter engineering courses and departments.
class Command(BaseCommand):
    help = "Create the default engineering courses, departments and subjects."

    def handle(self, *args, **options):
        default_departments = {
            "B.E": ["CSE", "ECE", "EEE", "Mechanical", "Civil"],
            "B.Tech": ["IT", "AI&DS", "Chemical", "Biotechnology"],
        }
        default_subjects = {
            "CSE": ["Data Structures", "Database Systems", "Computer Networks"],
            "ECE": ["Digital Electronics", "Signals and Systems"],
            "EEE": ["Power Systems", "Electrical Machines"],
            "Mechanical": ["Thermodynamics", "Fluid Mechanics"],
            "Civil": ["Structural Analysis", "Surveying"],
            "IT": ["Web Development", "Data Management"],
            "AI&DS": ["Machine Learning", "Statistics"],
            "Chemical": ["Process Engineering", "Organic Chemistry"],
            "Biotechnology": ["Molecular Biology", "Bioprocess Engineering"],
        }
        for course_name, department_names in default_departments.items():
            course, _ = Course.objects.get_or_create(name=course_name)
            for department_name in department_names:
                department, _ = Department.objects.get_or_create(course=course, name=department_name)
                for subject_name in default_subjects[department_name]:
                    Subject.objects.get_or_create(department=department, name=subject_name)
        self.stdout.write(self.style.SUCCESS("Default courses, departments and subjects are ready."))
