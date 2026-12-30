import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteAssignment, fetchAssignment } from '../../api/assignments.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import SubmissionBadge from '../../components/SubmissionBadge';
import { useAuth } from '../../hooks/useAuth';
import type { AssignmentDetail } from '../../types';
import { formatDateTime } from '../../utils/dates';
import { getErrorMessage } from '../../utils/getErrorMessage';
import AssignmentFormModal from './AssignmentFormModal';
import GradingTable from './GradingTable';

interface DetailState {
  id: string;
  assignment: AssignmentDetail | null;
  error: string;
  version: number;
}

export default function AssignmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('assignments:manage');

  const [state, setState] = useState<DetailState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchAssignment(id)
      .then((assignment) => {
        if (!cancelled)
          setState((prev) => ({ id, assignment, error: '', version: (prev?.version ?? 0) + 1 }));
      })
      .catch((err) => {
        if (!cancelled)
          setState((prev) => ({ id, assignment: null, error: getErrorMessage(err), version: (prev?.version ?? 0) + 1 }));
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  if (!id || state?.id !== id) return <LoadingSpinner />;

  if (!state.assignment) {
    return (
      <>
        <div className="alert alert-danger">{state.error}</div>
        <Link to="/assignments" className="btn btn-outline-secondary">Back to assignments</Link>
      </>
    );
  }

  const a = state.assignment;
  const maxMarks = Number(a.max_marks);

  const confirmDelete = async () => {
    setBusy(true);
    setActionError('');
    try {
      await deleteAssignment(id);
      navigate('/assignments');
    } catch (err) {
      setActionError(getErrorMessage(err));
      setBusy(false);
      setShowDelete(false);
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">{a.title}</h1>
        <div className="d-flex gap-2">
          <Link to="/assignments" className="btn btn-outline-secondary">Back</Link>
          {canManage && (
            <>
              <button className="btn btn-outline-primary" onClick={() => setShowEdit(true)}>
                <i className="bi bi-pencil me-1"></i>
                Edit
              </button>
              <button className="btn btn-outline-danger" onClick={() => setShowDelete(true)}>
                <i className="bi bi-trash me-1"></i>
                Delete
              </button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible py-2">
          {notice}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice('')} />
        </div>
      )}
      {actionError && <div className="alert alert-danger py-2">{actionError}</div>}

      <div className="card shadow-sm border-0 mb-3">
        <div className="card-body">
          <dl className="row mb-0">
            <dt className="col-sm-3">Class</dt>
            <dd className="col-sm-9">{a.class_name} - Section {a.section_name}</dd>
            <dt className="col-sm-3">Subject</dt>
            <dd className="col-sm-9">{a.subject_name}</dd>
            <dt className="col-sm-3">Teacher</dt>
            <dd className="col-sm-9">{a.teacher_name}</dd>
            <dt className="col-sm-3">Due</dt>
            <dd className="col-sm-9">{formatDateTime(a.due_date)}</dd>
            <dt className="col-sm-3">Maximum marks</dt>
            <dd className="col-sm-9">{maxMarks}</dd>
            <dt className="col-sm-3">Instructions</dt>
            <dd className="col-sm-9" style={{ whiteSpace: 'pre-wrap' }}>{a.description ?? '-'}</dd>
          </dl>
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h6 mb-3">{canManage ? 'Submissions and marks' : 'Results'}</h2>

          {canManage ? (
            <GradingTable
              key={state.version}
              assignmentId={a.id}
              maxMarks={maxMarks}
              results={a.results}
              onSaved={(message) => {
                setNotice(message);
                reload();
              }}
            />
          ) : a.results.length === 0 ? (
            <p className="text-muted mb-0">No results to show.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Student</th>
                    <th>Status</th>
                    <th>Marks</th>
                    <th>Feedback</th>
                  </tr>
                </thead>
                <tbody>
                  {a.results.map((r) => (
                    <tr key={r.student_id}>
                      <td>{r.first_name} {r.last_name}</td>
                      <td><SubmissionBadge status={r.status} /></td>
                      <td>{r.marks_obtained === null ? '-' : `${Number(r.marks_obtained)} / ${maxMarks}`}</td>
                      <td>{r.feedback ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {showEdit && (
        <AssignmentFormModal
          item={a}
          onClose={() => setShowEdit(false)}
          onSaved={(message) => {
            setShowEdit(false);
            setNotice(message);
            reload();
          }}
        />
      )}

      <ConfirmModal
        show={showDelete}
        title="Delete assignment"
        message={`Delete "${a.title}"? This only works if no marks have been recorded.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setShowDelete(false)}
      />
    </>
  );
}