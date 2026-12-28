const db = require('../config/db');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { asText } = require('../utils/sql');

const STATUSES = ['present', 'absent', 'late', 'excused'];
const STAFF_VIEW_ROLES = ['super_admin', 'school_admin', 'principal'];

// ------------------------------------------------------------ helpers
const asId = (value, name) => {
  if (!/^\d{1,15}$/.test(value) || Number(value) < 1) {
    throw new AppError(`${name} must be a positive number`, 400);
  }
  return value;
};

const parseDate = (value, name) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(Date.parse(value))) {
    throw new AppError(`${name} must be a date in the format YYYY-MM-DD`, 400);
  }
  return value;
};

const optionalDate = (value, name) => (value ? parseDate(value, name) : null);

// Which students may this user see? Returns SQL for a condition on the alias "st".
const studentScope = (user, params) => {
  switch (user.role) {
    case 'super_admin':
    case 'school_admin':
    case 'principal':
      return 'TRUE';
    case 'teacher':
      params.push(user.id);
      return `st.section_id IN (
        SELECT ta.section_id FROM teacher_assignments ta
        JOIN teachers t ON t.id = ta.teacher_id
        WHERE t.user_id = $${params.length})`;
    case 'student':
      params.push(user.id);
      return `st.user_id = $${params.length}`;
    case 'parent':
      params.push(user.id);
      return `st.id IN (
        SELECT sg.student_id FROM student_guardians sg
        JOIN guardians g ON g.id = sg.guardian_id
        WHERE g.user_id = $${params.length})`;
    default:
      return 'FALSE';
  }
};

const teachesSection = async (user, sectionId) => {
  const { rows } = await db.query(
    `SELECT 1 FROM teacher_assignments ta
     JOIN teachers t ON t.id = ta.teacher_id
     WHERE ta.section_id = $1 AND t.user_id = $2 LIMIT 1`,
    [sectionId, user.id]
  );
  return rows.length > 0;
};

const assertSectionExists = async (sectionId) => {
  const { rows } = await db.query('SELECT id FROM sections WHERE id = $1', [sectionId]);
  if (!rows[0]) throw new AppError('Section not found', 404);
};

// May this user RECORD attendance for the section?
const assertCanRecord = async (user, sectionId) => {
  await assertSectionExists(sectionId);
  if (user.role === 'teacher' && !(await teachesSection(user, sectionId))) {
    throw new AppError('You are not assigned to this section', 403);
  }
};

// May this user VIEW the section's attendance summary?
const assertCanViewSection = async (user, sectionId) => {
  await assertSectionExists(sectionId);
  if (STAFF_VIEW_ROLES.includes(user.role)) return;
  if (user.role === 'teacher' && (await teachesSection(user, sectionId))) return;
  throw new AppError('You do not have access to this section', 403);
};

const withPercentage = (row) => {
  const counted = row.total - row.excused; // excused days don't count against the student
  const attended = row.present + row.late;
  return {
    ...row,
    percentage: counted > 0 ? Math.round((attended / counted) * 1000) / 10 : null,
  };
};

// ------------------------------------------------- sections to record for
const listRecordableSections = async (user) => {
  const params = [];
  let teacherFilter = '';
  if (user.role === 'teacher') {
    params.push(user.id);
    teacherFilter = `AND s.id IN (
      SELECT ta.section_id FROM teacher_assignments ta
      JOIN teachers t ON t.id = ta.teacher_id WHERE t.user_id = $1)`;
  }

  const { rows } = await db.query(
    `SELECT s.id, s.name AS section_name, c.name AS class_name,
            (SELECT COUNT(*)::int FROM students st
              WHERE st.section_id = s.id AND st.status = 'active') AS student_count
     FROM sections s
     JOIN classes c ON c.id = s.class_id
     JOIN academic_years ay ON ay.id = s.academic_year_id
     WHERE ay.is_current = TRUE ${teacherFilter}
     ORDER BY c.level, s.name`,
    params
  );
  return rows;
};

// --------------------------------------------------------------- roster
const getRoster = async (query, user) => {
  const sectionId = asId(asText(query.sectionId), 'sectionId');
  const date = parseDate(asText(query.date), 'date');
  await assertCanRecord(user, sectionId);

  const { rows } = await db.query(
    `SELECT st.id, st.student_number, st.first_name, st.last_name, a.status, a.remarks
     FROM students st
     LEFT JOIN attendance a ON a.student_id = st.id AND a.attendance_date = $2::date
     WHERE st.section_id = $1 AND st.status = 'active'
     ORDER BY st.last_name, st.first_name, st.id`,
    [sectionId, date]
  );
  return rows;
};

