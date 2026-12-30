import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchAssignments } from '../../api/assignments.api';
import { fetchSections } from '../../api/lookups.api';
import LoadingSpinner from '../../components/LoadingSpinner';
import Pagination from '../../components/Pagination';
import { useAuth } from '../../hooks/useAuth';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import type { SectionOption } from '../../types';
import { formatDateTime } from '../../utils/dates';
import AssignmentFormModal from './AssignmentFormModal';

const PAGE_SIZE = 10;

export default function AssignmentsPage() {
  const { user, hasPermission } = useAuth();
  const canManage = hasPermission('assignments:manage');
  const isStaff = user?.role !== 'student' && user?.role !== 'parent';

  const [now] = useState(() => Date.now());
  const [when, setWhen] = useState('all');
  const [sectionId, setSectionId] = useState('');
  const [page, setPage] = useState(1);
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!isStaff) return;
    fetchSections().then(setSections).catch(() => undefined);
  }, [isStaff]);

  const { items, meta, error, loading, reload } = usePaginatedList(fetchAssignments, {
    sectionId,
    when,
    page,
    limit: PAGE_SIZE,
  });

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Assignments</h1>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            <i className="bi bi-plus-lg me-1"></i>
            New Assignment
          </button>
        )}
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible py-2">
          {notice}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice('')} />
        </div>
      )}

      <div className="card shadow-sm border-0">
        <div className="card-body">
          <div className="row g-2 mb-3">
            {isStaff && (
              <div className="col-12 col-md-6">
                <select
                  className="form-select"
                  aria-label="Section"
                  value={sectionId}
                  onChange={(e) => {
                    setSectionId(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All sections</option>
                  {sections.map((s) => (
                    <option key={s.id} value={s.id}>{s.class_name} - Section {s.section_name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="col-12 col-md-3">
              <select
                className="form-select"
                aria-label="Due"
                value={when}
                onChange={(e) => {
                  setWhen(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All assignments</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past due</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <div className="alert alert-danger mb-0">{error}</div>
          ) : items.length === 0 ? (
            <p className="text-center text-muted py-4 mb-0">No assignments found.</p>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Title</th>
                      <th>Subject</th>
                      <th>Class</th>
                      <th>Due</th>
                      <th>Marks</th>
                      {isStaff && <th>Progress</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((a) => {
                      const overdue = new Date(a.due_date).getTime() < now;
                      return (
                        <tr key={a.id}>
                          <td>
                            <Link to={`/assignments/${a.id}`} className="text-decoration-none fw-semibold">{a.title}</Link>
                            <div className="small text-muted">{a.teacher_name}</div>
                          </td>
                          <td>{a.subject_name}</td>
                          <td>{a.class_name} - {a.section_name}</td>
                          <td className="text-nowrap">
                            {formatDateTime(a.due_date)}
                            {overdue && <span className="badge text-bg-secondary ms-2">Past due</span>}
                          </td>
                          <td>{Number(a.max_marks)}</td>
                          {isStaff && (
                            <td className="text-nowrap small">
                              {a.submitted_count}/{a.student_count} submitted · {a.graded_count} graded
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {meta && meta.total > 0 && (
                <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
              )}
            </>
          )}
        </div>
      </div>

      {showForm && (
        <AssignmentFormModal
          item={null}
          onClose={() => setShowForm(false)}
          onSaved={(message) => {
            setShowForm(false);
            setNotice(message);
            reload();
          }}
        />
      )}
    </>
  );
}