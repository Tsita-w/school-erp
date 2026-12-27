import { useEffect, useState, type FormEvent } from 'react';
import { fetchScheduleOptions } from '../../api/schedules.api';
import { createSchedule, updateSchedule } from '../../api/schedules.api';
import FormModal from '../../components/FormModal';
import { CORE_DAYS, DAY_NAMES, DAY_ORDER } from '../../constants/days';
import type { ClassroomItem, ScheduleEntry, ScheduleOption, SectionOption } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';

interface LessonFormModalProps {
  item: ScheduleEntry | null; // null = add a new lesson
  defaultSectionId: string;
  sections: SectionOption[];
  classrooms: ClassroomItem[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

interface OptionsState {
  sectionId: string;
  items: ScheduleOption[];
  error: string;
}

export default function LessonFormModal({
  item,
  defaultSectionId,
  sections,
  classrooms,
  onClose,
  onSaved,
}: LessonFormModalProps) {
  const [sectionId, setSectionId] = useState(item ? String(item.section_id) : defaultSectionId);
  const [pair, setPair] = useState(item ? `${item.teacher_id}:${item.subject_id}` : '');
  const [classroomId, setClassroomId] = useState(item ? String(item.classroom_id) : '');
  const [day, setDay] = useState(item ? String(item.day_of_week) : '');
  const [startTime, setStartTime] = useState(item?.start_time ?? '');
  const [endTime, setEndTime] = useState(item?.end_time ?? '');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [optionsState, setOptionsState] = useState<OptionsState | null>(null);

  useEffect(() => {
    if (!sectionId) return;
    let cancelled = false;
    fetchScheduleOptions(sectionId)
      .then((items) => {
        if (!cancelled) setOptionsState({ sectionId, items, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setOptionsState({ sectionId, items: [], error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [sectionId]);

  const optionsReady = optionsState?.sectionId === sectionId;
  const options = optionsReady ? optionsState.items : [];

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setServerError('');

    const found: Record<string, string> = {};
    if (!sectionId) found.section = 'Choose a section';
    if (!pair) found.pair = 'Choose a subject and teacher';
    if (!classroomId) found.classroom = 'Choose a classroom';
    if (!day) found.day = 'Choose a day';
    if (!startTime) found.startTime = 'Start time is required';
    if (!endTime) found.endTime = 'End time is required';
    else if (startTime && endTime <= startTime) found.endTime = 'End time must be after the start time';
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const [teacherId, subjectId] = pair.split(':');
    const payload = {
      sectionId: Number(sectionId),
      subjectId: Number(subjectId),
      teacherId: Number(teacherId),
      classroomId: Number(classroomId),
      dayOfWeek: Number(day),
      startTime,
      endTime,
    };

    setSubmitting(true);
    try {
      if (item) await updateSchedule(item.id, payload);
      else await createSchedule(payload);
      onSaved(item ? 'Lesson updated' : 'Lesson added');
    } catch (err) {
      setServerError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  const days = DAY_ORDER.filter((d) => CORE_DAYS.includes(d) || String(d) === day);

  return (
    <FormModal title={item ? 'Edit lesson' : 'Add lesson'} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {serverError && <div className="alert alert-danger py-2">{serverError}</div>}
          {optionsState?.error && optionsState.sectionId === sectionId && (
            <div className="alert alert-warning py-2">{optionsState.error}</div>
          )}

          <div className="mb-3">
            <label htmlFor="lsSection" className="form-label">Class section</label>
            <select
              id="lsSection"
              className={`form-select ${errors.section ? 'is-invalid' : ''}`}
              value={sectionId}
              onChange={(e) => {
                setSectionId(e.target.value);
                setPair(''); // the teacher list belongs to the section
              }}
            >
              <option value="">Select...</option>
              {sections.map((s) => (
                <option key={s.id} value={s.id}>{s.class_name} - Section {s.section_name}</option>
              ))}
            </select>
            {errors.section && <div className="invalid-feedback">{errors.section}</div>}
          </div>

          <div className="mb-3">
            <label htmlFor="lsPair" className="form-label">Subject and teacher</label>
            <select
              id="lsPair"
              className={`form-select ${errors.pair ? 'is-invalid' : ''}`}
              value={pair}
              onChange={(e) => setPair(e.target.value)}
              disabled={!sectionId}
            >
              <option value="">
                {!sectionId ? 'Choose a section first' : !optionsReady ? 'Loading...' : options.length === 0 ? 'No teachers assigned to this section' : 'Select...'}
              </option>
              {options.map((o) => (
                <option key={`${o.teacher_id}:${o.subject_id}`} value={`${o.teacher_id}:${o.subject_id}`}>
                  {o.subject_name} - {o.teacher_name}
                </option>
              ))}
            </select>
            {errors.pair && <div className="invalid-feedback">{errors.pair}</div>}
            {optionsReady && options.length === 0 && (
              <div className="form-text">Assign teachers to this section on the Teachers page first.</div>
            )}
          </div>

          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <label htmlFor="lsRoom" className="form-label">Classroom</label>
              <select id="lsRoom" className={`form-select ${errors.classroom ? 'is-invalid' : ''}`} value={classroomId} onChange={(e) => setClassroomId(e.target.value)}>
                <option value="">Select...</option>
                {classrooms
                  .filter((r) => r.is_active || String(r.id) === classroomId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
              </select>
              {errors.classroom && <div className="invalid-feedback">{errors.classroom}</div>}
            </div>
            <div className="col-12 col-sm-6">
              <label htmlFor="lsDay" className="form-label">Day</label>
              <select id="lsDay" className={`form-select ${errors.day ? 'is-invalid' : ''}`} value={day} onChange={(e) => setDay(e.target.value)}>
                <option value="">Select...</option>
                {days.map((d) => (
                  <option key={d} value={d}>{DAY_NAMES[d]}</option>
                ))}
              </select>
              {errors.day && <div className="invalid-feedback">{errors.day}</div>}
            </div>
            <div className="col-6">
              <label htmlFor="lsStart" className="form-label">Start</label>
              <input id="lsStart" type="time" className={`form-control ${errors.startTime ? 'is-invalid' : ''}`} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
              {errors.startTime && <div className="invalid-feedback">{errors.startTime}</div>}
            </div>
            <div className="col-6">
              <label htmlFor="lsEnd" className="form-label">End</label>
              <input id="lsEnd" type="time" className={`form-control ${errors.endTime ? 'is-invalid' : ''}`} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
              {errors.endTime && <div className="invalid-feedback">{errors.endTime}</div>}
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-outline-secondary" onClick={onClose} disabled={submitting}>Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Saving...' : 'Save lesson'}
          </button>
        </div>
      </form>
    </FormModal>
  );
}