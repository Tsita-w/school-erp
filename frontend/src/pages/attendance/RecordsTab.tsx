import { useEffect, useState } from 'react';
import { fetchRecords } from '../../api/attendance.api';
import { fetchSections } from '../../api/lookups.api';
import AttendanceStatusBadge from '../../components/AttendanceStatusBadge';
import LoadingSpinner from '../../components/LoadingSpinner';
import Pagination from '../../components/Pagination';
import { STATUS_OPTIONS } from '../../constants/attendance';
import { useAuth } from '../../hooks/useAuth';
import { usePaginatedList } from '../../hooks/usePaginatedList';
import type { SectionOption } from '../../types';
import { monthStartString, todayString } from '../../utils/dates';

const PAGE_SIZE = 15;

export default function RecordsTab() {
  const { user } = useAuth();
  const isStaff = user?.role !== 'student' && user?.role !== 'parent';

  const [from, setFrom] = useState(monthStartString());
  const [to, setTo] = useState(todayString());
  const [status, setStatus] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [page, setPage] = useState(1);
  const [sections, setSections] = useState<SectionOption[]>([]);

  useEffect(() => {
    if (!isStaff) return;
    fetchSections().then(setSections).catch(() => undefined);
  }, [isStaff]);

  const { items, meta, error, loading } = usePaginatedList(fetchRecords, {
    sectionId,
    from,
    to,
    status,
    page,
    limit: PAGE_SIZE,
  });

  const reset = <T,>(setter: (value: T) => void) => (value: T) => {
    setter(value);
    setPage(1);
  };

  return (
    <>
      <div className="row g-2 mb-3">
        <div className="col-6 col-md-2">
          <label htmlFor="recFrom" className="form-label small mb-1">From</label>
          <input id="recFrom" type="date" className="form-control" value={from} onChange={(e) => reset(setFrom)(e.target.value)} />
        </div>
        <div className="col-6 col-md-2">
          <label htmlFor="recTo" className="form-label small mb-1">To</label>
          <input id="recTo" type="date" className="form-control" value={to} onChange={(e) => reset(setTo)(e.target.value)} />
        </div>
        <div className="col-6 col-md-3">
          <label htmlFor="recStatus" className="form-label small mb-1">Status</label>
          <select id="recStatus" className="form-select" value={status} onChange={(e) => reset(setStatus)(e.target.value)}>
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
        {isStaff && (
          <div className="col-6 col-md-5">
            <label htmlFor="recSection" className="form-label small mb-1">Section</label>
            <select id="recSection" className="form-select" value={sectionId} onChange={(e) => reset(setSectionId)(e.target.value)}>
              <option value="">All sections</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.class_name} - Section {s.section_name}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <div className="alert alert-danger">{error}</div>
      ) : items.length === 0 ? (
        <p className="text-center text-muted py-4 mb-0">No attendance records found.</p>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Class</th>
                  <th>Status</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id}>
                    <td className="text-nowrap">{r.attendance_date}</td>
                    <td>
                      <div className="fw-semibold">{r.first_name} {r.last_name}</div>
                      <div className="small text-muted">{r.student_number}</div>
                    </td>
                    <td>{r.class_name} - {r.section_name}</td>
                    <td><AttendanceStatusBadge status={r.status} /></td>
                    <td>{r.remarks ?? '-'}</td>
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
    </>
  );
}