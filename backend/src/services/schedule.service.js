const db = require('../config/db');
const AppError = require('../utils/AppError');
const { asText } = require('../utils/sql');

// to_char gives 'HH:MM', which is what <input type="time"> expects
const SELECT_SQL = `
  SELECT cs.id, cs.section_id, cs.subject_id, cs.teacher_id, cs.classroom_id, cs.day_of_week,
         to_char(cs.start_time, 'HH24:MI') AS start_time,
         to_char(cs.end_time,   'HH24:MI') AS end_time,
         c.name AS class_name, s.name AS section_name,
         sub.name AS subject_name, sub.code AS subject_code,
         t.first_name || ' ' || t.last_name AS teacher_name,
         r.name AS classroom_name
  FROM class_schedules cs
  JOIN sections s        ON s.id = cs.section_id
  JOIN classes c         ON c.id = s.class_id
  JOIN academic_years ay ON ay.id = s.academic_year_id
  JOIN subjects sub      ON sub.id = cs.subject_id
  JOIN teachers t        ON t.id = cs.teacher_id
  JOIN classrooms r      ON r.id = cs.classroom_id`;

// The constraint names come from schema.sql (Phase 2)
const CONFLICT_MESSAGES = {
  no_teacher_overlap: 'This teacher already has a lesson at that time',
  no_room_overlap: 'This classroom is already booked at that time',
  no_section_overlap: 'This section already has a lesson at that time',
};

const asId = (value, name) => {
  if (!/^\d{1,9}$/.test(value) || Number(value) < 1) {
    throw new AppError(`${name} must be a positive number`, 400);
  }
  return Number(value);
};

const mapDbError = (err) => {
  if (err.code === '23P01') {
    return new AppError(CONFLICT_MESSAGES[err.constraint] ?? 'This lesson conflicts with another lesson', 409);
  }
  if (err.code === '23503') {
    return new AppError('The section, subject, teacher or classroom does not exist', 400);
  }
  return err;
};

// ---------------------------------------------------------------- list
const listSchedules = async (query, user) => {
  const where = ['ay.is_current = TRUE'];
  const params = [];

  const filters = [
    ['sectionId', 'cs.section_id'],
    ['teacherId', 'cs.teacher_id'],
    ['classroomId', 'cs.classroom_id'],
  ];
  for (const [field, column] of filters) {
    const value = asText(query[field]);
    if (value) {
      params.push(asId(value, field));
      where.push(`${column} = $${params.length}`);
    }
  }

  // Row-level scoping: a student sees only their own section's timetable
  if (user.role === 'student') {
    params.push(user.id);
    where.push(`cs.section_id = (SELECT section_id FROM students WHERE user_id = $${params.length})`);
  }

  const { rows } = await db.query(
    `${SELECT_SQL} WHERE ${where.join(' AND ')} ORDER BY cs.day_of_week, cs.start_time`,
    params
  );
  return rows;
};

const getSchedule = async (id) => {
  const { rows } = await db.query(`${SELECT_SQL} WHERE cs.id = $1`, [id]);
  if (!rows[0]) throw new AppError('Lesson not found', 404);
  return rows[0];
};

// ------------------------------------------- teacher + subject choices
const getSectionOptions = async (query) => {
  const sectionId = asId(asText(query.sectionId), 'sectionId');
  const { rows } = await db.query(
    `SELECT ta.teacher_id, ta.subject_id, sub.name AS subject_name,
            t.first_name || ' ' || t.last_name AS teacher_name
     FROM teacher_assignments ta
     JOIN subjects sub ON sub.id = ta.subject_id
     JOIN teachers t   ON t.id = ta.teacher_id
     WHERE ta.section_id = $1 AND t.status = 'active'
     ORDER BY sub.name`,
    [sectionId]
  );
  return rows;
};

// ----------------------------------------------------- business rules
const assertBookable = async ({ sectionId, subjectId, teacherId, classroomId }) => {
  const assigned = await db.query(
    `SELECT t.status
     FROM teacher_assignments ta
     JOIN teachers t ON t.id = ta.teacher_id
     WHERE ta.section_id = $1 AND ta.subject_id = $2 AND ta.teacher_id = $3`,
    [sectionId, subjectId, teacherId]
  );
  if (!assigned.rows[0]) {
    throw new AppError(
      'This teacher is not assigned to teach that subject in this section. Assign them on the teacher page first.',
      400
    );
  }
  if (assigned.rows[0].status !== 'active') {
    throw new AppError('This teacher is not active', 400);
  }

  const room = await db.query('SELECT is_active FROM classrooms WHERE id = $1', [classroomId]);
  if (!room.rows[0]) throw new AppError('Classroom does not exist', 400);
  if (!room.rows[0].is_active) throw new AppError('This classroom is inactive', 400);
};

// ------------------------------------------------------ create / update
const createSchedule = async (data) => {
  await assertBookable(data);

  try {
    const { rows } = await db.query(
      `INSERT INTO class_schedules
         (section_id, subject_id, teacher_id, classroom_id, day_of_week, start_time, end_time)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [data.sectionId, data.subjectId, data.teacherId, data.classroomId, data.dayOfWeek, data.startTime, data.endTime]
    );
    return getSchedule(rows[0].id);
  } catch (err) {
    throw mapDbError(err);
  }
};

const updateSchedule = async (id, data) => {
  await assertBookable(data);

  try {
    const result = await db.query(
      `UPDATE class_schedules SET
         section_id = $1, subject_id = $2, teacher_id = $3, classroom_id = $4,
         day_of_week = $5, start_time = $6, end_time = $7
       WHERE id = $8`,
      [data.sectionId, data.subjectId, data.teacherId, data.classroomId, data.dayOfWeek, data.startTime, data.endTime, id]
    );
    if (result.rowCount === 0) throw new AppError('Lesson not found', 404);
    return getSchedule(id);
  } catch (err) {
    throw mapDbError(err);
  }
};

const deleteSchedule = async (id) => {
  const result = await db.query('DELETE FROM class_schedules WHERE id = $1', [id]);
  if (result.rowCount === 0) throw new AppError('Lesson not found', 404);
};

module.exports = {
  listSchedules,
  getSectionOptions,
  createSchedule,
  updateSchedule,
  deleteSchedule,
};