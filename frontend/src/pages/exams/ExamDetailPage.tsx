import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteExam, fetchExamResults, fetchGrades } from '../../api/exams.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import ResultBadge from '../../components/ResultBadge';
import { useAuth } from '../../hooks/useAuth';
import type { ExamResults, GradeBand } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';
import ExamFormModal from './ExamFormModal';

interface DetailState {
  id: string;
  data: ExamResults | null;
  error: string;
}

export default function ExamDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('exams:manage');
  const canEnterMarks = hasPermission('marks:enter');

  const [state, setState] = useState<DetailState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [grades, setGrades] = useState<GradeBand[]>([]);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchGrades().then(setGrades).catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchExamResults(id)
      .then((data) => {
        if (!cancelled) setState({ id, data, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setState({ id, data: null, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (!id || state?.id !== id) return <LoadingSpinner />;

  if (!state.data) {
    return (
      <>
        <div className="alert alert-danger">{state.error}</div>
        <Link to="/exams" className="btn btn-outline-secondary">Back to exams</Link>
      </>
    );
  }

  const { exam, results, stats } = state.data;
  const total = Number(exam.total_marks);

  const confirmDelete = async () => {
    setBusy(true);
    setActionError('');
    try {
      await deleteExam(exam.id);
      navigate('/exams');
    } catch (err) {
      setActionError(getErrorMessage(err));
      setBusy(false);
      setShowDelete(false);
    }
  };

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 mb-0">{exam.name}</h1>
          <div className="text-muted text-capitalize">
            {exam.class_name} · {exam.subject_name} · {exam.exam_type} · {exam.term_name}
          </div>
        </div>
        <div className="d-flex gap-2">
          <Link to="/exams" className="btn btn-outline-secondary">Back</Link>
          {canEnterMarks && (
            <Link to={`/exams/${exam.id}/marks`} className="btn btn-primary">
              <i className="bi bi-pencil-square me-1"></i>
              Enter marks
            </Link>
          )}
          {canManage && (
            <>
              <button className="btn btn-outline-primary" onClick={() => setShowEdit(true)}>
                <i className="bi bi-pencil"></i>
              </button>
              <button className="btn btn-outline-danger" onClick={() => setShowDelete(true)}>
                <i className="bi bi-trash"></i>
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
          <div className="row g-3">
            <div className="col-6 col-md-3"><div className="text-muted small">Date</div><div className="fw-semibold">{exam.exam_date}</div></div>
            <div className="col-6 col-md-3"><div className="text-muted small">Time</div><div className="fw-semibold">{exam.start_time ?? '-'}{exam.duration_minutes ? ` (${exam.duration_minutes} min)` : ''}</div></div>
            <div className="col-6 col-md-3"><div className="text-muted small">Total marks</div><div className="fw-semibold">{total}</div></div>
            <div className="col-6 col-md-3"><div className="text-muted small">Pass marks</div><div className="fw-semibold">{Number(exam.pass_marks)}</div></div>
          </div>
        </div>
      </div>

      {stats && (
        <div className="row g-3 mb-3">
          {[
            { label: 'Marks entered', value: `${stats.entered}/${results.length}` },
            { label: 'Average', value: stats.average === null ? '-' : stats.average },
            { label: 'Highest', value: stats.highest ?? '-' },
            { label: 'Lowest', value: stats.lowest ?? '-' },
            { label: 'Pass rate', value: stats.passRate === null ? '-' : `${stats.passRate}%` },
          ].map((s) => (
            <div key={s.label} className="col-6 col-md">
              <div className="card shadow-sm border-0 h-100">
                <div className="card-body py-3">
                  <div className="text-muted small">{s.label}</div>
                  <div className="fs-5 fw-semibold">{s.value}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h6 mb-3">Results</h2>
          {results.length === 0 ? (
            <p className="text-muted mb-0">No results to show.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Rank</th>
                    <th>Student</th>
                    <th>Section</th>
                    <th>Marks</th>
                    <th>%</th>
                    <th>Grade</th>
                    <th>Result</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.student_id}>
                      <td>{r.class_rank ?? '-'}</td>
                      <td className="text-nowrap">
                        <div className="fw-semibold">{r.first_name} {r.last_name}</div>
                        <div className="small text-muted">{r.student_number}</div>
                      </td>
                      <td>{r.section_name}</td>
                      <td>{r.marks_obtained === null ? '-' : `${Number(r.marks_obtained)} / ${total}`}</td>
                      <td>{r.percentage === null ? '-' : `${Number(r.percentage)}%`}</td>
                      <td>{r.grade ? <span className="badge text-bg-primary">{r.grade}</span> : '-'}</td>
                      <td><ResultBadge absent={r.is_absent} passed={r.passed} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {grades.length > 0 && (
            <div className="small text-muted mt-3">
              Grading scale:{' '}
              {grades.map((g) => `${g.letter} ${Number(g.min_percentage)}-${Number(g.max_percentage)}%`).join(' · ')}
            </div>
          )}
        </div>
      </div>

      {showEdit && (
        <ExamFormModal
          item={exam}
          onClose={() => setShowEdit(false)}
          onSaved={(message) => {
            setShowEdit(false);
            setNotice(message);
            setReloadKey((k) => k + 1);
          }}
        />
      )}

      <ConfirmModal
        show={showDelete}
        title="Delete exam"
        message={`Delete "${exam.name}"? This only works if no marks have been entered.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setShowDelete(false)}
      />
    </>
  );
}