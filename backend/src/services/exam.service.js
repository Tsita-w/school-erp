const db = require('../config/db');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { asText } = require('../utils/sql');
const { studentScope } = require('../utils/scopes');

const asId = (value, name) => {
  if (!/^\d{1,15}$/.test(value) || Number(value) < 1) {
    throw new AppError(`${name} must be a positive number`, 400);
  }
  return value;
};

const round2 = (n) => Math.round(n * 100) / 100;

const EXAM_SELECT = `
  SELECT e.id, e.name, e.exam_type, e.exam_date,
         to_char(e.start_time, 'HH24:MI') AS start_time,
         e.duration_minutes, e.total_marks, e.pass_marks,
         e.term_id, e.class_id, e.subject_id,
         t.name AS term_name, t.start_date AS term_start, t.end_date AS term_end,
         c.name AS class_name, sub.name AS subject_name
  FROM examinations e
  JOIN terms t      ON t.id = e.term_id
  JOIN classes c    ON c.id = e.class_id
  JOIN subjects sub ON sub.id = e.subject_id`;

// ------------------------------------------------------------- scopes
// Which exams may this user see? SQL on the alias "e".
const examScope = (user, params) => {
  switch (user.role) {
    case 'super_admin':
    case 'school_admin':
    case 'principal':
      return 'TRUE';
    case 'teacher':
      params.push(user.id);
      return `EXISTS (
        SELECT 1 FROM teacher_assignments ta
        JOIN teachers t ON t.id = ta.teacher_id
        JOIN sections s ON s.id = ta.section_id
        WHERE t.user_id = $${params.length}
          AND s.class_id = e.class_id AND ta.subject_id = e.subject_id)`;
    case 'student':
      params.push(user.id);
      return `e.class_id IN (
        SELECT s.class_id FROM students st
        JOIN sections s ON s.id = st.section_id
        WHERE st.user_id = $${params.length})`;
    case 'parent':
      params.push(user.id);
      return `e.class_id IN (
        SELECT s.class_id FROM students st
        JOIN sections s ON s.id = st.section_id
        JOIN student_guardians sg ON sg.student_id = st.id
        JOIN guardians g ON g.id = sg.guardian_id
        WHERE g.user_id = $${params.length})`;
    default:
      return 'FALSE';
  }
};

// A teacher's students for one subject: the sections where they teach it
const teacherSectionScope = (user, subjectId, params) => {
  params.push(user.id);
  const u = params.length;
  params.push(subjectId);
  return `st.section_id IN (
    SELECT ta.section_id FROM teacher_assignments ta
    JOIN teachers t ON t.id = ta.teacher_id
    WHERE t.user_id = $${u} AND ta.subject_id = $${params.length})`;
};

// -------------------------------------------------------------- lookups
const listTerms = async () => {
  const { rows } = await db.query(
    `SELECT t.id, t.name, t.start_date, t.end_date, ay.name AS year_name, ay.is_current
     FROM terms t JOIN academic_years ay ON ay.id = t.academic_year_id
     ORDER BY ay.start_date DESC, t.start_date`
  );
  return rows;
};

const listGrades = async () => {
  const { rows } = await db.query(
    'SELECT id, letter, min_percentage, max_percentage, remark FROM grades ORDER BY min_percentage DESC'
  );
  return rows;
};

