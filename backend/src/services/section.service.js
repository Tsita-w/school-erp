const db = require('../config/db');
const AppError = require('../utils/AppError');

const getCurrentYearId = async () => {
  const { rows } = await db.query('SELECT id FROM academic_years WHERE is_current = TRUE');
  if (!rows[0]) throw new AppError('No current academic year is set', 400);
  return rows[0].id;
};

const duplicateMessage = (name) => `Section ${name} already exists in this class`;

const createSection = async (classId, { name, capacity }) => {
  const exists = await db.query('SELECT id FROM classes WHERE id = $1', [classId]);
  if (!exists.rows[0]) throw new AppError('Class not found', 404);

  const yearId = await getCurrentYearId();

  try {
    const { rows } = await db.query(
      `INSERT INTO sections (class_id, academic_year_id, name, capacity)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, capacity`,
      [classId, yearId, name, capacity]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') throw new AppError(duplicateMessage(name), 409);
    throw err;
  }
};

const updateSection = async (id, { name, capacity }) => {
  const current = await db.query(
    `SELECT (SELECT COUNT(*)::int FROM students WHERE section_id = $1 AND status = 'active') AS enrolled
     FROM sections WHERE id = $1`,
    [id]
  );
  if (!current.rows[0]) throw new AppError('Section not found', 404);

  const { enrolled } = current.rows[0];
  if (capacity < enrolled) {
    throw new AppError(`This section has ${enrolled} active students, so the capacity cannot be lower than that`, 409);
  }

  try {
    const { rows } = await db.query(
      'UPDATE sections SET name = $1, capacity = $2 WHERE id = $3 RETURNING id, name, capacity',
      [name, capacity, id]
    );
    return rows[0];
  } catch (err) {
    if (err.code === '23505') throw new AppError(duplicateMessage(name), 409);
    throw err;
  }
};

const deleteSection = async (id) => {
  const current = await db.query(
    `SELECT (SELECT COUNT(*)::int FROM students WHERE section_id = $1) AS students
     FROM sections WHERE id = $1`,
    [id]
  );
  if (!current.rows[0]) throw new AppError('Section not found', 404);

  // students.section_id is ON DELETE SET NULL, so we must check ourselves
  if (current.rows[0].students > 0) {
    throw new AppError('This section still has students. Move them to another section first.', 409);
  }

  try {
    await db.query('DELETE FROM sections WHERE id = $1', [id]);
  } catch (err) {
    if (err.code === '23503') {
      throw new AppError('This section has attendance or other records and cannot be deleted', 409);
    }
    throw err;
  }
};

module.exports = { createSection, updateSection, deleteSection };