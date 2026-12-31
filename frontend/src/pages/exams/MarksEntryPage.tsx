import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchExam, fetchMarksRoster, saveMarks } from '../../api/exams.api';
import LoadingSpinner from '../../components/LoadingSpinner';
import type { ExamDetail, MarksRosterStudent } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface PageState {
  id: string;
  exam: ExamDetail | null;
  students: MarksRosterStudent[];
  error: string;
  version: number;
}

interface Row {
  marks: string;
  absent: boolean;
  remarks: string;
}

interface MarksTableProps {
  examId: string;
  total: number;
  students: MarksRosterStudent[];
  onSaved: (message: string) => void;
}

function MarksTable({ examId, total, students, onSaved }: MarksTableProps) {
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(
      students.map((s) => [
        s.id,
        {
          marks: s.marks_obtained === null ? '' : String(Number(s.marks_obtained)),
          absent: s.is_absent,
          remarks: s.remarks ?? '',
        },
      ])
    )
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (id: string, patch: Partial<Row>) =>
    setRows((current) => ({ ...current, [id]: { ...current[id], ...patch } }));

  const entered = students.filter((s) => rows[s.id].absent || rows[s.id].marks.trim() !== '').length;

  const handleSave = async () => {
    setError('');
    for (const s of students) {
      const text = rows[s.id].marks.trim();
      if (rows[s.id].absent || text === '') continue;
      const value = Number(text);
      if (!Number.isFinite(value) || value < 0 || value > total) {
        setError(`Marks for ${s.first_name} ${s.last_name} must be between 0 and ${total}`);
        return;
      }
    }

    setSaving(true);
    try {
      await saveMarks(examId, {
        marks: students.map((s) => {
          const row = rows[s.id];
          const text = row.marks.trim();
          return {
            studentId: Number(s.id),
            marks: row.absent || text === '' ? null : Number(text),
            isAbsent: row.absent,
            remarks: row.remarks.trim(),
          };
        }),
      });
      onSaved('Marks saved');
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  if (students.length === 0) {
    return <p className="text-muted mb-0">No students to enter marks for.</p>;
  }

  return (
    <>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <p className="small text-muted">
        {entered} of {students.length} entered. Leave a row empty to leave it without marks, or clear a saved mark to remove it.
      </p>

      <div className="table-responsive">
        <table className="table align-middle mb-3">
          <thead className="table-light">
            <tr>
              <th>Student</th>
              <th>Section</th>
              <th style={{ minWidth: 130 }}>Marks (out of {total})</th>
              <th>Absent</th>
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
                <td>{s.section_name}</td>
                <td>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={total}
                    className="form-control form-control-sm"
                    aria-label={`Marks for ${s.first_name}`}
                    disabled={rows[s.id].absent}
                    value={rows[s.id].marks}
                    onChange={(e) => update(s.id, { marks: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    type="checkbox"
                    className="form-check-input"
                    aria-label={`${s.first_name} was absent`}
                    checked={rows[s.id].absent}
                    onChange={(e) => update(s.id, { absent: e.target.checked, marks: e.target.checked ? '' : rows[s.id].marks })}
                  />
                </td>
                <td>
                  <input
                    className="form-control form-control-sm"
                    maxLength={255}
                    aria-label={`Remarks for ${s.first_name}`}
                    value={rows[s.id].remarks}
                    onChange={(e) => update(s.id, { remarks: e.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : 'Save marks'}
      </button>
    </>
  );
}

export default function MarksEntryPage() {
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<PageState | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    Promise.all([fetchExam(id), fetchMarksRoster(id)])
      .then(([exam, students]) => {
        if (!cancelled) setState((prev) => ({ id, exam, students, error: '', version: (prev?.version ?? 0) + 1 }));
      })
      .catch((err) => {
        if (!cancelled)
          setState((prev) => ({ id, exam: null, students: [], error: getErrorMessage(err), version: (prev?.version ?? 0) + 1 }));
      });
    return () => {
      cancelled = true;
    };
  }, [id, reloadKey]);

  if (!id || state?.id !== id) return <LoadingSpinner />;

  if (!state.exam) {
    return (
      <>
        <div className="alert alert-danger">{state.error}</div>
        <Link to="/exams" className="btn btn-outline-secondary">Back to exams</Link>
      </>
    );
  }

  const exam = state.exam;

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h1 className="h3 mb-0">Enter marks</h1>
          <div className="text-muted">{exam.name} · {exam.class_name} · {exam.subject_name} · {exam.exam_date}</div>
        </div>
        <Link to={`/exams/${exam.id}`} className="btn btn-outline-secondary">Back to results</Link>
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible py-2">
          {notice}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice('')} />
        </div>
      )}

      <div className="card shadow-sm border-0">
        <div className="card-body">
          <MarksTable
            key={state.version}
            examId={id}
            total={Number(exam.total_marks)}
            students={state.students}
            onSaved={(message) => {
              setNotice(message);
              setReloadKey((k) => k + 1);
            }}
          />
        </div>
      </div>
    </>
  );
}