import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { deleteClass, fetchClasses } from '../../api/classes.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import type { ClassListItem } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';
import ClassFormModal from './ClassFormModal';

export default function ClassesPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('classes:manage');

  const [classes, setClasses] = useState<ClassListItem[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [modal, setModal] = useState<{ item: ClassListItem | null } | null>(null);
  const [toDelete, setToDelete] = useState<ClassListItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchClasses()
      .then((data) => {
        if (cancelled) return;
        setClasses(data);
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

  const confirmDelete = async () => {
    if (!toDelete) return;
    setBusy(true);
    setNotice('');
    setActionError('');
    try {
      await deleteClass(toDelete.id);
      setNotice(`${toDelete.name} was deleted`);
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
        <h1 className="h3 mb-0">Classes</h1>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setModal({ item: null })}>
            <i className="bi bi-plus-lg me-1"></i>
            Add Class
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
          ) : !classes ? (
            <LoadingSpinner />
          ) : classes.length === 0 ? (
            <p className="text-center text-muted py-4 mb-0">No classes yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Class</th>
                    <th>Level</th>
                    <th>Sections</th>
                    <th>Students</th>
                    <th>Subjects</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link to={`/classes/${c.id}`} className="text-decoration-none fw-semibold">{c.name}</Link>
                        {c.description && <div className="small text-muted">{c.description}</div>}
                      </td>
                      <td>{c.level}</td>
                      <td>{c.section_count}</td>
                      <td>{c.student_count}</td>
                      <td>{c.subject_count}</td>
                      <td className="text-end text-nowrap">
                        <Link to={`/classes/${c.id}`} className="btn btn-sm btn-outline-secondary me-1" title="Open">
                          <i className="bi bi-eye"></i>
                        </Link>
                        {canManage && (
                          <>
                            <button className="btn btn-sm btn-outline-primary me-1" title="Edit" onClick={() => setModal({ item: c })}>
                              <i className="bi bi-pencil"></i>
                            </button>
                            <button className="btn btn-sm btn-outline-danger" title="Delete" onClick={() => setToDelete(c)}>
                              <i className="bi bi-trash"></i>
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {modal && (
        <ClassFormModal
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
        show={toDelete !== null}
        title="Delete class"
        message={`Delete ${toDelete?.name ?? ''}? This only works if the class has no sections.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}