const saveRoster = async ({ sectionId, date, records }, user) => {
  await assertCanRecord(user, sectionId);

  // The database's clock decides what "today" means
  const check = await db.query(
    'SELECT ($1::date > CURRENT_DATE) AS future, ($1::date < CURRENT_DATE - 7) AS old',
    [date]
  );
  if (check.rows[0].future) throw new AppError('You cannot record attendance for a future date', 400);
  if (check.rows[0].old && user.role === 'teacher') {
    throw new AppError(
      'Teachers can only record attendance for the last 7 days. Ask an administrator to correct older records.',
      403
    );
  }

  const ids = records.map((r) => r.studentId);
  const valid = await db.query(
    `SELECT COUNT(*)::int AS n FROM students
     WHERE section_id = $1 AND status = 'active' AND id = ANY($2::bigint[])`,
    [sectionId, ids]
  );
  if (valid.rows[0].n !== ids.length) {
    throw new AppError('Some students do not belong to this section or are not active', 400);
  }

  // One statement saves everyone. ON CONFLICT turns a second save into an update.
  await db.query(
    `INSERT INTO attendance (student_id, section_id, attendance_date, status, remarks, recorded_by)
     SELECT x.student_id, $1, $2::date, x.status, x.remarks, $3
     FROM UNNEST($4::bigint[], $5::text[], $6::text[]) AS x(student_id, status, remarks)
     ON CONFLICT (student_id, attendance_date) DO UPDATE SET
       status = EXCLUDED.status,
       remarks = EXCLUDED.remarks,
       section_id = EXCLUDED.section_id,
       recorded_by = EXCLUDED.recorded_by`,
    [sectionId, date, user.id, ids, records.map((r) => r.status), records.map((r) => r.remarks)]
  );

  return { saved: records.length };
};

// -------------------------------------------------------------- records
const listRecords = async (query, user) => {
  const { page, limit, offset } = parsePagination(query, 15);
  const params = [];
  const where = [studentScope(user, params)];

  const studentId = asText(query.studentId);
  if (studentId) {
    params.push(asId(studentId, 'studentId'));
    where.push(`st.id = $${params.length}`);
  }

  const sectionId = asText(query.sectionId);
  if (sectionId) {
    params.push(asId(sectionId, 'sectionId'));
    where.push(`st.section_id = $${params.length}`);
  }

  const from = optionalDate(asText(query.from), 'from');
  if (from) {
    params.push(from);
    where.push(`a.attendance_date >= $${params.length}::date`);
  }

  const to = optionalDate(asText(query.to), 'to');
  if (to) {
    params.push(to);
    where.push(`a.attendance_date <= $${params.length}::date`);
  }

  const status = asText(query.status);
  if (status) {
    if (!STATUSES.includes(status)) throw new AppError('Invalid status filter', 400);
    params.push(status);
    where.push(`a.status = $${params.length}`);
  }

  const whereSql = where.join(' AND ');

  const count = await db.query(
    `SELECT COUNT(*) AS total
     FROM attendance a JOIN students st ON st.id = a.student_id
     WHERE ${whereSql}`,
    params
  );
  const total = Number(count.rows[0].total);

  const { rows } = await db.query(
    `SELECT a.id, a.attendance_date, a.status, a.remarks,
            st.id AS student_id, st.student_number, st.first_name, st.last_name,
            c.name AS class_name, s.name AS section_name
     FROM attendance a
     JOIN students st ON st.id = a.student_id
     JOIN sections s  ON s.id = a.section_id
     JOIN classes c   ON c.id = s.class_id
     WHERE ${whereSql}
     ORDER BY a.attendance_date DESC, st.last_name, st.first_name, a.id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return { records: rows, meta: buildMeta(total, page, limit) };
};

// -------------------------------------------------------------- summary
const summaryRows = async (whereSql, params, from, to) => {
  params.push(from);
  const f = params.length;
  params.push(to);
  const t = params.length;

  const { rows } = await db.query(
    `SELECT st.id, st.student_number, st.first_name, st.last_name,
            c.name AS class_name, s.name AS section_name,
            COUNT(a.id) FILTER (WHERE a.status = 'present')::int AS present,
            COUNT(a.id) FILTER (WHERE a.status = 'absent')::int  AS absent,
            COUNT(a.id) FILTER (WHERE a.status = 'late')::int    AS late,
            COUNT(a.id) FILTER (WHERE a.status = 'excused')::int AS excused,
            COUNT(a.id)::int AS total
     FROM students st
     LEFT JOIN sections s ON s.id = st.section_id
     LEFT JOIN classes c  ON c.id = s.class_id
     LEFT JOIN attendance a ON a.student_id = st.id
          AND ($${f}::date IS NULL OR a.attendance_date >= $${f}::date)
          AND ($${t}::date IS NULL OR a.attendance_date <= $${t}::date)
     WHERE ${whereSql}
     GROUP BY st.id, c.name, s.name
     ORDER BY st.last_name, st.first_name, st.id`,
    params
  );
  return rows.map(withPercentage);
};

const getSectionSummary = async (query, user) => {
  const sectionId = asId(asText(query.sectionId), 'sectionId');
  const from = optionalDate(asText(query.from), 'from');
  const to = optionalDate(asText(query.to), 'to');
  await assertCanViewSection(user, sectionId);

  return summaryRows("st.section_id = $1 AND st.status = 'active'", [sectionId], from, to);
};

// A student sees themselves, a parent sees their children
const getMySummary = async (query, user) => {
  if (user.role !== 'student' && user.role !== 'parent') {
    throw new AppError('Only students and parents have a personal summary', 403);
  }
  const from = optionalDate(asText(query.from), 'from');
  const to = optionalDate(asText(query.to), 'to');

  const params = [];
  const scope = studentScope(user, params);
  return summaryRows(scope, params, from, to);
};

module.exports = {
  listRecordableSections,
  getRoster,
  saveRoster,
  listRecords,
  getSectionSummary,
  getMySummary,
};