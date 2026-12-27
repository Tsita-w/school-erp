import { useEffect, useMemo, useState } from 'react';
import { fetchClassrooms } from '../../api/classrooms.api';
import { fetchSections, fetchTeacherOptions } from '../../api/lookups.api';
import { deleteSchedule, fetchSchedules, type ScheduleQuery } from '../../api/schedules.api';
import ConfirmModal from '../../components/ConfirmModal';
import LoadingSpinner from '../../components/LoadingSpinner';
import { CORE_DAYS, DAY_NAMES, DAY_ORDER } from '../../constants/days';
import { useAuth } from '../../hooks/useAuth';
import type { ClassroomItem, ScheduleEntry, SectionOption, TeacherOption } from '../../types';
import { getErrorMessage } from '../../utils/getErrorMessage';
import LessonFormModal from './LessonFormModal';

type ViewMode = 'section' | 'teacher' | 'classroom';

interface FetchResult {
  key: string;
  entries: ScheduleEntry[];
  error: string;
}

const buildQuery = (view: ViewMode, id: string): ScheduleQuery =>
  view === 'section' ? { sectionId: id } : view === 'teacher' ? { teacherId: id } : { classroomId: id };

export default function TimetablePage() {
  const { hasPermission } = useAuth();
  const canPick = hasPermission('classes:read'); // students can't pick; the server shows their own section
  const canManage = hasPermission('schedules:manage');

  const [view, setView] = useState<ViewMode>('section');
  const [entityId, setEntityId] = useState('');
  const [sections, setSections] = useState<SectionOption[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);
  const [classrooms, setClassrooms] = useState<ClassroomItem[]>([]);
  const [lookupsLoaded, setLookupsLoaded] = useState(!canPick);

  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<FetchResult | null>(null);

  const [modal, setModal] = useState<{ item: ScheduleEntry | null } | null>(null);
  const [toDelete, setToDelete] = useState<ScheduleEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!canPick) return;
    Promise.all([fetchSections(), fetchTeacherOptions(), fetchClassrooms()])
      .then(([s, t, c]) => {
        setSections(s);
        setTeachers(t);
        setClassrooms(c);
      })
      .catch(() => undefined)
      .finally(() => setLookupsLoaded(true));
  }, [canPick]);

  const options = useMemo(() => {
    if (view === 'section') {
      return sections.map((s) => ({ id: String(s.id), label: `${s.class_name} - Section ${s.section_name}` }));
    }
    if (view === 'teacher') return teachers.map((t) => ({ id: t.id, label: t.name }));
    return classrooms.filter((c) => c.is_active).map((c) => ({ id: String(c.id), label: c.name }));
  }, [view, sections, teachers, classrooms]);

  // Until the user picks something, show the first item in the list
  const effectiveId = entityId || options[0]?.id || '';

  const query: ScheduleQuery | null = canPick ? (effectiveId ? buildQuery(view, effectiveId) : null) : {};
  const queryJson = JSON.stringify(query);
  const fetchKey = `${queryJson}#${reloadKey}`;

  useEffect(() => {
    const q = JSON.parse(queryJson) as ScheduleQuery | null;
    if (!q) return;
    let cancelled = false;
    fetchSchedules(q)
      .then((entries) => {
        if (!cancelled) setResult({ key: fetchKey, entries, error: '' });
      })
      .catch((err) => {
        if (!cancelled) setResult({ key: fetchKey, entries: [], error: getErrorMessage(err) });
      });
    return () => {
      cancelled = true;
    };
  }, [queryJson, fetchKey]);

  const waiting = query !== null && result?.key !== fetchKey;
  const entries = !waiting && result ? result.entries : [];
  const reload = () => setReloadKey((k) => k + 1);

  const visibleDays = DAY_ORDER.filter(
    (d) => CORE_DAYS.includes(d) || entries.some((e) => e.day_of_week === d)
  );
  const lessonsOn = (day: number) =>
    entries.filter((e) => e.day_of_week === day).sort((a, b) => a.start_time.localeCompare(b.start_time));

  const changeView = (next: ViewMode) => {
    setView(next);
    setEntityId('');
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setBusy(true);
    setNotice('');
    setActionError('');
    try {
      await deleteSchedule(toDelete.id);
      setNotice('Lesson deleted');
      reload();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusy(false);
      setToDelete(null);
    }
  };

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Timetable</h1>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setModal({ item: null })}>
            <i className="bi bi-plus-lg me-1"></i>
            Add Lesson
          </button>
        )}
      </div>

      {notice && (
        <div className="alert alert-success alert-dismissible py-2">
          {notice}
          <button type="button" className="btn-close" aria-label="Close" onClick={() => setNotice('')} />
        </div>
      )}
      {actionError && <div className="alert alert-danger py-2">{actionError}</div>}

      {canPick && (
        <div className="card shadow-sm border-0 mb-3">
          <div className="card-body">
            <div className="row g-2 align-items-center">
              <div className="col-12 col-md-auto">
                <div className="btn-group" role="group" aria-label="View timetable by">
                  {(['section', 'teacher', 'classroom'] as ViewMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      className={`btn btn-sm ${view === mode ? 'btn-primary' : 'btn-outline-primary'}`}
                      onClick={() => changeView(mode)}
                    >
                      By {mode}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-12 col-md">
                <select
                  className="form-select"
                  value={effectiveId}
                  onChange={(e) => setEntityId(e.target.value)}
                  aria-label={`Choose a ${view}`}
                >
                  {options.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {query === null ? (
        lookupsLoaded ? (
          <p className="text-center text-muted py-4">Nothing to show yet. Create classes, teachers or classrooms first.</p>
        ) : (
          <LoadingSpinner />
        )
      ) : waiting ? (
        <LoadingSpinner />
      ) : result?.error ? (
        <div className="alert alert-danger">{result.error}</div>
      ) : (
        visibleDays.map((day) => {
          const lessons = lessonsOn(day);
          return (
            <div key={day} className="card shadow-sm border-0 mb-3">
              <div className="card-header bg-white fw-semibold">{DAY_NAMES[day]}</div>
              <div className="card-body">
                {lessons.length === 0 ? (
                  <span className="text-muted">No lessons</span>
                ) : (
                  <div className="table-responsive">
                    <table className="table align-middle mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>Time</th>
                          <th>Subject</th>
                          {view !== 'section' && canPick && <th>Class</th>}
                          {view !== 'teacher' && <th>Teacher</th>}
                          {view !== 'classroom' && <th>Room</th>}
                          {canManage && <th className="text-end">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {lessons.map((l) => (
                          <tr key={l.id}>
                            <td className="text-nowrap">{l.start_time} - {l.end_time}</td>
                            <td className="fw-semibold">{l.subject_name}</td>
                            {view !== 'section' && canPick && <td>{l.class_name} - {l.section_name}</td>}
                            {view !== 'teacher' && <td>{l.teacher_name}</td>}
                            {view !== 'classroom' && <td>{l.classroom_name}</td>}
                            {canManage && (
                              <td className="text-end text-nowrap">
                                <button className="btn btn-sm btn-outline-primary me-1" title="Edit" onClick={() => setModal({ item: l })}>
                                  <i className="bi bi-pencil"></i>
                                </button>
                                <button className="btn btn-sm btn-outline-danger" title="Delete" onClick={() => setToDelete(l)}>
                                  <i className="bi bi-trash"></i>
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}

      {modal && (
        <LessonFormModal
          item={modal.item}
          defaultSectionId={view === 'section' ? effectiveId : ''}
          sections={sections}
          classrooms={classrooms}
          onClose={() => setModal(null)}
          onSaved={(message) => {
            setModal(null);
            setNotice(message);
            reload();
          }}
        />
      )}

      <ConfirmModal
        show={toDelete !== null}
        title="Delete lesson"
        message={`Delete ${toDelete?.subject_name ?? ''} on ${toDelete ? DAY_NAMES[toDelete.day_of_week] : ''} at ${toDelete?.start_time ?? ''}?`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}