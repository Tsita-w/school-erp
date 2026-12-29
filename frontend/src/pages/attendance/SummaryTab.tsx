import { useEffect, useState } from 'react';
import {
  fetchAttendanceSections,
  fetchMySummary,
  fetchSectionSummary,
} from '../../api/attendance.api';
import { fetchSections } from '../../api/lookups.api';
import LoadingSpinner from '../../components/LoadingSpinner';
import { useAuth } from '../../hooks/useAuth';
import type { AttendanceSummaryRow } from '../../types';
import { downloadCsv } from '../../utils/csv';
import { monthStartString, todayString } from '../../utils/dates';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface Choice {
  id: string;
  label: string;
}

interface SummaryResult {
  key: string;
  rows: AttendanceSummaryRow[];
  error: string;
}

const percentageClass = (value: number | null) =>
  value === null ? 'secondary' : value >= 90 ? 'success' : value >= 75 ? 'warning' : 'danger';

export default function SummaryTab() {
  const { user, hasPermission } = useAuth();
  const personal = user?.role === 'student' || user?.role === 'parent';

  const [choices, setChoices] = useState<Choice[] | null>(personal ? [] : null);
  const [sectionId, setSectionId] = useState('');
  const [from, setFrom] = useState(monthStartString());
  const [to, setTo] = useState(todayString());
  const [result, setResult] = useState<SummaryResult | null>(null);

  // Teachers pick from their own sections, everyone else from all sections
  useEffect(() => {
    if (personal) return;
    const load = hasPermission('attendance:record')
      ? fetchAttendanceSections().then((list) =>
          list.map((s) => ({ id: String(s.id), label: `${s.class_name} - Section ${s.section_name}` }))
        )
      : fetchSections().then((list) =>
          list.map((s) => ({ id: String(s.id), label: `${s.class_name} - Section ${s.section_name}` }))
        );
    load.then(setChoices).catch(() => setChoices([]));
  }, [personal, hasPermission]);

  const effectiveId = sectionId || choices?.[0]?.id || '';
  const ready = personal || effectiveId !== '';
  const key = `${personal ? 'me' : effectiveId}|${from}|${to}`;

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const request = personal ? fetchMySummary(from, to) : fetchSectionSummary(effectiveId, from, to);
    request
      .then((rows) => {
        if (!cancelled) setResult({ key, rows, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setResult({ key, rows: [], error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [ready, personal, effectiveId, from, to, key]);

  if (choices === null) return <LoadingSpinner />;

  const waiting = ready && result?.key !== key;
  const rows = !waiting && result ? result.rows : [];

  const exportCsv = () => {
    downloadCsv(`attendance-summary-${from}-to-${to}.csv`, [
      ['Student number', 'Name', 'Class', 'Present', 'Absent', 'Late', 'Excused', 'Days recorded', 'Attendance %'],
      ...rows.map((r) => [
        r.student_number,
        `${r.first_name} ${r.last_name}`,
        r.class_name ? `${r.class_name} - ${r.section_name}` : '',
        r.present,
        r.absent,
        r.late,
        r.excused,
        r.total,
        r.percentage,
      ]),
    ]);
  };

  return (
    <>
      <div className="row g-2 mb-3 align-items-end">
        {!personal && (
          <div className="col-12 col-md-5">
            <label htmlFor="sumSection" className="form-label small mb-1">Class section</label>
            <select id="sumSection" className="form-select" value={effectiveId} onChange={(e) => setSectionId(e.target.value)}>
              {choices.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
          </div>
        )}
        <div className="col-6 col-md-2">
          <label htmlFor="sumFrom" className="form-label small mb-1">From</label>
          <input id="sumFrom" type="date" className="form-control" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div className="col-6 col-md-2">
          <label htmlFor="sumTo" className="form-label small mb-1">To</label>
          <input id="sumTo" type="date" className="form-control" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div className="col-12 col-md-auto">
          <button className="btn btn-outline-secondary" onClick={exportCsv} disabled={rows.length === 0}>
            <i className="bi bi-download me-1"></i>
            Download CSV
          </button>
        </div>
      </div>

      {!ready ? (
        <p className="text-center text-muted py-4">No sections available.</p>
      ) : waiting ? (
        <LoadingSpinner />
      ) : result?.error ? (
        <div className="alert alert-danger">{result.error}</div>
      ) : rows.length === 0 ? (
        <p className="text-center text-muted py-4 mb-0">No students to show.</p>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-2">
              <thead className="table-light">
                <tr>
                  <th>Student</th>
                  {personal && <th>Class</th>}
                  <th className="text-center">Present</th>
                  <th className="text-center">Absent</th>
                  <th className="text-center">Late</th>
                  <th className="text-center">Excused</th>
                  <th className="text-center">Days</th>
                  <th className="text-center">Attendance</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="text-nowrap">
                      <div className="fw-semibold">{r.first_name} {r.last_name}</div>
                      <div className="small text-muted">{r.student_number}</div>
                    </td>
                    {personal && <td>{r.class_name ? `${r.class_name} - ${r.section_name}` : '-'}</td>}
                    <td className="text-center">{r.present}</td>
                    <td className="text-center">{r.absent}</td>
                    <td className="text-center">{r.late}</td>
                    <td className="text-center">{r.excused}</td>
                    <td className="text-center">{r.total}</td>
                    <td className="text-center">
                      <span className={`badge text-bg-${percentageClass(r.percentage)}`}>
                        {r.percentage === null ? 'N/A' : `${r.percentage}%`}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="small text-muted mb-0">
            Attendance % = (Present + Late) ÷ (days recorded − Excused). Excused days do not count against the student.
          </p>
        </>
      )}
    </>
  );
}