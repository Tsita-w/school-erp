import { useState } from 'react';
import { saveAssignmentResults } from '../../api/assignments.api';
import type { AssignmentResult } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

type SubmissionChoice = 'pending' | 'submitted' | 'late';

interface Row {
  status: SubmissionChoice;
  marks: string;
  feedback: string;
}

interface GradingTableProps {
  assignmentId: string;
  maxMarks: number;
  results: AssignmentResult[];
  onSaved: (message: string) => void;
}

export default function GradingTable({ assignmentId, maxMarks, results, onSaved }: GradingTableProps) {
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(
      results.map((r) => [
        r.student_id,
        {
          // 'graded' is decided by the marks, so the dropdown shows "Submitted"
          status: (r.status === 'graded' ? 'submitted' : r.status) as SubmissionChoice,
          marks: r.marks_obtained === null ? '' : String(Number(r.marks_obtained)),
          feedback: r.feedback ?? '',
        },
      ])
    )
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const update = (id: string, patch: Partial<Row>) =>
    setRows((current) => ({ ...current, [id]: { ...current[id], ...patch } }));

  const gradedCount = results.filter((r) => rows[r.student_id]?.marks.trim() !== '').length;

  const handleSave = async () => {
    setError('');

    for (const r of results) {
      const text = rows[r.student_id].marks.trim();
      if (text === '') continue;
      const value = Number(text);
      if (!Number.isFinite(value) || value < 0 || value > maxMarks) {
        setError(`Marks for ${r.first_name} ${r.last_name} must be between 0 and ${maxMarks}`);
        return;
      }
    }

    setSaving(true);
    try {
      await saveAssignmentResults(assignmentId, {
        results: results.map((r) => {
          const row = rows[r.student_id];
          const marksText = row.marks.trim();
          return {
            studentId: Number(r.student_id),
            status: row.status,
            marks: marksText === '' ? null : Number(marksText),
            feedback: row.feedback.trim(),
          };
        }),
      });
      onSaved('Results saved');
    } catch (err) {
      setError(getErrorMessage(err));
      setSaving(false);
    }
  };

  if (results.length === 0) {
    return <p className="text-muted mb-0">This section has no active students.</p>;
  }

  return (
    <>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <p className="small text-muted">
        Entering marks marks the work as graded. {gradedCount} of {results.length} have marks.
      </p>

      <div className="table-responsive">
        <table className="table align-middle mb-3">
          <thead className="table-light">
            <tr>
              <th>Student</th>
              <th style={{ minWidth: 150 }}>Submission</th>
              <th style={{ minWidth: 120 }}>Marks (out of {maxMarks})</th>
              <th style={{ minWidth: 200 }}>Feedback</th>
            </tr>
          </thead>
          <tbody>
            {results.map((r) => (
              <tr key={r.student_id}>
                <td className="text-nowrap">
                  <div className="fw-semibold">{r.first_name} {r.last_name}</div>
                  <div className="small text-muted">{r.student_number}</div>
                </td>
                <td>
                  <select
                    className="form-select form-select-sm"
                    aria-label={`Submission for ${r.first_name}`}
                    value={rows[r.student_id].status}
                    onChange={(e) => update(r.student_id, { status: e.target.value as SubmissionChoice })}
                  >
                    <option value="pending">Not submitted</option>
                    <option value="submitted">Submitted</option>
                    <option value="late">Late</option>
                  </select>
                </td>
                <td>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    max={maxMarks}
                    className="form-control form-control-sm"
                    aria-label={`Marks for ${r.first_name}`}
                    value={rows[r.student_id].marks}
                    onChange={(e) => update(r.student_id, { marks: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    className="form-control form-control-sm"
                    maxLength={2000}
                    aria-label={`Feedback for ${r.first_name}`}
                    value={rows[r.student_id].feedback}
                    onChange={(e) => update(r.student_id, { feedback: e.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
        {saving ? 'Saving...' : 'Save results'}
      </button>
    </>
  );
}