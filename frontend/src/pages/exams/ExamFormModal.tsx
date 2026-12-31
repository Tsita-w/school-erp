import { useEffect, useState, type FormEvent } from 'react';
import { fetchClass, fetchClasses } from '../../api/classes.api';
import { createExam, fetchTerms, updateExam } from '../../api/exams.api';
import FormModal from '../../components/FormModal';
import type { ClassListItem, ClassSubjectChoice, ExamDetail, ExamType, TermOption } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface ExamFormModalProps {
  item: ExamDetail | null; // null = create a new exam
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface SubjectsState {
  classId: string;
  items: ClassSubjectChoice[];
}

export default function ExamFormModal({ item, onClose, onSaved }: ExamFormModalProps) {
  const [terms, setTerms] = useState<TermOption[]>([]);
  const [classes, setClasses] = useState<ClassListItem[]>([]);
  const [subjectsState, setSubjectsState] = useState<SubjectsState | null>(null);

  const [termId, setTermId] = useState('');
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examType, setExamType] = useState<ExamType>('midterm');
  const [name, setName] = useState(item?.name ?? '');
  const [examDate, setExamDate] = useState(item?.exam_date ?? '');
  const [startTime, setStartTime] = useState(item?.start_time ?? '');
  const [duration, setDuration] = useState(item?.duration_minutes ? String(item.duration_minutes) : '');
  const [totalMarks, setTotalMarks] = useState(item ? String(Number(item.total_marks)) : '100');
  const [passMarks, setPassMarks] = useState(item ? String(Number(item.pass_marks)) : '50');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Terms and classes are only needed when creating
  useEffect(() => {
    if (item) return;
    Promise.all([fetchTerms(), fetchClasses()])
      .then(([t, c]) => {
        setTerms(t.filter((x) => x.is_current));
        setClasses(c);
      })
      .catch((err) => setServerError(getErrorMessage(err)));
  }, [item]);

  // The subject list belongs to the chosen class
  useEffect(() => {
    if (item || !classId) return;
    let cancelled = false;
    fetchClass(classId)
      .then((detail) => {
        if (!cancelled) setSubjectsState({ classId, items: detail.subjects.filter((s) => s.assigned) });
      })
      .catch(() => {
        if (!cancelled) setSubjectsState({ classId, items: [] });
      });
    return () => {
      cancelled = true;
    };
  }, [item, classId]);

  const subjects = subjectsState?.classId === classId ? subjectsState.items : [];
  const term = item
    ? { start: item.term_start, end: item.term_end, name: item.term_name }
    : (() => {
        const t = terms.find((x) => String(x.id) === termId);
        return t ? { start: t.start_date, end: t.end_date, name: t.name } : null;
      })();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const found: Record<string, string> = {};
    if (!item) {
      if (!termId) found.term = 'Choose a term';
      if (!classId) found.class = 'Choose a class';
      if (!subjectId) found.subject = 'Choose a subject';
    }
    if (!name.trim()) found.name = 'Exam name is required';
    if (!examDate) found.date = 'Choose the exam date';
    else if (term && (examDate < term.start || examDate > term.end)) {
      found.date = `The date must be within ${term.name} (${term.start} to ${term.end})`;
    }
    const total = Number(totalMarks);
    const pass = Number(passMarks);
    if (!Number.isFinite(total) || total <= 0) found.total = 'Total marks must be above 0';
    if (!Number.isFinite(pass) || pass < 0) found.pass = 'Pass marks cannot be negative';
    else if (pass > total) found.pass = 'Pass marks cannot be higher than total marks';
    if (duration && (!Number.isInteger(Number(duration)) || Number(duration) < 1)) {
      found.duration = 'Enter the duration in whole minutes';
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const common = {
      name: name.trim(),
      examDate,
      startTime: startTime || null,
      durationMinutes: duration ? Number(duration) : null,
      totalMarks: total,
      passMarks: pass,
    };

    setSubmitting(true);
    try {
      if (item) {
        await updateExam(item.id, common);
      } else {
        await createExam({
          ...common,
          termId: Number(termId),
          classId: Number(classId),
          subjectId: Number(subjectId),
          examType,
        });
      }
      onSaved(item ? 'Exam updated' : 'Exam created');
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const invalid = (field: string) => (errors[field] ? 'is-invalid' : '');

  return (
    <FormModal title={item ? 'Edit exam' : 'New exam'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {serverError && <div className="alert alert-danger py-2">{serverError}</div>}

          {item ? (
            <p className="text-muted small">
              {item.class_name} · {item.subject_name} · {item.term_name}
            </p>
          ) : (
            <div className="row g-3 mb-3">
              <div className="col-12 col-sm-6">
                <label htmlFor="exTerm" className="form-label">Term</label>
                <select id="exTerm" className={`form-select ${invalid('term')}`} value={termId} onChange={(e) => setTermId(e.target.value)}>
                  <option value="">Select...</option>
                  {terms.map((t) => (
                    <option key={t.id} value={t.id}>{t.name} ({t.year_name})</option>
                  ))}
                </select>
                {errors.term && <div className="invalid-feedback">{errors.term}</div>}
              </div>
              <div className="col-12 col-sm-6">
                <label htmlFor="exType" className="form-label">Type</label>
                <select id="exType" className="form-select" value={examType} onChange={(e) => setExamType(e.target.value as ExamType)}>
                  <option value="quiz">Quiz</option>
                  <option value="midterm">Midterm</option>
                  <option value="final">Final</option>
                </select>
              </div>
              <div className="col-12 col-sm-6">
                <label htmlFor="exClass" className="form-label">Class</label>
                <select
                  id="exClass"
                  className={`form-select ${invalid('class')}`}
                  value={classId}
                  onChange={(e) => {
                    setClassId(e.target.value);
                    setSubjectId('');
                  }}
                >
                  <option value="">Select...</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {errors.class && <div className="invalid-feedback">{errors.class}</div>}
              </div>
              <div className="col-12 col-sm-6">
                <label htmlFor="exSubject" className="form-label">Subject</label>
                <select id="exSubject" className={`form-select ${invalid('subject')}`} value={subjectId} onChange={(e) => setSubjectId(e.target.value)} disabled={!classId}>
                  <option value="">{classId ? 'Select...' : 'Choose a class first'}</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
                {errors.subject && <div className="invalid-feedback">{errors.subject}</div>}
              </div>
            </div>
          )}

          <div className="mb-3">
            <label htmlFor="exName" className="form-label">Exam name</label>
            <input id="exName" className={`form-control ${invalid('name')}`} placeholder="e.g. Grade 5 Maths Midterm" value={name} onChange={(e) => setName(e.target.value)} />
            {errors.name && <div className="invalid-feedback">{errors.name}</div>}
          </div>

          <div className="row g-3">
            <div className="col-12 col-sm-5">
              <label htmlFor="exDate" className="form-label">Date</label>
              <input id="exDate" type="date" className={`form-control ${invalid('date')}`} min={term?.start} max={term?.end} value={examDate} onChange={(e) => setExamDate(e.target.value)} />
              {errors.date && <div className="invalid-feedback">{errors.date}</div>}
            </div>
            <div className="col-6 col-sm-3">
              <label htmlFor="exStart" className="form-label">Start</label>
              <input id="exStart" type="time" className="form-control" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </div>
            <div className="col-6 col-sm-4">
              <label htmlFor="exDur" className="form-label">Minutes</label>
              <input id="exDur" type="number" className={`form-control ${invalid('duration')}`} value={duration} onChange={(e) => setDuration(e.target.value)} />
              {errors.duration && <div className="invalid-feedback">{errors.duration}</div>}
            </div>
            <div className="col-6">
              <label htmlFor="exTotal" className="form-label">Total marks</label>
              <input id="exTotal" type="number" step="0.5" className={`form-control ${invalid('total')}`} value={totalMarks} onChange={(e) => setTotalMarks(e.target.value)} />
              {errors.total && <div className="invalid-feedback">{errors.total}</div>}
            </div>
            <div className="col-6">
              <label htmlFor="exPass" className="form-label">Pass marks</label>
              <input id="exPass" type="number" step="0.5" className={`form-control ${invalid('pass')}`} value={passMarks} onChange={(e) => setPassMarks(e.target.value)} />
              {errors.pass && <div className="invalid-feedback">{errors.pass}</div>}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save'}
          </button>
        </div>
      </form>
    </FormModal>
  );
}