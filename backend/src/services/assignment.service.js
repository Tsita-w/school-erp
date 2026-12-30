const db = require('../config/db');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { asText } = require('../utils/sql');

const asId = (value, name) => {
  if (!/^\d{1,15}$/.test(value) || Number(value) < 1) {
    throw new AppError(`${name} must be a positive number`, 400);
  }
  return value;
};

// Which assignments may this user see? SQL on the alias "a".
const assignmentScope = (user, params) => {
  switch (user.role) {
    case 'super_admin':
    case 'school_admin':
    case 'principal':
      return 'TRUE';
    case 'teacher':
      params.push(user.id);
      return `a.teacher_id IN (SELECT id FROM teachers WHERE user_id = $${params.length})`;
    case 'student':
      params.push(user.id);
      return `a.section_id IN (SELECT section_id FROM students
                                WHERE user_id = $${params.length} AND section_id IS NOT NULL)`;
    case 'parent':
      params.push(user.id);
      return `a.section_id IN (
        SELECT st.section_id FROM students st
        JOIN student_guardians sg ON sg.student_id = st.id
        JOIN guardians g ON g.id = sg.guardian_id
        WHERE g.user_id = $${params.length} AND st.section_id IS NOT NULL)`;
    default:
      return 'FALSE';
  }
};

// Which students' results may this user see inside an assignment? SQL on "st".
const resultsScope = (user, params) => {
  if (user.role === 'student') {
    params.push(user.id);
    return `st.user_id = $${params.length}`;
  }
  if (user.role === 'parent') {
    params.push(user.id);
    return `st.id IN (
      SELECT sg.student_id FROM student_guardians sg
      JOIN guardians g ON g.id = sg.guardian_id
      WHERE g.user_id = $${params.length})`;
  }
  return 'TRUE'; // staff who can see the assignment can see its whole roster
};

const BASE_SELECT = `
  SELECT a.id, a.title, a.description, a.due_date, a.max_marks, a.section_id, a.subject_id,
         a.teacher_id, a.created_at,
         c.name AS class_name, s.name AS section_name, sub.name AS subject_name,
         t.first_name || ' ' || t.last_name AS teacher_name
  FROM assignments a
  JOIN sections s   ON s.id = a.section_id
  JOIN classes c    ON c.id = s.class_id
  JOIN subjects sub ON sub.id = a.subject_id
  JOIN teachers t   ON t.id = a.teacher_id`;

// ------------------------------------------------- choices for creating
const listOptions = async (user) => {
  const params = [];
  let teacherFilter = '';
  if (user.role === 'teacher') {
    params.push(user.id);
    teacherFilter = 'AND t.user_id = $1';
  }

  const { rows } = await db.query(
    `SELECT ta.section_id, ta.subject_id, ta.teacher_id,
            c.name AS class_name, s.name AS section_name, sub.name AS subject_name,
            t.first_name || ' ' || t.last_name AS teacher_name
     FROM teacher_assignments ta
     JOIN teachers t        ON t.id = ta.teacher_id
     JOIN sections s        ON s.id = ta.section_id
     JOIN classes c         ON c.id = s.class_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
     JOIN subjects sub      ON sub.id = ta.subject_id
     WHERE ay.is_current = TRUE AND t.status = 'active' ${teacherFilter}
     ORDER BY c.level, s.name, sub.name`,
    params
  );
  return rows;
};

