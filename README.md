# Student Attendance System

A simple attendance app for engineering courses and departments. The repository contains a Django REST API and a React/Vite frontend.

## Features by role

### Admin

- Dashboard with course, department, professor and subject totals, plus the subject ownership list.
- Add and delete courses and departments.
- Add subjects under departments so professors can mark and review attendance by subject.
- Create professor accounts, assign their departments, edit assignments, reset passwords and delete accounts.
- Add, edit and delete students by choosing a course and department; import CSV files with `roll_no,name,email` columns.

### Professor

- Dashboard, subject selection, student list, attendance marking, history and reports for assigned departments and owned subjects only.
- Students are read-only; professor create, edit and delete requests return 403.
- Mark attendance for today or an earlier date, and update marks already saved for a date.
- Review daily attendance totals by department and subject using the date picker.
- Filter reports and download them as CSV.

Students do not sign in. Students belong to a department, departments belong to courses, and subjects belong to departments. Each subject can be owned by one professor. Teacher access follows both department assignment and subject ownership. The system does not use classes.

## Tech stack

| Part | Libraries and tools |
|---|---|
| Backend | Python, Django, Django REST Framework, django-cors-headers, python-dotenv, MySQL and mysqlclient |
| Frontend | React, JavaScript, JSX, Vite, Bootstrap 5, Axios and react-router-dom v6 |
| Workflow | Postman, Git, GitHub and VS Code |

## Folder structure

```text
backend/
  config/                 Django settings and root URLs
  attendance/             Models, serializers, permissions, API views and tests
    management/commands/  seed_data command
frontend/
  src/
    api/                  Axios API setup
    context/              Login context
    components/           Navbar, route guard and shared selectors
    pages/                Login, dashboard and role pages
```

## Screenshots

Add screenshots here after running the app:

![Login page](docs/screenshots/login.png)

![Professor dashboard](docs/screenshots/professor-dashboard.png)

![Attendance report](docs/screenshots/attendance-report.png)

## Backend setup (Windows)

1. Install Python, MySQL and Node.js. Create the MySQL database:

   ```sql
   CREATE DATABASE attendance_db CHARACTER SET utf8mb4;
   ```

2. In PowerShell, set up the backend environment:

   ```powershell
   cd backend
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   Copy-Item .env.example .env
   ```

3. Open `backend/.env` and set your MySQL username and password. Keep this file on your computer; Git ignores it.

4. Create the tables, starter courses and admin account:

   ```powershell
   python manage.py makemigrations
   python manage.py migrate
   python manage.py seed_data
   python manage.py createsuperuser
   ```

   `seed_data` can be run repeatedly. It creates B.E departments CSE, ECE, EEE, Mechanical and Civil; and B.Tech departments IT, AI&DS, Chemical and Biotechnology, with sample subjects under each department.

5. Start the API:

   ```powershell
   python manage.py runserver
   ```

If `mysqlclient` fails to install on Windows, PyMySQL can be used as its replacement with the matching Django MySQL driver setup.

## Frontend setup (Windows)

Open a second PowerShell window in the project folder:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open <http://localhost:5173>. `VITE_API_URL` in `frontend/.env` can point the frontend at a different API address.

## API endpoints

