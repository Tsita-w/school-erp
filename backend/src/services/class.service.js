const db = require('../config/db');
const AppError = require('../utils/AppError');

// -------------------------------------------------------------- list
const listClasses = async () => {
  const { rows } = await db.query(
    `SELECT c.id, c.name, c.level, c.description,
       (SELECT COUNT(*)::int FROM sections s
          JOIN academic_years ay ON ay.id = s.academic_year_id
         WHERE s.class_id = c.id AND ay.is_current) AS section_count,
       (SELECT COUNT(*)::int FROM students st
          JOIN sections s ON s.id = st.section_id
          JOIN academic_years ay ON ay.id = s.academic_year_id
         WHERE s.class_id = c.id AND ay.is_current AND st.status = 'active') AS student_count,
       (SELECT COUNT(*)::int FROM class_subjects cs WHERE cs.class_id = c.id) AS subject_count
     FROM classes c
     ORDER BY c.level, c.name`
  );
  return rows;
};

// ------------------------------------------------------------ get one
const getClass = async (id) => {
  const classResult = await db.query(
    'SELECT id, name, level, description FROM classes WHERE id = $1',
    [id]
  );
  if (!classResult.rows[0]) throw new AppError('Class not found', 404);

  const sections = await db.query(
    `SELECT s.id, s.name, s.capacity,
       (SELECT COUNT(*)::int FROM students st
         WHERE st.section_id = s.id AND st.status = 'active') AS student_count,
       (SELECT t.first_name || ' ' || t.last_name
          FROM teacher_assignments ta
          JOIN teachers t ON t.id = ta.teacher_id
         WHERE ta.section_id = s.id AND ta.is_class_teacher
         LIMIT 1) AS class_teacher
     FROM sections s
     JOIN academic_years ay ON ay.id = s.academic_year_id
     WHERE s.class_id = $1 AND ay.is_current
     ORDER BY s.name`,
    [id]
  );

  // Every active subject, marked with whether this class studies it
  const subjects = await db.query(
    `SELECT sub.id, sub.name, sub.code, (cs.class_id IS NOT NULL) AS assigned
     FROM subjects sub
     LEFT JOIN class_subjects cs ON cs.subject_id = sub.id AND cs.class_id = $1
     WHERE sub.is_active
     ORDER BY sub.name`,
    [id]
  );

  return { ...classResult.rows[0], sections: sections.rows, subjects: subjects.rows };
};

// ------------------------------------------------------ create / update
const createClass = async ({ name, level, description }) => {
  const { rows } = await db.query(
    'INSERT INTO classes (name, level, description) VALUES ($1, $2, $3) RETURNING id',
    [name, level, description]
  );
  return getClass(rows[0].id);
};

const updateClass = async (id, { name, level, description }) => {
  const result = await db.query(
    'UPDATE classes SET name = $1, level = $2, description = $3 WHERE id = $4',
    [name, level, description, id]
  );
  if (result.rowCount === 0) throw new AppError('Class not found', 404);
  return getClass(id);
};

// ------------------------------------------------------------- delete
const deleteClass = async (id) => {
  const check = await db.query(
    `SELECT (SELECT COUNT(*)::int FROM sections WHERE class_id = $1) AS sections
     FROM classes WHERE id = $1`,
    [id]
  );
  if (!check.rows[0]) throw new AppError('Class not found', 404);
  if (check.rows[0].sections > 0) {
    throw new AppError('This class still has sections. Delete its sections first.', 409);
  }

  try {
    await db.query('DELETE FROM classes WHERE id = $1', [id]);
  } catch (err) {
    // For example, examinations that point to this class
    if (err.code === '23503') {
      throw new AppError('This class is used by other records and cannot be deleted', 409);
    }
    throw err;
  }
};

// --------------------------------------------------- subjects of a class
const setClassSubjects = async (id, subjectIds) => {
  await db.withTransaction(async (client) => {
    const exists = await client.query('SELECT id FROM classes WHERE id = $1', [id]);
    if (!exists.rows[0]) throw new AppError('Class not found', 404);

    // Business rule: you can't drop a subject that a teacher is assigned to in this class
    const blocked = await client.query(
      `SELECT DISTINCT sub.name
       FROM teacher_assignments ta
       JOIN sections s   ON s.id = ta.section_id
       JOIN subjects sub ON sub.id = ta.subject_id
       WHERE s.class_id = $1 AND ta.subject_id <> ALL($2::int[])`,
      [id, subjectIds]
    );
    if (blocked.rows.length > 0) {
      const names = blocked.rows.map((r) => r.name).join(', ');
      throw new AppError(`Cannot remove ${names}: a teacher is assigned to it in this class`, 409);
    }

    await client.query(
      'DELETE FROM class_subjects WHERE class_id = $1 AND subject_id <> ALL($2::int[])',
      [id, subjectIds]
    );
    await client.query(
      `INSERT INTO class_subjects (class_id, subject_id)
       SELECT $1, UNNEST($2::int[])
       ON CONFLICT DO NOTHING`,
      [id, subjectIds]
    );
  });

  return getClass(id);
};

module.exports = { listClasses, getClass, createClass, updateClass, deleteClass, setClassSubjects };