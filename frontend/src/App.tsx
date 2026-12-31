import { Route, Routes } from 'react-router-dom';

import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './routes/ProtectedRoute';

import LoginPage from './pages/auth/LoginPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import CreateUserPage from './pages/users/CreateUserPage';

import ForbiddenPage from './pages/errors/ForbiddenPage';
import NotFoundPage from './pages/errors/NotFoundPage';

import StudentsPage from './pages/students/StudentsPage';
import StudentDetailPage from './pages/students/StudentDetailPage';
import StudentFormPage from './pages/students/StudentFormPage';

import TeachersPage from './pages/teachers/TeachersPage';
import TeacherDetailPage from './pages/teachers/TeacherDetailPage';
import TeacherFormPage from './pages/teachers/TeacherFormPage';
import StaffPage from './pages/staff/StaffPage';
import StaffFormPage from './pages/staff/StaffFormPage';

import ClassesPage from './pages/classes/ClassesPage';
import ClassDetailPage from './pages/classes/ClassDetailPage';
import SubjectsPage from './pages/subjects/SubjectsPage';

import TimetablePage from './pages/timetable/TimetablePage';
import ClassroomsPage from './pages/classrooms/ClassroomsPage';

import AttendancePage from './pages/attendance/AttendancePage';

import AssignmentsPage from './pages/assignments/AssignmentsPage';
import AssignmentDetailPage from './pages/assignments/AssignmentDetailPage';

import ExamsPage from './pages/exams/ExamsPage';
import ExamDetailPage from './pages/exams/ExamDetailPage';
import MarksEntryPage from './pages/exams/MarksEntryPage';
import StudentPerformancePage from './pages/exams/StudentPerformancePage';


export default function App() {
  return (
    <Routes>
      {/* Public route */}
      <Route path="/login" element={<LoginPage />} />

      {/* Everything below requires login */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {/* Dashboard */}
          <Route index element={<DashboardPage />} />

          {/* Forbidden page */}
          <Route path="forbidden" element={<ForbiddenPage />} />

          {/* Create User: requires users:create permission */}
          <Route element={<ProtectedRoute permissions={['users:create']} />}>
            <Route path="users/new" element={<CreateUserPage />} />
          </Route>

          {/* View Students: requires students:read permission */}
          <Route element={<ProtectedRoute permissions={['students:read']} />}>
            <Route path="students" element={<StudentsPage />} />
            <Route path="students/:id" element={<StudentDetailPage />} />
          </Route>

          {/* Create Student: requires students:create permission */}
          <Route element={<ProtectedRoute permissions={['students:create']} />}>
            <Route path="students/new" element={<StudentFormPage />} />
          </Route>

          {/* Edit Student: requires students:update permission */}
          <Route element={<ProtectedRoute permissions={['students:update']} />}>
            <Route path="students/:id/edit" element={<StudentFormPage />} />
          </Route>

                    <Route element={<ProtectedRoute permissions={['teachers:read']} />}>
            <Route path="teachers" element={<TeachersPage />} />
            <Route path="teachers/:id" element={<TeacherDetailPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['teachers:create']} />}>
            <Route path="teachers/new" element={<TeacherFormPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['teachers:update']} />}>
            <Route path="teachers/:id/edit" element={<TeacherFormPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['staff:read']} />}>
            <Route path="staff" element={<StaffPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['staff:create']} />}>
            <Route path="staff/new" element={<StaffFormPage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['staff:update']} />}>
            <Route path="staff/:id/edit" element={<StaffFormPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['classes:read']} />}>
            <Route path="classes" element={<ClassesPage />} />
            <Route path="classes/:id" element={<ClassDetailPage />} />
            <Route path="subjects" element={<SubjectsPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['schedules:read']} />}>
            <Route path="timetable" element={<TimetablePage />} />
          </Route>

           <Route element={<ProtectedRoute permissions={['classes:read']} />}>
            <Route path="classrooms" element={<ClassroomsPage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['attendance:read']} />}>
            <Route path="attendance" element={<AttendancePage />} />
          </Route>

          <Route element={<ProtectedRoute permissions={['assignments:read']} />}>
            <Route path="assignments" element={<AssignmentsPage />} />
            <Route path="assignments/:id" element={<AssignmentDetailPage />} />
          </Route>
                    <Route element={<ProtectedRoute permissions={['exams:read']} />}>
            <Route path="exams" element={<ExamsPage />} />
            <Route path="exams/:id" element={<ExamDetailPage />} />
            <Route path="students/:id/performance" element={<StudentPerformancePage />} />
            <Route path="performance" element={<StudentPerformancePage />} />
          </Route>
          <Route element={<ProtectedRoute permissions={['marks:enter']} />}>
            <Route path="exams/:id/marks" element={<MarksEntryPage />} />
          </Route>



          {/* Catch-all route for 404 Not Found */}

          {/* Not found */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}