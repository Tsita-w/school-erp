import { useState } from 'react';
import { saveRoster } from '../../api/attendance.api';
import { STATUS_OPTIONS } from '../../constants/attendance';
import type { AttendanceStatus, RosterStudent } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface Mark {
  status: AttendanceStatus | '';
  remarks: string;
}

interface RosterTableProps {
  sectionId: number;
  date: string;
  students: RosterStudent[];
  onSaved: (message: string) => void;
}

export default function RosterTable({ sectionId, date, students, onSaved }: RosterTableProps) {
  const [marks, setMarks] = useState<Record<string, Mark>>(() =>
    Object.fromEntries(students.map((s) => [s.id, { status: s.status ?? '', remarks: s.remarks ?? '' }]))
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const setStatus = (id: string, status: AttendanceStatus) =>
    setMarks((m) => ({ ...m, [id]: { ...m[id], status } }));

  const setRemarks = (id: string, remarks: string) =>
    setMarks((m) => ({ ...m, [id]: { ...m[id], remarks } }));

  const markAllPresent = () =>
    setMarks((m) =>
      Object.fromEntries(Object.entries(m).map(([id, mark]) => [id, { ...mark, status: 'present' as const }]))
    );

  const countOf = (status: AttendanceStatus) =>
    students.filter((s) => marks[s.id]?.status === status).length;
  const unmarked = students.filter((s) => !marks[s.id]?.status).length;

  const handleSave = async () => {
    setError('');
    if (unmarked > 0) {
      setError(`Mark every student first (${unmarked} left)`);
      return;
    }
    setSaving(true);
    try {
      await saveRoster({
        sectionId,
        date,
        records: students.map((s) => ({
          studentId: Number(s.id),
          status: marks[s.id].status as AttendanceStatus,
          remarks: marks[s.id].remarks.trim(),
        })),
      });
      onSaved(`Attendance saved for ${students.length} students`);
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  if (students.length === 0) {
    return <p className="text-center text-muted py-4 mb-0">This section has no active students.</p>;
  }

  return (
    <>
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="small text-muted">
          {countOf('present')} present · {countOf('absent')} absent · {countOf('late')} late ·{' '}
          {countOf('excused')} excused · {unmarked} not marked
        </div>
        <button type="button" className="btn btn-sm btn-outline-success" onClick={markAllPresent}>
          <i className="bi bi-check2-all me-1"></i>
          Mark all present
        </button>
      </div>

      <div className="table-responsive">
        <table className="table align-middle mb-3">
          <thead className="table-light">
            <tr>
              <th>Student</th>
              <th>Status</th>
              <th style={{ minWidth: 180 }}>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td className="text-nowrap">
                  <div className="fw-semibold">{s.first_name} {s.last_name}</div>
                  <div className="small text-muted">{s.student_number}</div>
                </td>
                <td>
                  <div className="btn-group btn-group-sm" role="group" aria-label={`Status for ${s.first_name}`}>
                    {STATUS_OPTIONS.map((o) => (
                      <span key={o.value}>
                        <input
                          type="radio"
                          className="btn-check"
                          name={`status-${s.id}`}
                          id={`status-${s.id}-${o.value}`}
                          checked={marks[s.id]?.status === o.value}
                          onChange={() => setStatus(s.id, o.value)}
                        />
                        <label className={`btn btn-outline-${o.variant}`} htmlFor={`status-${s.id}-${o.value}`}>
                          {o.label}
                        </label>
                      </span>
                    ))}
                  </div>
                </td>
                <td>
                  <input
                    className="form-control form-control-sm"
                    maxLength={255}
                    aria-label={`Remarks for ${s.first_name}`}
                    value={marks[s.id]?.remarks ?? ''}
                    onChange={(e) => setRemarks(s.id, e.target.value)}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : 'Save attendance'}
      </button>
    </>
  );
}