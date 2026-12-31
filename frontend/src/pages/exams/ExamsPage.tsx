import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchClasses } from '../../api/classes.api';
import { fetchExams, fetchTerms } from '../../api/exams.api';
import LoadingSpinner from '../../components/LoadingSpinner';
import Pagination from '../../components/Pagination';
import { useAuth } from '../../hooks/useAuth';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import type { ClassListItem, TermOption } from '../../types';
import ExamFormModal from './ExamFormModal';

const PAGE_SIZE = 10;

export default function ExamsPage() {
  const { user, hasPermission } = useAuth();
  const canManage = hasPermission('exams:manage');
  const canEnterMarks = hasPermission('marks:enter');
  const isStaff = user?.role !== 'student' && user?.role !== 'parent';

  const [termId, setTermId] = useState('');
  const [classId, setClassId] = useState('');
  const [when, setWhen] = useState('all');
  const [page, setPage] = useState(1);
  const [terms, setTerms] = useState<TermOption[]>([]);
  const [classes, setClasses] = useState<ClassListItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetchTerms().then((t) => setTerms(t.filter((x) => x.is_current))).catch(() => undefined);
    if (hasPermission('classes:read')) fetchClasses().then(setClasses).catch(() => undefined);
  }, [hasPermission]);

  const { items, meta, error, loading, reload } = usePaginatedList(fetchExams, {
    termId,
    classId,
    when,
    page,
    limit: PAGE_SIZE,
  });

  const reset = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setPage(1);
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Examinations</h1>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            <i className="bi bi-plus-lg me-1"></i>
            New Exam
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
            <div className="col-12 col-md-4">
              <select className="form-select" aria-label="Term" value={termId} onChange={(e) => reset(setTermId)(e.target.value)}>
                <option value="">All terms</option>
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            {classes.length > 0 && (
              <div className="col-6 col-md-4">
                <select className="form-select" aria-label="Class" value={classId} onChange={(e) => reset(setClassId)(e.target.value)}>
                  <option value="">All classes</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="col-6 col-md-4">
              <select className="form-select" aria-label="Date" value={when} onChange={(e) => reset(setWhen)(e.target.value)}>
                <option value="all">All dates</option>
                <option value="upcoming">Upcoming</option>
                <option value="past">Past</option>
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <div className="alert alert-danger mb-0">{error}</div>
          ) : items.length === 0 ? (
            <p className="text-center text-muted py-4 mb-0">No exams found.</p>
          ) : (
            <>
              <div className="table-responsive">
                <table className="table table-hover align-middle mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Exam</th>
                      <th>Class</th>
                      <th>Date</th>
                      <th>Marks</th>
                      {isStaff && <th>Marks entered</th>}
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((e) => (
                      <tr key={e.id}>
                        <td>
                          <Link to={`/exams/${e.id}`} className="text-decoration-none fw-semibold">{e.name}</Link>
                          <div className="small text-muted text-capitalize">{e.subject_name} · {e.exam_type} · {e.term_name}</div>
                        </td>
                        <td>{e.class_name}</td>
                        <td className="text-nowrap">
                          {e.exam_date}
                          {e.start_time && <div className="small text-muted">{e.start_time}{e.duration_minutes ? ` · ${e.duration_minutes} min` : ''}</div>}
                        </td>
                        <td className="text-nowrap">{Number(e.total_marks)} (pass {Number(e.pass_marks)})</td>
                        {isStaff && <td>{e.marks_count}/{e.student_count}</td>}
                        <td className="text-end text-nowrap">
                          <Link to={`/exams/${e.id}`} className="btn btn-sm btn-outline-secondary me-1" title="Results">
                            <i className="bi bi-bar-chart"></i>
                          </Link>
                          {canEnterMarks && (
                            <Link to={`/exams/${e.id}/marks`} className="btn btn-sm btn-outline-primary" title="Enter marks">
                              <i className="bi bi-pencil-square"></i>
                            </Link>
                          )}
                        </td>
                      </tr>
                    ))}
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
        <ExamFormModal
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