// ----------------------------------------------------------------- list
const listAssignments = async (query, user) => {
  const { page, limit, offset } = parsePagination(query, 10);
  const params = [];
  const where = ['ay.is_current = TRUE', assignmentScope(user, params)];

  const sectionId = asText(query.sectionId);
  if (sectionId) {
    params.push(asId(sectionId, 'sectionId'));
    where.push(`a.section_id = $${params.length}`);
  }

  const subjectId = asText(query.subjectId);
  if (subjectId) {
    params.push(asId(subjectId, 'subjectId'));
    where.push(`a.subject_id = $${params.length}`);
  }

  const when = asText(query.when);
  if (when === 'upcoming') where.push('a.due_date >= NOW()');
  else if (when === 'past') where.push('a.due_date < NOW()');
  else if (when && when !== 'all') throw new AppError('Invalid "when" filter', 400);

  const whereSql = where.join(' AND ');

  const count = await db.query(
    `SELECT COUNT(*) AS total
     FROM assignments a
     JOIN sections s        ON s.id = a.section_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
     WHERE ${whereSql}`,
    params
  );
  const total = Number(count.rows[0].total);

  const { rows } = await db.query(
    `SELECT a.id, a.title, a.due_date, a.max_marks, a.section_id, a.subject_id,
            c.name AS class_name, s.name AS section_name, sub.name AS subject_name,
            t.first_name || ' ' || t.last_name AS teacher_name,
            (SELECT COUNT(*)::int FROM students st
              WHERE st.section_id = a.section_id AND st.status = 'active') AS student_count,
            (SELECT COUNT(*)::int FROM assignment_submissions x
              WHERE x.assignment_id = a.id AND x.status IN ('submitted', 'late', 'graded')) AS submitted_count,
            (SELECT COUNT(*)::int FROM assignment_submissions x
              WHERE x.assignment_id = a.id AND x.status = 'graded') AS graded_count
     FROM assignments a
     JOIN sections s        ON s.id = a.section_id
     JOIN classes c         ON c.id = s.class_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
     JOIN subjects sub      ON sub.id = a.subject_id
     JOIN teachers t        ON t.id = a.teacher_id
     WHERE ${whereSql}
     ORDER BY a.due_date DESC, a.id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return { assignments: rows, meta: buildMeta(total, page, limit) };
};

// -------------------------------------------------------------- get one
const getAssignment = async (id, user) => {
  const params = [id];
  const scope = assignmentScope(user, params);

  const { rows } = await db.query(`${BASE_SELECT} WHERE a.id = $1 AND ${scope}`, params);
  // Missing and out-of-scope both give 404
  if (!rows[0]) throw new AppError('Assignment not found', 404);

  const resultParams = [id, rows[0].section_id];
  const resultScope = resultsScope(user, resultParams);

  const results = await db.query(
    `SELECT st.id AS student_id, st.student_number, st.first_name, st.last_name,
            COALESCE(sub.status, 'pending') AS status, sub.marks_obtained, sub.feedback
     FROM students st
     LEFT JOIN assignment_submissions sub
            ON sub.student_id = st.id AND sub.assignment_id = $1
     WHERE st.section_id = $2 AND st.status = 'active' AND ${resultScope}
     ORDER BY st.last_name, st.first_name, st.id`,
    resultParams
  );

  return { ...rows[0], results: results.rows };
};

// ------------------------------------------------------- ownership check
// Admins may manage everything. A teacher may manage only their own assignments.
const loadForManage = async (id, user) => {
  const { rows } = await db.query(
    `SELECT a.id, a.section_id, a.max_marks, t.user_id AS teacher_user_id
     FROM assignments a
     JOIN teachers t ON t.id = a.teacher_id
     WHERE a.id = $1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Assignment not found', 404);

  if (user.role === 'teacher' && String(rows[0].teacher_user_id) !== String(user.id)) {
    throw new AppError('You can only manage your own assignments', 403);
  }
  return rows[0];
};

// ---------------------------------------------------------------- create
const createAssignment = async (data, user) => {
  // The teacher is whoever teaches this subject in this section (Phase 7)
  const teaching = await db.query(
    `SELECT ta.teacher_id, t.user_id, t.status
     FROM teacher_assignments ta
     JOIN teachers t ON t.id = ta.teacher_id
     WHERE ta.section_id = $1 AND ta.subject_id = $2`,
    [data.sectionId, data.subjectId]
  );
  const row = teaching.rows[0];

  if (!row) throw new AppError('No teacher is assigned to teach this subject in this section', 400);
  if (row.status !== 'active') throw new AppError('The teacher for this subject is not active', 400);
  if (user.role === 'teacher' && String(row.user_id) !== String(user.id)) {
    throw new AppError('You do not teach this subject in this section', 403);
  }

  const { rows } = await db.query(
    `INSERT INTO assignments (section_id, subject_id, teacher_id, title, description, due_date, max_marks)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [data.sectionId, data.subjectId, row.teacher_id, data.title, data.description, data.dueDate, data.maxMarks]
  );
  return getAssignment(rows[0].id, user);
};

// ---------------------------------------------------------------- update
const updateAssignment = async (id, data, user) => {
  await loadForManage(id, user);

  // Business rule: the maximum can't drop below marks that were already given
  const top = await db.query(
    'SELECT MAX(marks_obtained) AS highest FROM assignment_submissions WHERE assignment_id = $1',
    [id]
  );
  const highest = top.rows[0].highest === null ? 0 : Number(top.rows[0].highest);
  if (data.maxMarks < highest) {
    throw new AppError(`A student already has ${highest} marks, so the maximum cannot be lower`, 409);
  }

  await db.query(
    `UPDATE assignments
     SET title = $1, description = $2, due_date = $3, max_marks = $4
     WHERE id = $5`,
    [data.title, data.description, data.dueDate, data.maxMarks, id]
  );
  return getAssignment(id, user);
};

// ---------------------------------------------------------------- delete
const deleteAssignment = async (id, user) => {
  await loadForManage(id, user);

  const graded = await db.query(
    "SELECT COUNT(*)::int AS n FROM assignment_submissions WHERE assignment_id = $1 AND status = 'graded'",
    [id]
  );
  if (graded.rows[0].n > 0) {
    throw new AppError('This assignment already has graded results and cannot be deleted', 409);
  }

  await db.query('DELETE FROM assignments WHERE id = $1', [id]); // ungraded submissions cascade
};

// --------------------------------------------------------- record results
const saveResults = async (id, { results }, user) => {
  const assignment = await loadForManage(id, user);
  const maxMarks = Number(assignment.max_marks);

  const ids = results.map((r) => r.studentId);
  const valid = await db.query(
    `SELECT COUNT(*)::int AS n FROM students
     WHERE section_id = $1 AND status = 'active' AND id = ANY($2::bigint[])`,
    [assignment.section_id, ids]
  );
  if (valid.rows[0].n !== ids.length) {
    throw new AppError('Some students do not belong to this assignment\'s section or are not active', 400);
  }

  const tooHigh = results.find((r) => r.marks !== null && r.marks > maxMarks);
  if (tooHigh) {
    throw new AppError(`Marks cannot be higher than the maximum (${maxMarks})`, 400);
  }

  // Entering marks means the work is graded
  const statuses = results.map((r) => (r.marks !== null ? 'graded' : r.status));

  await db.query(
    `INSERT INTO assignment_submissions
       (assignment_id, student_id, status, marks_obtained, feedback, submitted_at, graded_at)
     SELECT $1, x.student_id, x.status, x.marks, x.feedback,
            CASE WHEN x.status <> 'pending' THEN NOW() END,
            CASE WHEN x.status = 'graded' THEN NOW() END
     FROM UNNEST($2::bigint[], $3::text[], $4::numeric[], $5::text[])
          AS x(student_id, status, marks, feedback)
     ON CONFLICT (assignment_id, student_id) DO UPDATE SET
       status = EXCLUDED.status,
       marks_obtained = EXCLUDED.marks_obtained,
       feedback = EXCLUDED.feedback,
       submitted_at = CASE
         WHEN EXCLUDED.status = 'pending' THEN NULL
         ELSE COALESCE(assignment_submissions.submitted_at, EXCLUDED.submitted_at) END,
       graded_at = CASE WHEN EXCLUDED.status = 'graded' THEN NOW() ELSE NULL END`,
    [id, ids, statuses, results.map((r) => r.marks), results.map((r) => r.feedback)]
  );

  return { saved: results.length };
};

module.exports = {
  listOptions,
  listAssignments,
  getAssignment,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  saveResults,
};