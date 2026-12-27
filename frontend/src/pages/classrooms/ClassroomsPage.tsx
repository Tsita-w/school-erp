import { useEffect, useState } from 'react';
import { deactivateClassroom, fetchClassrooms } from '../../api/classrooms.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import type { ClassroomItem } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';
import ClassroomFormModal from './ClassroomFormModal';

export default function ClassroomsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('classes:manage');

  const [rooms, setRooms] = useState<ClassroomItem[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  const [modal, setModal] = useState<{ item: ClassroomItem | null } | null>(null);
  const [toDeactivate, setToDeactivate] = useState<ClassroomItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchClassrooms()
      .then((data) => {
        if (cancelled) return;
        setRooms(data);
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
      await deactivateClassroom(toDeactivate.id);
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
        <h1 className="h3 mb-0">Classrooms</h1>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setModal({ item: null })}>
            <i className="bi bi-plus-lg me-1"></i>
            Add Classroom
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
          ) : !rooms ? (
            <LoadingSpinner />
          ) : rooms.length === 0 ? (
            <p className="text-center text-muted py-4 mb-0">No classrooms yet.</p>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Building</th>
                    <th>Type</th>
                    <th>Capacity</th>
                    <th>Lessons</th>
                    <th>Status</th>
                    {canManage && <th className="text-end">Actions</th>}
                  </tr>
                </thead>
                <tbody>
                  {rooms.map((r) => (
                    <tr key={r.id}>
                      <td className="fw-semibold">{r.name}</td>
                      <td>{r.building ?? '-'}</td>
                      <td className="text-capitalize">{r.room_type}</td>
                      <td>{r.capacity}</td>
                      <td>{r.lesson_count}</td>
                      <td>
                        <span className={`badge text-bg-${r.is_active ? 'success' : 'secondary'}`}>
                          {r.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      {canManage && (
                        <td className="text-end text-nowrap">
                          <button className="btn btn-sm btn-outline-primary me-1" title="Edit" onClick={() => setModal({ item: r })}>
                            <i className="bi bi-pencil"></i>
                          </button>
                          {r.is_active && (
                            <button className="btn btn-sm btn-outline-danger" title="Deactivate" onClick={() => setToDeactivate(r)}>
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
        <ClassroomFormModal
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
        title="Deactivate classroom"
        message={`Deactivate ${toDeactivate?.name ?? ''}? This only works if it has no scheduled lessons.`}
        confirmLabel="Deactivate"
        busy={busy}
        onConfirm={confirmDeactivate}
        onCancel={() => setToDeactivate(null)}
      />
    </>
  );
}