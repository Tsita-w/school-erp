const db = require('../config/db');
const AppError = require('../utils/AppError');

const listSubjects = async () => {
  const { rows } = await db.query(
    `SELECT sub.id, sub.name, sub.code, sub.description, sub.is_active,
            (SELECT COUNT(*)::int FROM class_subjects cs WHERE cs.subject_id = sub.id) AS class_count
     FROM subjects sub
     ORDER BY sub.is_active DESC, sub.name`
  );
  return rows;
};

const getSubject = async (id) => {
  const { rows } = await db.query(
    `SELECT sub.id, sub.name, sub.code, sub.description, sub.is_active,
            (SELECT COUNT(*)::int FROM class_subjects cs WHERE cs.subject_id = sub.id) AS class_count
     FROM subjects sub WHERE sub.id = $1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Subject not found', 404);
  return rows[0];
};

const duplicateError = (err) => {
  if (err.code === '23505') {
    return new AppError('A subject with this name or code already exists', 409);
  }
  return err;
};

const createSubject = async ({ name, code, description, isActive }) => {
  try {
    const { rows } = await db.query(
      `INSERT INTO subjects (name, code, description, is_active)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [name, code, description, isActive]
    );
    return getSubject(rows[0].id);
  } catch (err) {
    throw duplicateError(err);
  }
};

const updateSubject = async (id, { name, code, description, isActive }) => {
  try {
    const result = await db.query(
      `UPDATE subjects SET name = $1, code = $2, description = $3, is_active = $4 WHERE id = $5`,
      [name, code, description, isActive, id]
    );
    if (result.rowCount === 0) throw new AppError('Subject not found', 404);
    return getSubject(id);
  } catch (err) {
    throw duplicateError(err);
  }
};

// Subjects are deactivated, not deleted: exams and timetables refer to them
const deactivateSubject = async (id) => {
  const result = await db.query('UPDATE subjects SET is_active = FALSE WHERE id = $1', [id]);
  if (result.rowCount === 0) throw new AppError('Subject not found', 404);
};

module.exports = { listSubjects, createSubject, updateSubject, deactivateSubject };