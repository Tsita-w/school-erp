const db = require('../config/db');

// Sections of the current academic year, with their class names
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

module.exports = { listSections };