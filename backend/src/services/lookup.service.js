const db = require('../config/db');

const listSections = async () => {
  const { rows } = await db.query(
    `SELECT s.id, s.name AS section_name, s.capacity, c.id AS class_id, c.name AS class_name
     FROM sections s
     JOIN classes c ON c.id = s.class_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
     WHERE ay.is_current = TRUE
     ORDER BY c.level, s.name`
  );
  return rows;
};

const listSubjects = async () => {
  const { rows } = await db.query(
    'SELECT id, name, code FROM subjects WHERE is_active = TRUE ORDER BY name'
  );
  return rows;
};

const listTeachers = async () => {
  const { rows } = await db.query(
    `SELECT id, first_name || ' ' || last_name AS name
     FROM teachers WHERE status = 'active'
     ORDER BY last_name, first_name`
  );
  return rows;
};

module.exports = { listSections, listSubjects, listTeachers };