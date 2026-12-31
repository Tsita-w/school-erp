import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchStudent } from '../../api/students.api';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import type { StudentDetail } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface DetailState {
  id: string;
  student: StudentDetail | null;
  error: string;
}

export default function StudentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const [state, setState] = useState<DetailState | null>(null);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchStudent(id)
      .then((student) => {
        if (!cancelled) setState({ id, student, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setState({ id, student: null, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (!id || state?.id !== id) return <LoadingSpinner />;

  if (!state.student) {
    return (
      <>
        <div className="alert alert-danger">{state.error}</div>
        <Link to="/students" className="btn btn-outline-secondary">Back to students</Link>
      </>
    );
  }

  const s = state.student;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">
          {s.first_name} {s.last_name} <StatusBadge status={s.status} />
        </h1>
        <div className="d-flex gap-2">
            {hasPermission('exams:read') && (
            <Link to={`/students/${s.id}/performance`} className="btn btn-outline-primary">
              <i className="bi bi-graph-up me-1"></i>
              Performance
            </Link>
          )}
          <Link to="/students" className="btn btn-outline-secondary">Back</Link>
          {hasPermission('students:update') && (
            <Link to={`/students/${s.id}/edit`} className="btn btn-primary">
              <i className="bi bi-pencil me-1"></i>
              Edit
            </Link>
          )}
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-lg-7">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <h2 className="h6 mb-3">Student information</h2>
              <dl className="row mb-0">
                <dt className="col-sm-4">Student number</dt>
                <dd className="col-sm-8">{s.student_number}</dd>
                <dt className="col-sm-4">Class</dt>
                <dd className="col-sm-8">{s.class_name ? `${s.class_name} - Section ${s.section_name}` : 'Not assigned'}</dd>
                <dt className="col-sm-4">Gender</dt>
                <dd className="col-sm-8 text-capitalize">{s.gender}</dd>
                <dt className="col-sm-4">Date of birth</dt>
                <dd className="col-sm-8">{s.date_of_birth}</dd>
                <dt className="col-sm-4">Enrolled on</dt>
                <dd className="col-sm-8">{s.enrollment_date}</dd>
                <dt className="col-sm-4">Phone</dt>
                <dd className="col-sm-8">{s.phone ?? '-'}</dd>
                <dt className="col-sm-4">Address</dt>
                <dd className="col-sm-8">{s.address ?? '-'}</dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="card shadow-sm border-0 h-100">
            <div className="card-body">
              <h2 className="h6 mb-3">Guardians</h2>
              {s.guardians.length === 0 ? (
                <p className="text-muted mb-0">No guardian recorded.</p>
              ) : (
                s.guardians.map((g) => (
                  <div key={g.id} className="border rounded p-3 mb-2">
                    <div className="fw-semibold">
                      {g.first_name} {g.last_name}
                      {g.is_primary && <span className="badge text-bg-primary ms-2">Primary</span>}
                    </div>
                    <div className="small text-muted text-capitalize">{g.relationship}</div>
                    <div className="small"><i className="bi bi-telephone me-1"></i>{g.phone}</div>
                    {g.email && <div className="small"><i className="bi bi-envelope me-1"></i>{g.email}</div>}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}