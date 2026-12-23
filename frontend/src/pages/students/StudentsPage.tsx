import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { deactivateStudent, fetchStudents } from '../../api/students.api';
import { fetchSections } from '../../api/lookups.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import { useAuth } from '../../hooks/useAuth';
import { useDebounce } from '../../hooks/useDebounce';
import type { PageMeta, SectionOption, StudentListItem } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

const PAGE_SIZE = 10;

interface FetchResult {
  key: string;
  students: StudentListItem[];
  meta: PageMeta | null;
  error: string;
}

export default function StudentsPage() {
  const { hasPermission } = useAuth();
  const location = useLocation();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [sectionId, setSectionId] = useState('');
  const [page, setPage] = useState(1);
  const [reloadKey, setReloadKey] = useState(0);

  const [sections, setSections] = useState<SectionOption[]>([]);
  const [result, setResult] = useState<FetchResult | null>(null);
  const [notice, setNotice] = useState<string>(
    () => (location.state as { notice?: string } | null)?.notice ?? ''
  );
  const [actionError, setActionError] = useState('');
  const [toDeactivate, setToDeactivate] = useState<StudentListItem | null>(null);
  const [busy, setBusy] = useState(false);

  const debouncedSearch = useDebounce(search);

  const params = useMemo(
    () => ({ search: debouncedSearch.trim(), status, sectionId, page, limit: PAGE_SIZE }),
    [debouncedSearch, status, sectionId, page]
  );
  const queryKey = `${JSON.stringify(params)}#${reloadKey}`;

  // The section filter is optional, so a failure here is ignored
  useEffect(() => {
    fetchSections().then(setSections).catch(() => undefined);
  }, []);

  useEffect(() => {
    let cancelled = false; // ignore responses from outdated requests
    fetchStudents(params)
      .then((res) => {
        if (!cancelled) setResult({ key: queryKey, students: res.data, meta: res.meta, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setResult({ key: queryKey, students: [], meta: null, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [params, queryKey]);

  const loading = result?.key !== queryKey;

  const confirmDeactivate = async () => {
    if (!toDeactivate) return;
    setBusy(true);
    setActionError('');
    setNotice('');
    try {
      await deactivateStudent(toDeactivate.id);
      setNotice(`${toDeactivate.first_name} ${toDeactivate.last_name} was deactivated`);
      // If that was the last row on this page, step back one page
      if (result && result.students.length === 1 && page > 1) setPage(page - 1);
      setReloadKey((k) => k + 1);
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
        <h1 className="h3 mb-0">Students</h1>
        {hasPermission('students:create') && (
          <Link to="/students/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1"></i>
            Register Student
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
            <div className="col-12 col-md-5">
              <input
                type="search"
                className="form-control"
                placeholder="Search by name or student number..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="col-6 col-md-4">
              <select
                className="form-select"
                value={sectionId}
                onChange={(e) => {
                  setSectionId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All sections</option>
                {sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.class_name} - {s.section_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="graduated">Graduated</option>
                <option value="transferred">Transferred</option>
                <option value="all">All statuses</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : result?.error ? (
            <div className="alert alert-danger mb-0">{result.error}</div>
          ) : result && result.students.length === 0 ? (
            <p className="text-center text-muted py-4 mb-0">No students found.</p>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Number</th>
                      <th>Name</th>
                      <th>Class</th>
                      <th>Gender</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result?.students.map((s) => (
                      <tr key={s.id}>
                        <td>{s.student_number}</td>
                        <td>
                          <Link to={`/students/${s.id}`} className="text-decoration-none fw-semibold">
                            {s.first_name} {s.last_name}
                          </Link>
                        </td>
                        <td>{s.class_name ? `${s.class_name} - ${s.section_name}` : <span className="text-muted">Not assigned</span>}</td>
                        <td className="text-capitalize">{s.gender}</td>
                        <td>
                          <StatusBadge status={s.status} />
                        </td>
                        <td className="text-end text-nowrap">
                          <Link to={`/students/${s.id}`} className="btn btn-sm btn-outline-secondary me-1" title="View">
                            <i className="bi bi-eye"></i>
                          </Link>
                          {hasPermission('students:update') && (
                            <Link to={`/students/${s.id}/edit`} className="btn btn-sm btn-outline-primary me-1" title="Edit">
                              <i className="bi bi-pencil"></i>
                            </Link>
                          )}
                          {hasPermission('students:delete') && s.status === 'active' && (
                            <button
                              className="btn btn-sm btn-outline-danger"
                              title="Deactivate"
                              onClick={() => setToDeactivate(s)}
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

              {result?.meta && result.meta.total > 0 && (
                <Pagination
                  page={result.meta.page}
                  totalPages={result.meta.totalPages}
                  total={result.meta.total}
                  limit={result.meta.limit}
                  onPageChange={setPage}
                />
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmModal
        show={toDeactivate !== null}
        title="Deactivate student"
        message={`Deactivate ${toDeactivate?.first_name ?? ''} ${toDeactivate?.last_name ?? ''}? Their records are kept, and you can reactivate them later by editing the student.`}
        confirmLabel="Deactivate"
        busy={busy}
        onConfirm={confirmDeactivate}
        onCancel={() => setToDeactivate(null)}
      />
    </>
  );
}