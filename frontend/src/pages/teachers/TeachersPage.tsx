import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { deactivateTeacher, fetchTeachers } from '../../api/teachers.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import type { TeacherListItem } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

const PAGE_SIZE = 10;

export default function TeachersPage() {
  const { hasPermission } = useAuth();
  const location = useLocation();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<string>(
    () => (location.state as { notice?: string } | null)?.notice ?? ''
  );
  const [actionError, setActionError] = useState('');
  const [toDeactivate, setToDeactivate] = useState<TeacherListItem | null>(null);
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search);
  const { items, meta, error, loading, reload } = usePaginatedList(fetchTeachers, {
    search: debouncedSearch.trim(),
    status,
    page,
    limit: PAGE_SIZE,
  });

  const confirmDeactivate = async () => {
    if (!toDeactivate) return;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      await deactivateTeacher(toDeactivate.id);
      setNotice(`${toDeactivate.first_name} ${toDeactivate.last_name} was deactivated, and their login is disabled`);
      if (items.length === 1 && page > 1) setPage(page - 1);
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
        <h1 className="h3 mb-0">Teachers</h1>
        {hasPermission('teachers:create') && (
          <Link to="/teachers/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1"></i>
            Register Teacher
          </Link>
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
          <div className="row g-2 mb-3">
            <div className="col-12 col-md-8">
              <input
                type="search"
                className="form-control"
                placeholder="Search by name or employee number..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="col-12 col-md-4">
              <select
                className="form-select"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="active">Active</option>
                <option value="on_leave">On leave</option>
                <option value="inactive">Inactive</option>
                <option value="resigned">Resigned</option>
                <option value="all">All statuses</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <div className="alert alert-danger mb-0">{error}</div>
          ) : items.length === 0 ? (
            <p className="text-center text-muted py-4 mb-0">No teachers found.</p>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Number</th>
                      <th>Name</th>
                      <th>Qualification</th>
                      <th>Phone</th>
                      <th>Assignments</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((t) => (
                      <tr key={t.id}>
                        <td>{t.employee_number}</td>
                        <td>
                          <Link to={`/teachers/${t.id}`} className="text-decoration-none fw-semibold">
                            {t.first_name} {t.last_name}
                          </Link>
                        </td>
                        <td>{t.qualification ?? '-'}</td>
                        <td>{t.phone ?? '-'}</td>
                        <td>{t.assignment_count}</td>
                        <td>
                          <StatusBadge status={t.status} />
                        </td>
                        <td className="text-end text-nowrap">
                          <Link to={`/teachers/${t.id}`} className="btn btn-sm btn-outline-secondary me-1" title="View">
                            <i className="bi bi-eye"></i>
                          </Link>
                          {hasPermission('teachers:update') && (
                            <Link to={`/teachers/${t.id}/edit`} className="btn btn-sm btn-outline-primary me-1" title="Edit">
                              <i className="bi bi-pencil"></i>
                            </Link>
                          )}
                          {hasPermission('teachers:delete') && t.status === 'active' && (
                            <button
                              className="btn btn-sm btn-outline-danger"
                              title="Deactivate"
                              onClick={() => setToDeactivate(t)}
                            >
                              <i className="bi bi-person-x"></i>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {meta && meta.total > 0 && (
                <Pagination
                  page={meta.page}
                  totalPages={meta.totalPages}
                  total={meta.total}
                  limit={meta.limit}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmModal
        show={toDeactivate !== null}
        title="Deactivate teacher"
        message={`Deactivate ${toDeactivate?.first_name ?? ''} ${toDeactivate?.last_name ?? ''}? Their login will be disabled. Their records are kept.`}
        confirmLabel="Deactivate"
        busy={busy}
        onConfirm={confirmDeactivate}
        onCancel={() => setToDeactivate(null)}
      />
    </>
  );
}