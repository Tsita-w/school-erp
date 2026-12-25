import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchSections, fetchSubjects } from '../../api/lookups.api';
import { addTeacherAssignment, fetchTeacher, removeTeacherAssignment } from '../../api/teachers.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import type { SectionOption, SubjectOption, TeacherAssignment, TeacherDetail } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface DetailState {
  id: string;
  teacher: TeacherDetail | null;
  error: string;
}

export default function TeacherDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('teachers:update');

  const [state, setState] = useState<DetailState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [sections, setSections] = useState<SectionOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [sectionId, setSectionId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [isClassTeacher, setIsClassTeacher] = useState(false);
  const [formError, setFormError] = useState('');
  const [adding, setAdding] = useState(false);

  const [toRemove, setToRemove] = useState<TeacherAssignment | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!canManage) return;
    Promise.all([fetchSections(), fetchSubjects()])
      .then(([s, sub]) => {
        setSections(s);
        setSubjects(sub);
      })
      .catch(() => undefined);
  }, [canManage]);

  // Reloading keeps showing the old data until the new data arrives (no flicker)
  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchTeacher(id)
      .then((teacher) => {
        if (!cancelled) setState({ id, teacher, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setState({ id, teacher: null, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (!id || state?.id !== id) return <LoadingSpinner />;

  if (!state.teacher) {
    return (
      <>
        <div className="alert alert-danger">{state.error}</div>
        <Link to="/teachers" className="btn btn-outline-secondary">Back to teachers</Link>
      </>
    );
  }

  const t = state.teacher;

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!sectionId || !subjectId) {
      setFormError('Choose a class section and a subject');
      return;
    }
    setAdding(true);
    try {
      await addTeacherAssignment(id, {
        sectionId: Number(sectionId),
        subjectId: Number(subjectId),
        isClassTeacher,
      });
      setSectionId('');
      setSubjectId('');
      setIsClassTeacher(false);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const confirmRemove = async () => {
    if (!toRemove) return;
    setBusy(true);
    setFormError('');
    try {
      await removeTeacherAssignment(id, toRemove.id);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setBusy(false);
      setToRemove(null);
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">
          {t.first_name} {t.last_name} <StatusBadge status={t.status} />
        </h1>
        <div className="d-flex gap-2">
          <Link to="/teachers" className="btn btn-outline-secondary">Back</Link>
          {canManage && (
            <Link to={`/teachers/${t.id}/edit`} className="btn btn-primary">
              <i className="bi bi-pencil me-1"></i>
              Edit
            </Link>
          )}
        </div>
      </div>

      <div className="card shadow-sm border-0 mb-3">
        <div className="card-body">
          <h2 className="h6 mb-3">Teacher information</h2>
          <dl className="row mb-0">
            <dt className="col-sm-3">Employee number</dt>
            <dd className="col-sm-9">{t.employee_number}</dd>
            <dt className="col-sm-3">Gender</dt>
            <dd className="col-sm-9 text-capitalize">{t.gender}</dd>
            <dt className="col-sm-3">Date of birth</dt>
            <dd className="col-sm-9">{t.date_of_birth ?? '-'}</dd>
            <dt className="col-sm-3">Qualification</dt>
            <dd className="col-sm-9">{t.qualification ?? '-'}</dd>
            <dt className="col-sm-3">Phone</dt>
            <dd className="col-sm-9">{t.phone ?? '-'}</dd>
            <dt className="col-sm-3">Address</dt>
            <dd className="col-sm-9">{t.address ?? '-'}</dd>
            <dt className="col-sm-3">Hired on</dt>
            <dd className="col-sm-9">{t.hire_date}</dd>
            <dt className="col-sm-3">Login account</dt>
            <dd className="col-sm-9">{t.account_email ?? <span className="text-muted">None</span>}</dd>
          </dl>
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h6 mb-3">Classes and subjects taught</h2>

          {formError && <div className="alert alert-danger py-2">{formError}</div>}

          {t.assignments.length === 0 ? (
            <p className="text-muted">No classes assigned yet.</p>
          ) : (
            <div className="table-responsive mb-3">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Class</th>
                    <th>Subject</th>
                    <th>Role</th>
                    {canManage && <th className="text-end">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {t.assignments.map((a) => (
                    <tr key={a.id}>
                      <td>{a.class_name} - Section {a.section_name}</td>
                      <td>{a.subject_name}</td>
                      <td>{a.is_class_teacher && <span className="badge text-bg-primary">Class teacher</span>}</td>
                      {canManage && (
                        <td className="text-end">
                          <button
                            className="btn btn-sm btn-outline-danger"
                            title="Remove"
                            onClick={() => setToRemove(a)}
                          >
                            <i className="bi bi-trash"></i>
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {canManage && (
            <form onSubmit={handleAdd} className="row g-2 align-items-end border-top pt-3">
              <div className="col-12 col-md-4">
                <label htmlFor="asSection" className="form-label small mb-1">Class section</label>
                <select id="asSection" className="form-select" value={sectionId} onChange={(e) => setSectionId(e.target.value)}>
                  <option value="">Select...</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>{s.class_name} - Section {s.section_name}</option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-3">
                <label htmlFor="asSubject" className="form-label small mb-1">Subject</label>
                <select id="asSubject" className="form-select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  <option value="">Select...</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-md-3">
                <div className="form-check mb-2">
                  <input id="asHome" type="checkbox" className="form-check-input" checked={isClassTeacher} onChange={(e) => setIsClassTeacher(e.target.checked)} />
                  <label htmlFor="asHome" className="form-check-label">Class teacher</label>
                </div>
              </div>
              <div className="col-12 col-md-2">
                <button type="submit" className="btn btn-primary w-100" disabled={adding}>
                  {adding ? 'Adding...' : 'Assign'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <ConfirmModal
        show={toRemove !== null}
        title="Remove assignment"
        message={`Remove ${toRemove?.subject_name ?? ''} in ${toRemove?.class_name ?? ''} - Section ${toRemove?.section_name ?? ''} from this teacher?`}
        confirmLabel="Remove"
        busy={busy}
        onConfirm={confirmRemove}
        onCancel={() => setToRemove(null)}
      />
    </>
  );
}