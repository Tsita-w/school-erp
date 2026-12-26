import { useEffect, useState } from 'react';
import { deactivateSubject, fetchAllSubjects } from '../../api/subjects.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import type { SubjectItem } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';
import SubjectFormModal from './SubjectFormModal';

export default function SubjectsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('classes:manage');

  const [subjects, setSubjects] = useState<SubjectItem[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [modal, setModal] = useState<{ item: SubjectItem | null } | null>(null);
  const [toDeactivate, setToDeactivate] = useState<SubjectItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchAllSubjects()
      .then((data) => {
        if (cancelled) return;
        setSubjects(data);
        setLoadError('');
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getErrorMessage(err));
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  const confirmDeactivate = async () => {
    if (!toDeactivate) return;
    setBusy(true);
    setNotice('');
    setActionError('');
    try {
      await deactivateSubject(toDeactivate.id);
      setNotice(`${toDeactivate.name} was deactivated`);
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
      setToDeactivate(null);
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Subjects</h1>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setModal({ item: null })}>
            <i className="bi bi-plus-lg me-1"></i>
            Add Subject
          </button>
        )}
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible py-2">
          {notice}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice('')} />
        </div>
      )}
      {actionError && <div className="alert alert-danger py-2">{actionError}</div>}

      <div className="card shadow-sm border-0">
        <div className="card-body">
          {loadError ? (
            <div className="alert alert-danger mb-0">{loadError}</div>
          ) : !subjects ? (
            <LoadingSpinner />
          ) : subjects.length === 0 ? (
            <p className="text-center text-muted py-4 mb-0">No subjects yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Classes</th>
                    <th>Status</th>
                    {canManage && <th className="text-end">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((s) => (
                    <tr key={s.id}>
                      <td>{s.code}</td>
                      <td>
                        <div className="fw-semibold">{s.name}</div>
                        {s.description && <div className="small text-muted">{s.description}</div>}
                      </td>
                      <td>{s.class_count}</td>
                      <td>
                        <span className={`badge text-bg-${s.is_active ? 'success' : 'secondary'}`}>
                          {s.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      {canManage && (
                        <td className="text-end text-nowrap">
                          <button className="btn btn-sm btn-outline-primary me-1" title="Edit" onClick={() => setModal({ item: s })}>
                            <i className="bi bi-pencil"></i>
                          </button>
                          {s.is_active && (
                            <button className="btn btn-sm btn-outline-danger" title="Deactivate" onClick={() => setToDeactivate(s)}>
                              <i className="bi bi-slash-circle"></i>
                            </button>
                          )}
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

      {modal && (
        <SubjectFormModal
          item={modal.item}
          onClose={() => setModal(null)}
          onSaved={(message) => {
            setModal(null);
            setNotice(message);
            reload();
          }}
        />
      )}

      <ConfirmModal
        show={toDeactivate !== null}
        title="Deactivate subject"
        message={`Deactivate ${toDeactivate?.name ?? ''}? It stays in old records, and you can reactivate it by editing the subject.`}
        confirmLabel="Deactivate"
        busy={busy}
        onConfirm={confirmDeactivate}
        onCancel={() => setToDeactivate(null)}
      />
    </>
  );
}