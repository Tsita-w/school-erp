import { useEffect, useState } from 'react';
import { fetchAttendanceSections, fetchRoster } from '../../api/attendance.api';
import LoadingSpinner from '../../components/LoadingSpinner';
import type { AttendanceSection, RosterStudent } from '../../types';
import { todayString } from '../../utils/dates';
import { getErrorMessage } from '../../utils/getErrorMessage';
import RosterTable from './RosterTable';

interface RosterResult {
  key: string;
  students: RosterStudent[];
  error: string;
}

export default function MarkTab() {
  const [sections, setSections] = useState<AttendanceSection[] | null>(null);
  const [loadError, setLoadError] = useState('');
  const [sectionId, setSectionId] = useState('');
  const [date, setDate] = useState(todayString());
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<RosterResult | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    fetchAttendanceSections()
      .then(setSections)
      .catch((err) => setLoadError(getErrorMessage(err)));
  }, []);

  // Until a section is chosen, use the first one in the list
  const effectiveId = sectionId || (sections?.[0] ? String(sections[0].id) : '');
  const key = `${effectiveId}|${date}|${reloadKey}`;

  useEffect(() => {
    if (!effectiveId || !date) return;
    let cancelled = false;
    fetchRoster(effectiveId, date)
      .then((students) => {
        if (!cancelled) setResult({ key, students, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setResult({ key, students: [], error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveId, date, key]);

  if (loadError) return <div className="alert alert-danger">{loadError}</div>;
  if (!sections) return <LoadingSpinner />;
  if (sections.length === 0) {
    return <p className="text-center text-muted py-4">You have no sections to record attendance for.</p>;
  }

  const waiting = Boolean(effectiveId && date) && result?.key !== key;

  return (
    <>
      {notice && (
        <div className="alert alert-success alert-dismissible py-2">
          {notice}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice('')} />
        </div>
      )}

      <div className="row g-2 mb-3">
        <div className="col-12 col-md-6">
          <label htmlFor="markSection" className="form-label small mb-1">Class section</label>
          <select
            id="markSection"
            className="form-select"
            value={effectiveId}
            onChange={(e) => {
              setSectionId(e.target.value);
              setNotice('');
            }}
          >
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {s.class_name} - Section {s.section_name} ({s.student_count} students)
              </option>
            ))}
          </select>
        </div>
        <div className="col-12 col-md-4">
          <label htmlFor="markDate" className="form-label small mb-1">Date</label>
          <input
            id="markDate"
            type="date"
            className="form-control"
            max={todayString()}
            value={date}
            onChange={(e) => {
              setDate(e.target.value);
              setNotice('');
            }}
          />
        </div>
      </div>

      {!date ? (
        <p className="text-muted">Choose a date.</p>
      ) : waiting ? (
        <LoadingSpinner />
      ) : result?.error ? (
        <div className="alert alert-danger">{result.error}</div>
      ) : result ? (
        <RosterTable
          key={result.key}
          sectionId={Number(effectiveId)}
          date={date}
          students={result.students}
          onSaved={(message) => {
            setNotice(message);
            setReloadKey((k) => k + 1);
          }}
        />
      ) : null}
    </>
  );
}