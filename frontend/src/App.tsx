import { Route, Routes } from 'react-router-dom';

import DashboardLayout from './layouts/DashboardLayout';
import ProtectedRoute from './routes/ProtectedRoute';
//this is comment just to push something to keep my streak
import LoginPage from './pages/auth/LoginPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import CreateUserPage from './pages/users/CreateUserPage';

import ForbiddenPage from './pages/errors/ForbiddenPage';
import NotFoundPage from './pages/errors/NotFoundPage';

import StudentsPage from './pages/students/StudentsPage';
import StudentDetailPage from './pages/students/StudentDetailPage';
import StudentFormPage from './pages/students/StudentFormPage';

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

          {/* Not found */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}