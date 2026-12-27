const db = require('../config/db');
const AppError = require('../utils/AppError');

const LESSON_COUNT_SQL = `
  (SELECT COUNT(*)::int
     FROM class_schedules cs
     JOIN sections s ON s.id = cs.section_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
    WHERE cs.classroom_id = r.id AND ay.is_current)`;

const listClassrooms = async () => {
  const { rows } = await db.query(
    `SELECT r.id, r.name, r.building, r.capacity, r.room_type, r.is_active,
            ${LESSON_COUNT_SQL} AS lesson_count
     FROM classrooms r
     ORDER BY r.is_active DESC, r.name`
  );
  return rows;
};

const getClassroom = async (id) => {
  const { rows } = await db.query(
    `SELECT r.id, r.name, r.building, r.capacity, r.room_type, r.is_active,
            ${LESSON_COUNT_SQL} AS lesson_count
     FROM classrooms r WHERE r.id = $1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Classroom not found', 404);
  return rows[0];
};

const duplicateError = (err) =>
  err.code === '23505' ? new AppError('A classroom with this name already exists', 409) : err;

// A room with scheduled lessons would leave the timetable pointing at a closed room
const assertNoLessons = async (id) => {
  const room = await getClassroom(id);
  if (room.lesson_count > 0) {
    throw new AppError(
      `This classroom has ${room.lesson_count} scheduled lessons. Move them to another room first.`,
      409
    );
  }
};

const createClassroom = async ({ name, building, capacity, roomType, isActive }) => {
  try {
    const { rows } = await db.query(
      `INSERT INTO classrooms (name, building, capacity, room_type, is_active)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [name, building, capacity, roomType, isActive]
    );
    return getClassroom(rows[0].id);
  } catch (err) {
    throw duplicateError(err);
  }
};

const updateClassroom = async (id, { name, building, capacity, roomType, isActive }) => {
  if (!isActive) await assertNoLessons(id); // also returns 404 if the room doesn't exist

  try {
    const result = await db.query(
      `UPDATE classrooms
       SET name = $1, building = $2, capacity = $3, room_type = $4, is_active = $5
       WHERE id = $6`,
      [name, building, capacity, roomType, isActive, id]
    );
    if (result.rowCount === 0) throw new AppError('Classroom not found', 404);
    return getClassroom(id);
  } catch (err) {
    throw duplicateError(err);
  }
};

const deactivateClassroom = async (id) => {
  await assertNoLessons(id);
  await db.query('UPDATE classrooms SET is_active = FALSE WHERE id = $1', [id]);
};

module.exports = { listClassrooms, createClassroom, updateClassroom, deactivateClassroom };