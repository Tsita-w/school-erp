import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { deleteSection, fetchClass, updateClassSubjects } from '../../api/classes.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import type { ClassDetail, ClassSubjectChoice, SectionSummary } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';
import SectionFormModal from './SectionFormModal';

interface DetailState {
  id: string;
  detail: ClassDetail | null;
  error: string;
  version: number;
}

interface SubjectChecklistProps {
  subjects: ClassSubjectChoice[];
  canManage: boolean;
  onSave: (ids: number[]) => Promise<void>;
}

function SubjectChecklist({ subjects, canManage, onSave }: SubjectChecklistProps) {
  const [selected, setSelected] = useState<number[]>(() => subjects.filter((s) => s.assigned).map((s) => s.id));
  const [saving, setSaving] = useState(false);

  const toggle = (id: number) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const save = async () => {
    setSaving(true);
    try {
      await onSave(selected);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="row g-2 mb-3">
        {subjects.map((s) => (
          <div key={s.id} className="col-12 col-sm-6 col-lg-4">
            <div className="form-check">
              <input
                id={`subject-${s.id}`}
                type="checkbox"
                className="form-check-input"
                checked={selected.includes(s.id)}
                disabled={!canManage}
                onChange={() => toggle(s.id)}
              />
              <label htmlFor={`subject-${s.id}`} className="form-check-label">
                {s.name} <span className="text-muted small">({s.code})</span>
              </label>
            </div>
          </div>
        ))}
      </div>
      {canManage && (
        <button className="btn btn-primary" onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save subjects'}
        </button>
      )}
    </>
  );
}

export default function ClassDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const canManage = hasPermission('classes:manage');

  const [state, setState] = useState<DetailState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [sectionModal, setSectionModal] = useState<{ item: SectionSummary | null } | null>(null);
  const [toDelete, setToDelete] = useState<SectionSummary | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchClass(id)
      .then((detail) => {
        if (!cancelled) setState((prev) => ({ id, detail, error: '', version: (prev?.version ?? 0) + 1 }));
      })
      .catch((err) => {
        if (!cancelled)
          setState((prev) => ({ id, detail: null, error: getErrorMessage(err), version: (prev?.version ?? 0) + 1 }));
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  if (!id || state?.id !== id) return <LoadingSpinner />;

  if (!state.detail) {
    return (
      <>
        <div className="alert alert-danger">{state.error}</div>
        <Link to="/classes" className="btn btn-outline-secondary">Back to classes</Link>
      </>
    );
  }

  const c = state.detail;

  const saveSubjects = async (ids: number[]) => {
    setNotice('');
    setActionError('');
    try {
      await updateClassSubjects(id, ids);
      setNotice('Subjects saved');
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const confirmDeleteSection = async () => {
    if (!toDelete) return;
    setBusy(true);
    setNotice('');
    setActionError('');
    try {
      await deleteSection(toDelete.id);
      setNotice(`Section ${toDelete.name} was deleted`);
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
      setToDelete(null);
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">{c.name}</h1>
        <Link to="/classes" className="btn btn-outline-secondary">Back</Link>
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
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h6 mb-0">Sections (current academic year)</h2>
            {canManage && (
              <button className="btn btn-sm btn-primary" onClick={() => setSectionModal({ item: null })}>
                <i className="bi bi-plus-lg me-1"></i>
                Add Section
              </button>
            )}
          </div>

          {c.sections.length === 0 ? (
            <p className="text-muted mb-0">No sections yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Section</th>
                    <th>Students</th>
                    <th>Capacity</th>
                    <th>Class teacher</th>
                    {canManage && <th className="text-end">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {c.sections.map((s) => (
                    <tr key={s.id}>
                      <td className="fw-semibold">{s.name}</td>
                      <td>
                        {s.student_count}
                        {s.student_count >= s.capacity && <span className="badge text-bg-warning ms-2">Full</span>}
                      </td>
                      <td>{s.capacity}</td>
                      <td>{s.class_teacher ?? <span className="text-muted">Not assigned</span>}</td>
                      {canManage && (
                        <td className="text-end text-nowrap">
                          <button className="btn btn-sm btn-outline-primary me-1" title="Edit" onClick={() => setSectionModal({ item: s })}>
                            <i className="bi bi-pencil"></i>
                          </button>
                          <button className="btn btn-sm btn-outline-danger" title="Delete" onClick={() => setToDelete(s)}>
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
        </div>
      </div>

      <div className="card shadow-sm border-0">
        <div className="card-body">
          <h2 className="h6 mb-3">Subjects taught in {c.name}</h2>
          <SubjectChecklist key={state.version} subjects={c.subjects} canManage={canManage} onSave={saveSubjects} />
        </div>
      </div>

      {sectionModal && (
        <SectionFormModal
          classId={c.id}
          item={sectionModal.item}
          onClose={() => setSectionModal(null)}
          onSaved={(message) => {
            setSectionModal(null);
            setNotice(message);
            reload();
          }}
        />
      )}

      <ConfirmModal
        show={toDelete !== null}
        title="Delete section"
        message={`Delete section ${toDelete?.name ?? ''}? This only works if it has no students.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDeleteSection}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}