// ----------------------------------------------------------------- list
const listExams = async (query, user) => {
  const { page, limit, offset } = parsePagination(query, 10);
  const params = [];
  const where = ['ay.is_current = TRUE', examScope(user, params)];

  for (const [field, column] of [
    ['termId', 'e.term_id'],
    ['classId', 'e.class_id'],
    ['subjectId', 'e.subject_id'],
  ]) {
    const value = asText(query[field]);
    if (value) {
      params.push(asId(value, field));
      where.push(`${column} = $${params.length}`);
    }
  }

  const when = asText(query.when);
  if (when === 'upcoming') where.push('e.exam_date >= CURRENT_DATE');
  else if (when === 'past') where.push('e.exam_date < CURRENT_DATE');
  else if (when && when !== 'all') throw new AppError('Invalid "when" filter', 400);

  const whereSql = where.join(' AND ');

  const count = await db.query(
    `SELECT COUNT(*) AS total
     FROM examinations e
     JOIN terms t ON t.id = e.term_id
     JOIN academic_years ay ON ay.id = t.academic_year_id
     WHERE ${whereSql}`,
    params
  );
  const total = Number(count.rows[0].total);

  const { rows } = await db.query(
    `${EXAM_SELECT}
     JOIN academic_years ay ON ay.id = t.academic_year_id
     WHERE ${whereSql}
     ORDER BY e.exam_date DESC, e.id DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  // Progress numbers for each exam on this page
  const ids = rows.map((r) => r.id);
  const counts = ids.length
    ? await db.query(
        `SELECT e.id,
           (SELECT COUNT(*)::int FROM examination_marks m WHERE m.examination_id = e.id) AS marks_count,
           (SELECT COUNT(*)::int FROM students st
              JOIN sections s ON s.id = st.section_id
              JOIN academic_years y ON y.id = s.academic_year_id
             WHERE s.class_id = e.class_id AND y.is_current AND st.status = 'active') AS student_count
         FROM examinations e WHERE e.id = ANY($1::int[])`,
        [ids]
      )
    : { rows: [] };
  const byId = new Map(counts.rows.map((c) => [c.id, c]));

  return {
    exams: rows.map((r) => ({
      ...r,
      marks_count: byId.get(r.id)?.marks_count ?? 0,
      student_count: byId.get(r.id)?.student_count ?? 0,
    })),
    meta: buildMeta(total, page, limit),
  };
};

// -------------------------------------------------------------- get one
const getExam = async (id, user) => {
  const params = [id];
  const scope = examScope(user, params);
  const { rows } = await db.query(`${EXAM_SELECT} WHERE e.id = $1 AND ${scope}`, params);
  if (!rows[0]) throw new AppError('Exam not found', 404);
  return rows[0];
};

// ------------------------------------------------------- create / update
const assertDateInTerm = (examDate, term) => {
  if (examDate < term.start_date || examDate > term.end_date) {
    throw new AppError(
      `The exam date must be within ${term.name} (${term.start_date} to ${term.end_date})`,
      400
    );
  }
};

const createExam = async (data, user) => {
  const term = await db.query('SELECT id, name, start_date, end_date FROM terms WHERE id = $1', [data.termId]);
  if (!term.rows[0]) throw new AppError('Term does not exist', 400);

  const klass = await db.query('SELECT id FROM classes WHERE id = $1', [data.classId]);
  if (!klass.rows[0]) throw new AppError('Class does not exist', 400);

  const studies = await db.query(
    'SELECT 1 FROM class_subjects WHERE class_id = $1 AND subject_id = $2',
    [data.classId, data.subjectId]
  );
  if (!studies.rows[0]) throw new AppError('This class does not study that subject', 400);

  assertDateInTerm(data.examDate, term.rows[0]);

  try {
    const { rows } = await db.query(
      `INSERT INTO examinations
         (term_id, class_id, subject_id, name, exam_type, exam_date, start_time,
          duration_minutes, total_marks, pass_marks)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id`,
      [
        data.termId, data.classId, data.subjectId, data.name, data.examType,
        data.examDate, data.startTime, data.durationMinutes, data.totalMarks, data.passMarks,
      ]
    );
    return getExam(rows[0].id, user);
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('This exam already exists for that term, class, subject and type', 409);
    }
    throw err;
  }
};

const updateExam = async (id, data, user) => {
  const exam = await getExam(id, user);
  assertDateInTerm(data.examDate, { name: exam.term_name, start_date: exam.term_start, end_date: exam.term_end });

  const top = await db.query(
    'SELECT MAX(marks_obtained) AS highest FROM examination_marks WHERE examination_id = $1',
    [id]
  );
  const highest = top.rows[0].highest === null ? 0 : Number(top.rows[0].highest);
  if (data.totalMarks < highest) {
    throw new AppError(`A student already has ${highest} marks, so the total cannot be lower`, 409);
  }

  await db.query(
    `UPDATE examinations SET name = $1, exam_date = $2, start_time = $3,
       duration_minutes = $4, total_marks = $5, pass_marks = $6
     WHERE id = $7`,
    [data.name, data.examDate, data.startTime, data.durationMinutes, data.totalMarks, data.passMarks, id]
  );
  return getExam(id, user);
};

const deleteExam = async (id, user) => {
  await getExam(id, user);
  const marks = await db.query(
    'SELECT COUNT(*)::int AS n FROM examination_marks WHERE examination_id = $1',
    [id]
  );
  if (marks.rows[0].n > 0) {
    throw new AppError('Marks have been entered for this exam, so it cannot be deleted', 409);
  }
  await db.query('DELETE FROM examinations WHERE id = $1', [id]);
};

// ------------------------------------------------------------ mark entry
const loadExamForMarks = async (id, user) => {
  const { rows } = await db.query(
    `SELECT id, class_id, subject_id, total_marks, (exam_date > CURRENT_DATE) AS not_yet
     FROM examinations WHERE id = $1`,
    [id]
  );
  const exam = rows[0];
  if (!exam) throw new AppError('Exam not found', 404);

  if (user.role === 'teacher') {
    const teaches = await db.query(
      `SELECT 1 FROM teacher_assignments ta
       JOIN teachers t ON t.id = ta.teacher_id
       JOIN sections s ON s.id = ta.section_id
       WHERE t.user_id = $1 AND s.class_id = $2 AND ta.subject_id = $3 LIMIT 1`,
      [user.id, exam.class_id, exam.subject_id]
    );
    if (!teaches.rows[0]) throw new AppError('You do not teach this subject in this class', 403);
  }
  return exam;
};

const getMarksRoster = async (id, user) => {
  const exam = await loadExamForMarks(id, user);
  const params = [id, exam.class_id];
  const scope = user.role === 'teacher' ? teacherSectionScope(user, exam.subject_id, params) : 'TRUE';

  const { rows } = await db.query(
    `SELECT st.id, st.student_number, st.first_name, st.last_name, s.name AS section_name,
            m.marks_obtained, COALESCE(m.is_absent, FALSE) AS is_absent, m.remarks
     FROM students st
     JOIN sections s        ON s.id = st.section_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
     LEFT JOIN examination_marks m ON m.student_id = st.id AND m.examination_id = $1
     WHERE s.class_id = $2 AND ay.is_current = TRUE AND st.status = 'active' AND ${scope}
     ORDER BY s.name, st.last_name, st.first_name, st.id`,
    params
  );
  return rows;
};

const saveMarks = async (id, { marks }, user) => {
  const exam = await loadExamForMarks(id, user);
  if (exam.not_yet) throw new AppError('Marks can only be entered on or after the exam date', 400);

  const total = Number(exam.total_marks);
  if (marks.some((r) => r.marks !== null && r.marks > total)) {
    throw new AppError(`Marks cannot be higher than the total (${total})`, 400);
  }

  const ids = marks.map((r) => r.studentId);
  const params = [exam.class_id, ids];
  const scope = user.role === 'teacher' ? teacherSectionScope(user, exam.subject_id, params) : 'TRUE';

  const valid = await db.query(
    `SELECT COUNT(*)::int AS n
     FROM students st
     JOIN sections s        ON s.id = st.section_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
     WHERE s.class_id = $1 AND ay.is_current = TRUE AND st.status = 'active'
       AND st.id = ANY($2::bigint[]) AND ${scope}`,
    params
  );
  if (valid.rows[0].n !== ids.length) {
    throw new AppError('Some students are not in this exam\'s class, or are not your students', 400);
  }

  // A row with no marks and not absent means "clear it"
  const toDelete = marks.filter((r) => r.marks === null && !r.isAbsent);
  const toSave = marks.filter((r) => r.marks !== null || r.isAbsent);

  await db.withTransaction(async (client) => {
    if (toDelete.length > 0) {
      await client.query(
        'DELETE FROM examination_marks WHERE examination_id = $1 AND student_id = ANY($2::bigint[])',
        [id, toDelete.map((r) => r.studentId)]
      );
    }
    if (toSave.length > 0) {
      await client.query(
        `INSERT INTO examination_marks
           (examination_id, student_id, marks_obtained, is_absent, remarks, entered_by)
         SELECT $1, x.student_id, x.marks, x.is_absent, x.remarks, $2
         FROM UNNEST($3::bigint[], $4::numeric[], $5::boolean[], $6::text[])
              AS x(student_id, marks, is_absent, remarks)
         ON CONFLICT (examination_id, student_id) DO UPDATE SET
           marks_obtained = EXCLUDED.marks_obtained,
           is_absent = EXCLUDED.is_absent,
           remarks = EXCLUDED.remarks,
           entered_by = EXCLUDED.entered_by`,
        [
          id,
          user.id,
          toSave.map((r) => r.studentId),
          toSave.map((r) => r.marks),
          toSave.map((r) => r.isAbsent),
          toSave.map((r) => r.remarks),
        ]
      );
    }
  });

  return { saved: toSave.length, cleared: toDelete.length };
};

// --------------------------------------------------------------- results
const getResults = async (id, user) => {
  const exam = await getExam(id, user);

  const params = [id, exam.class_id, exam.total_marks, exam.pass_marks];
  let scope = 'TRUE';
  if (user.role === 'teacher') scope = teacherSectionScope(user, exam.subject_id, params);
  else if (user.role === 'student' || user.role === 'parent') scope = studentScope(user, params);

  // Ranking is computed over the whole class, then we keep only the rows this user may see
  const { rows } = await db.query(
    `WITH base AS (
       SELECT st.id AS student_id, st.student_number, st.first_name, st.last_name,
              s.name AS section_name,
              m.marks_obtained, COALESCE(m.is_absent, FALSE) AS is_absent, m.remarks,
              ROUND(m.marks_obtained * 100 / $3::numeric, 2) AS pct,
              RANK() OVER (ORDER BY m.marks_obtained DESC NULLS LAST) AS rnk
       FROM students st
       JOIN sections s        ON s.id = st.section_id
       JOIN academic_years ay ON ay.id = s.academic_year_id
       LEFT JOIN examination_marks m ON m.student_id = st.id AND m.examination_id = $1
       WHERE s.class_id = $2 AND ay.is_current = TRUE AND st.status = 'active'
     )
     SELECT b.student_id, b.student_number, b.first_name, b.last_name, b.section_name,
            b.marks_obtained, b.is_absent, b.remarks,
            b.pct AS percentage, g.letter AS grade,
            CASE WHEN b.marks_obtained IS NULL THEN NULL ELSE b.marks_obtained >= $4::numeric END AS passed,
            CASE WHEN b.marks_obtained IS NULL THEN NULL ELSE b.rnk::int END AS class_rank
     FROM base b
     LEFT JOIN grades g ON b.pct BETWEEN g.min_percentage AND g.max_percentage
     WHERE b.student_id IN (SELECT st.id FROM students st WHERE ${scope})
     ORDER BY b.rnk, b.last_name, b.first_name, b.student_id`,
    params
  );

  // Class statistics are for staff only
  let stats = null;
  if (!['student', 'parent'].includes(user.role)) {
    const entered = rows.filter((r) => r.marks_obtained !== null);
    const values = entered.map((r) => Number(r.marks_obtained));
    const passed = entered.filter((r) => r.passed).length;
    stats = {
      entered: entered.length,
      absent: rows.filter((r) => r.is_absent).length,
      average: values.length ? round2(values.reduce((a, b) => a + b, 0) / values.length) : null,
      highest: values.length ? Math.max(...values) : null,
      lowest: values.length ? Math.min(...values) : null,
      passed,
      passRate: entered.length ? round2((passed / entered.length) * 100) : null,
    };
  }

  return { exam, results: rows, stats };
};

// ---------------------------------------------------------- performance
// Used by the performance page now, and by report cards in Phase 12
const computePerformance = async (studentId, classId, termId) => {
  const { rows: exams } = await db.query(
    `SELECT e.id, e.name, e.exam_type, e.exam_date, e.total_marks, e.pass_marks,
            sub.name AS subject_name,
            m.marks_obtained, COALESCE(m.is_absent, FALSE) AS is_absent,
            ROUND(m.marks_obtained * 100 / e.total_marks, 2) AS percentage,
            g.letter AS grade
     FROM examinations e
     JOIN subjects sub ON sub.id = e.subject_id
     LEFT JOIN examination_marks m ON m.examination_id = e.id AND m.student_id = $1
     LEFT JOIN grades g ON ROUND(m.marks_obtained * 100 / e.total_marks, 2)
                           BETWEEN g.min_percentage AND g.max_percentage
     WHERE e.term_id = $2 AND e.class_id = $3
     ORDER BY e.exam_date, sub.name`,
    [studentId, termId, classId]
  );

  // Only exams with entered marks count. Absent exams are listed but not counted.
  const counted = exams.filter((e) => e.marks_obtained !== null);
  const obtained = round2(counted.reduce((sum, e) => sum + Number(e.marks_obtained), 0));
  const possible = round2(counted.reduce((sum, e) => sum + Number(e.total_marks), 0));
  const average = possible > 0 ? round2((obtained / possible) * 100) : null;

  let grade = null;
  if (average !== null) {
    const g = await db.query(
      'SELECT letter FROM grades WHERE $1::numeric BETWEEN min_percentage AND max_percentage',
      [average]
    );
    grade = g.rows[0]?.letter ?? null;
  }

  return {
    exams,
    summary: {
      counted: counted.length,
      obtained,
      possible,
      average,
      grade,
      passedCount: counted.filter((e) => Number(e.marks_obtained) >= Number(e.pass_marks)).length,
    },
  };
};

const getPerformance = async (query, user) => {
  const termId = asId(asText(query.termId), 'termId');
  const studentId = asText(query.studentId);

  const params = [];
  const where = [studentScope(user, params)];
  if (studentId) {
    params.push(asId(studentId, 'studentId'));
    where.push(`st.id = $${params.length}`);
  } else if (user.role !== 'student' && user.role !== 'parent') {
    throw new AppError('studentId is required', 400);
  }

  const { rows } = await db.query(
    `SELECT st.id, st.student_number, st.first_name, st.last_name,
            s.class_id, c.name AS class_name, s.name AS section_name
     FROM students st
     JOIN sections s ON s.id = st.section_id
     JOIN classes c  ON c.id = s.class_id
     WHERE ${where.join(' AND ')}
     ORDER BY st.id LIMIT 1`,
    params
  );
  // Missing, unassigned and out-of-scope all give 404
  if (!rows[0]) throw new AppError('Student not found', 404);

  const term = await db.query('SELECT id, name FROM terms WHERE id = $1', [termId]);
  if (!term.rows[0]) throw new AppError('Term not found', 404);

  const { exams, summary } = await computePerformance(rows[0].id, rows[0].class_id, termId);

  return {
    student: {
      id: rows[0].id,
      student_number: rows[0].student_number,
      first_name: rows[0].first_name,
      last_name: rows[0].last_name,
      class_name: rows[0].class_name,
      section_name: rows[0].section_name,
    },
    term: term.rows[0],
    exams,
    summary,
  };
};

module.exports = {
  listTerms,
  listGrades,
  listExams,
  getExam,
  createExam,
  updateExam,
  deleteExam,
  getMarksRoster,
  saveMarks,
  getResults,
  getPerformance,
  computePerformance,
};