The API base URL is `http://127.0.0.1:8000/api/`. Sign in first; all other endpoints require `Authorization: Token <token>`.

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/login/` | Public login; returns token, username and role |
| GET, POST, DELETE | `/courses/` | Signed-in users read; admin writes |
| GET, POST, DELETE | `/departments/?course=<id>` | Signed-in users read their allowed departments; admin writes |
| GET, POST, PUT, DELETE | `/professors/` | Admin only |
| GET, POST, PUT, DELETE | `/students/?course=<id>&department=<id>` | Admin manages; professors read assigned departments only (writes return 403) |
| GET, POST, DELETE | `/subjects/?department=<id>` | Admin manages; professors read assigned department subjects |
| POST | `/subjects/{id}/choose/` | Professor claims a free subject in an assigned department |
| POST | `/subjects/{id}/release/` | Subject owner or admin |
| GET, POST, PUT, DELETE | `/attendance/?date=YYYY-MM-DD&department=<id>&subject=<id>` | Professor only; owned subjects |
| POST | `/attendance/bulk/` | Professor only; validates subject ownership, department and date |
| GET | `/attendance/report/?course=&department=&subject=&from=&to=` | Professor only; owned subjects |
| GET | `/attendance/history/?date=YYYY-MM-DD` | Professor only; totals grouped by department and subject |
| GET | `/dashboard/` | Signed-in user; response matches their role |
| GET | `/profile/` | Signed-in user's name and department assignments |

For Postman, send JSON to `POST /api/auth/login/`:

```json
{"username": "your_username", "password": "your_password"}
```

Copy the returned token. For later requests, add the header `Authorization` with value `Token your_token`. Example attendance body:

```json
{"date": "2026-11-30", "subject": 1, "records": [{"student": 1, "status": "Present"}]}
```

## GitHub

```powershell
git init
git add .
git commit -m "Build student attendance system"
git branch -M main
git remote add origin <your-github-url>
git push -u origin main
```

## Project walkthrough

### Backend files

- `backend/manage.py` starts Django commands such as migrations, tests and the server.
- `backend/config/settings.py` reads local configuration from `.env` and configures MySQL, CORS and token authentication.
- `backend/config/urls.py` connects the API and Django admin routes.
- `backend/config/wsgi.py` exposes the Django app to WSGI-compatible servers.
- `backend/attendance/models.py` defines courses, departments, professor assignments, students, subjects with one optional professor owner, and attendance.
- `backend/attendance/permissions.py` checks roles and returns a user's allowed departments.
- `backend/attendance/serializers.py` checks input and converts database records to JSON.
- `backend/attendance/views.py` contains login, dashboard and API viewsets. It filters queries to allowed departments.
- `backend/attendance/urls.py` connects API paths to the viewsets.
- `backend/attendance/migrations/` contains database changes, including the migration that carries existing student data into departments.
- `backend/attendance/management/commands/seed_data.py` creates example courses and departments.
- `backend/attendance/tests.py` checks login, student permissions, subject ownership, department scoping and attendance saving.
- `backend/attendance/admin.py` registers the data models in Django admin.
- `backend/attendance/apps.py` identifies the attendance Django app.
- `backend/requirements.txt` lists backend packages. `backend/.env.example` shows the local settings names without real credentials.

### Frontend files

- `frontend/index.html` hosts the React app, and `frontend/vite.config.js` configures Vite.
- `frontend/src/main.jsx` loads Bootstrap and starts React.
- `frontend/src/App.jsx` maps URLs to pages and role guards.
- `frontend/src/context/AuthContext.jsx` stores the signed-in token, username and role.
- `frontend/src/api/axios.js` sets the API address, attaches the token and handles expired tokens.
- `frontend/src/constants.js` holds the low-attendance percentage used by the dashboard and report.
- `frontend/src/components/Navbar.jsx` displays role-specific navigation and logout.
- `frontend/src/components/ProtectedRoute.jsx` redirects signed-out users and blocks the wrong role.
- `frontend/src/components/SignedInPage.jsx` wraps a page with the navbar and shared spacing.
- `frontend/src/components/TeacherSidebar.jsx` shows teacher navigation, their name and logout.
- `frontend/src/components/CourseDepartmentSelect.jsx` loads a course, then its available departments.
- `frontend/src/pages/Login.jsx` sends login details to the API and stores the returned token.
- `frontend/src/pages/Dashboard.jsx` displays the role-specific dashboard.
- `frontend/src/pages/CourseDepartments.jsx` lets admins manage courses and departments.
- `frontend/src/pages/Professors.jsx` lets admins create and manage professor accounts and assignments.
- `frontend/src/pages/Students.jsx` lets admins manage students and import CSV rows; professors can only view students in assigned departments.
- `frontend/src/pages/MySubjects.jsx` lets professors choose or release subjects in assigned departments.
- `frontend/src/pages/MarkAttendance.jsx` loads subjects and students, then saves marks for one subject and date.
- `frontend/src/pages/AttendanceHistory.jsx` shows daily attendance totals for the selected past date.
- `frontend/src/pages/Profile.jsx` shows the signed-in teacher's account details and assigned departments.
- `frontend/src/pages/Report.jsx` filters, displays and downloads report rows as a CSV file.
- `frontend/package.json` lists frontend packages and Vite commands. `frontend/.env.example` shows the API address setting.
- `frontend/package-lock.json` records installed frontend package versions, and `LICENSE` contains the MIT license terms.
- The root `.gitignore` excludes virtual environments, `.env` files, dependencies and build output.

### How a request travels

When a professor saves attendance, the React attendance page sends the date and student marks through Axios. Axios adds the login token. Django routes the request to the attendance bulk view, which checks the professor's department assignments and date, then saves all marks in one MySQL transaction. Django returns JSON through Axios, and the page displays the result.
