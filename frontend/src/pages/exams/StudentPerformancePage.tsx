import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fetchPerformance, fetchTerms } from '../../api/exams.api';
import LoadingSpinner from '../../components/LoadingSpinner';
import ResultBadge from '../../components/ResultBadge';
import type { Performance, TermOption } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';
import { pickDefaultTerm } from '../../utils/terms';

interface PerformanceResult {
  key: string;
  data: Performance | null;
  error: string;
}

export default function StudentPerformancePage() {
  // /students/:id/performance for staff, /performance for students and parents
  const { id } = useParams<{ id: string }>();
  const [terms, setTerms] = useState<TermOption[] | null>(null);
  const [termId, setTermId] = useState('');
  const [result, setResult] = useState<PerformanceResult | null>(null);

  useEffect(() => {
    fetchTerms()
      .then((t) => setTerms(t.filter((x) => x.is_current)))
      .catch(() => setTerms([]));
  }, []);

  const effectiveTerm = termId || (terms ? String(pickDefaultTerm(terms)?.id ?? '') : '');
  const key = `${id ?? 'me'}|${effectiveTerm}`;

  useEffect(() => {
    if (!effectiveTerm) return;
    let cancelled = false;
    fetchPerformance(effectiveTerm, id)
      .then((data) => {
        if (!cancelled) setResult({ key, data, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setResult({ key, data: null, error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveTerm, id, key]);

  if (!terms) return <LoadingSpinner />;

  const waiting = effectiveTerm !== '' && result?.key !== key;
  const data = !waiting && result?.data ? result.data : null;

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h1 className="h3 mb-0">Academic performance</h1>
        <div className="d-flex gap-2">
          {id && <Link to={`/students/${id}`} className="btn btn-outline-secondary">Back to student</Link>}
          <button className="btn btn-outline-secondary" onClick={() => window.print()} disabled={!data}>
            <i className="bi bi-printer me-1"></i>
            Print
          </button>
        </div>
      </div>

      <div className="mb-3" style={{ maxWidth: 320 }}>
        <label htmlFor="perfTerm" className="form-label small mb-1">Term</label>
        <select id="perfTerm" className="form-select" value={effectiveTerm} onChange={(e) => setTermId(e.target.value)}>
          {terms.map((t) => (
            <option key={t.id} value={t.id}>{t.name} ({t.year_name})</option>
          ))}
        </select>
      </div>

      {waiting ? (
        <LoadingSpinner />
      ) : result?.error ? (
        <div className="alert alert-danger">{result.error}</div>
      ) : !data ? (
        <p className="text-muted">No terms available.</p>
      ) : (
        <>
          <div className="card shadow-sm border-0 mb-3">
            <div className="card-body">
              <div className="fs-5 fw-semibold">{data.student.first_name} {data.student.last_name}</div>
              <div className="text-muted">
                {data.student.student_number} · {data.student.class_name} - Section {data.student.section_name} · {data.term.name}
              </div>
            </div>
          </div>

          <div className="row g-3 mb-3">
            {[
              { label: 'Total marks', value: `${data.summary.obtained} / ${data.summary.possible}` },
              { label: 'Average', value: data.summary.average === null ? '-' : `${data.summary.average}%` },
              { label: 'Overall grade', value: data.summary.grade ?? '-' },
              { label: 'Exams passed', value: `${data.summary.passedCount} of ${data.summary.counted}` },
            ].map((s) => (
              <div key={s.label} className="col-6 col-md-3">
                <div className="card shadow-sm border-0 h-100">
                  <div className="card-body py-3">
                    <div className="text-muted small">{s.label}</div>
                    <div className="fs-5 fw-semibold">{s.value}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="card shadow-sm border-0">
            <div className="card-body">
              {data.exams.length === 0 ? (
                <p className="text-muted mb-0">No exams in this term.</p>
              ) : (
                <div className="table-responsive">
                  <table className="table align-middle mb-2">
                    <thead className="table-light">
                      <tr>
                        <th>Subject</th>
                        <th>Exam</th>
                        <th>Date</th>
                        <th>Marks</th>
                        <th>%</th>
                        <th>Grade</th>
                        <th>Result</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.exams.map((e) => {
                        const passed = e.marks_obtained === null ? null : Number(e.marks_obtained) >= Number(e.pass_marks);
                        return (
                          <tr key={e.id}>
                            <td className="fw-semibold">{e.subject_name}</td>
                            <td className="text-capitalize">{e.name}<div className="small text-muted">{e.exam_type}</div></td>
                            <td className="text-nowrap">{e.exam_date}</td>
                            <td>{e.marks_obtained === null ? '-' : `${Number(e.marks_obtained)} / ${Number(e.total_marks)}`}</td>
                            <td>{e.percentage === null ? '-' : `${Number(e.percentage)}%`}</td>
                            <td>{e.grade ? <span className="badge text-bg-primary">{e.grade}</span> : '-'}</td>
                            <td><ResultBadge absent={e.is_absent} passed={passed} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <p className="small text-muted mb-0">
                Totals and the average count only exams with entered marks. Exams marked absent are listed but not counted.
              </p>
            </div>
          </div>
        </>
      )}
    </>
  );
}