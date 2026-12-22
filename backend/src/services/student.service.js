const db = require('../config/db');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/pagination');

const STATUSES = ['active', 'inactive', 'graduated', 'transferred'];

// Whitelist: the ONLY column sets a client may sort by
const SORT_COLUMNS = {
  name: ['st.last_name', 'st.first_name'],
  studentNumber: ['st.student_number'],
  enrollmentDate: ['st.enrollment_date'],
  createdAt: ['st.created_at'],
};

const asText = (value) => (typeof value === 'string' ? value.trim() : '');
// % and _ are wildcards in LIKE, so a user typing "50%" shouldn't match everything
const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

const asPositiveInt = (value, name) => {
  if (!/^\d{1,9}$/.test(value) || Number(value) < 1) {
    throw new AppError(`${name} must be a positive number`, 400);
  }
  return Number(value);
};

// Row-level scoping: a teacher only sees students in sections they teach
const scopeCondition = (user, params) => {
  if (user.role !== 'teacher') return null;
  params.push(user.id);
  return `st.section_id IN (
    SELECT ta.section_id
    FROM teacher_assignments ta
    JOIN teachers t ON t.id = ta.teacher_id
    WHERE t.user_id = $${params.length})`;
};

// ---------------------------------------------------------------- list
const listStudents = async (query, user) => {
  const { page, limit, offset } = parsePagination(query);
  const where = [];
  const params = [];

  const search = asText(query.search);
  if (search) {
    params.push(`%${escapeLike(search)}%`);
    const p = `$${params.length}`;
    where.push(
      `(st.first_name ILIKE ${p} OR st.last_name ILIKE ${p} OR st.student_number ILIKE ${p}
        OR (st.first_name || ' ' || st.last_name) ILIKE ${p})`
    );
  }

  const status = asText(query.status);
  if (status && status !== 'all') {
    if (!STATUSES.includes(status)) throw new AppError('Invalid status filter', 400);
    params.push(status);
    where.push(`st.status = $${params.length}`);
  }

  const sectionId = asText(query.sectionId);
  if (sectionId) {
    params.push(asPositiveInt(sectionId, 'sectionId'));
    where.push(`st.section_id = $${params.length}`);
  }

  const scope = scopeCondition(user, params);
  if (scope) where.push(scope);

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const countResult = await db.query(`SELECT COUNT(*) AS total FROM students st ${whereSql}`, params);
  const total = Number(countResult.rows[0].total); // COUNT returns text in pg

  const sortKey = asText(query.sortBy);
  const columns = Object.hasOwn(SORT_COLUMNS, sortKey) ? SORT_COLUMNS[sortKey] : SORT_COLUMNS.name;
  const direction = asText(query.order).toLowerCase() === 'desc' ? 'DESC' : 'ASC';
  const orderSql = columns.map((column) => `${column} ${direction}`).join(', ');

  const { rows } = await db.query(
    `SELECT st.id, st.student_number, st.first_name, st.last_name, st.gender,
            st.date_of_birth, st.status, st.section_id,
            c.name AS class_name, s.name AS section_name
     FROM students st
     LEFT JOIN sections s ON s.id = st.section_id
     LEFT JOIN classes c  ON c.id = s.class_id
     ${whereSql}
     ORDER BY ${orderSql}, st.id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return { students: rows, meta: buildMeta(total, page, limit) };
};

// ------------------------------------------------------------ get one
const getStudent = async (id, user) => {
  const params = [id];
  const scope = scopeCondition(user, params);

  const { rows } = await db.query(
    `SELECT st.id, st.student_number, st.first_name, st.last_name, st.gender,
            st.date_of_birth, st.address, st.phone, st.status, st.enrollment_date,
            st.created_at, st.updated_at, st.section_id, s.class_id,
            c.name AS class_name, s.name AS section_name
     FROM students st
     LEFT JOIN sections s ON s.id = st.section_id
     LEFT JOIN classes c  ON c.id = s.class_id
     WHERE st.id = $1 ${scope ? `AND ${scope}` : ''}`,
    params
  );

  // Missing AND out-of-scope both give 404, so we never reveal that a student exists
  if (!rows[0]) throw new AppError('Student not found', 404);

  const guardians = await db.query(
    `SELECT g.id, g.first_name, g.last_name, g.phone, g.email, sg.relationship, sg.is_primary
     FROM student_guardians sg
     JOIN guardians g ON g.id = sg.guardian_id
     WHERE sg.student_id = $1
     ORDER BY sg.is_primary DESC, g.first_name`,
    [id]
  );

  return { ...rows[0], guardians: guardians.rows };
};

// ------------------------------------------------------------ helpers
// Business rule the database can't express: a section can't exceed its capacity.
// FOR UPDATE locks the section row so two simultaneous requests can't both take the last seat.
const assertSectionHasRoom = async (client, sectionId, excludeStudentId = null) => {
  const { rows } = await client.query(
    `SELECT capacity,
            (SELECT COUNT(*) FROM students
              WHERE section_id = $1 AND status = 'active'
                AND ($2::bigint IS NULL OR id <> $2::bigint)) AS enrolled
     FROM sections WHERE id = $1
     FOR UPDATE`,
    [sectionId, excludeStudentId]
  );

  if (!rows[0]) throw new AppError('Section does not exist', 400);
  if (Number(rows[0].enrolled) >= rows[0].capacity) {
    throw new AppError('This section is full', 409);
  }
};

// Reuse the guardian if the phone number is already registered (brothers and sisters)
const linkGuardian = async (client, studentId, guardian) => {
  const existing = await client.query(
    'SELECT id FROM guardians WHERE phone = $1 ORDER BY id LIMIT 1',
    [guardian.phone]
  );

  let guardianId;
  if (existing.rows[0]) {
    guardianId = existing.rows[0].id;
  } else {
    const created = await client.query(
      `INSERT INTO guardians (first_name, last_name, phone, email)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      [guardian.firstName, guardian.lastName, guardian.phone, guardian.email]
    );
    guardianId = created.rows[0].id;
  }

  await client.query(
    `INSERT INTO student_guardians (student_id, guardian_id, relationship, is_primary)
     VALUES ($1, $2, $3, TRUE)`,
    [studentId, guardianId, guardian.relationship]
  );
};

// ------------------------------------------------------------- create
const createStudent = async (data, actor) => {
  const studentId = await db.withTransaction(async (client) => {
    if (data.sectionId) await assertSectionHasRoom(client, data.sectionId);

    // A rolled-back registration may leave a gap in the numbers. That is normal and harmless.
    const numberResult = await client.query(
      `SELECT 'STU-' || LPAD(nextval('student_number_seq')::text, 4, '0') AS student_number`
    );

    const { rows } = await client.query(
      `INSERT INTO students
         (student_number, first_name, last_name, date_of_birth, gender,
          address, phone, section_id, enrollment_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::date, CURRENT_DATE))
       RETURNING id`,
      [
        numberResult.rows[0].student_number,
        data.firstName,
        data.lastName,
        data.dateOfBirth,
        data.gender,
        data.address,
        data.phone,
        data.sectionId,
        data.enrollmentDate,
      ]
    );

    if (data.guardian) await linkGuardian(client, rows[0].id, data.guardian);
    return rows[0].id;
  });

  return getStudent(studentId, actor);
};

// ------------------------------------------------------------- update
const updateStudent = async (id, data, actor) => {
  await db.withTransaction(async (client) => {
    const current = await client.query(
      'SELECT id, section_id FROM students WHERE id = $1 FOR UPDATE',
      [id]
    );
    if (!current.rows[0]) throw new AppError('Student not found', 404);

    const movingToNewSection = data.sectionId && data.sectionId !== current.rows[0].section_id;
    if (movingToNewSection && data.status === 'active') {
      await assertSectionHasRoom(client, data.sectionId, id);
    }

    await client.query(
      `UPDATE students SET
         first_name = $1, last_name = $2, date_of_birth = $3, gender = $4,
         address = $5, phone = $6, section_id = $7, status = $8,
         enrollment_date = COALESCE($9::date, enrollment_date)
       WHERE id = $10`,
      [
        data.firstName,
        data.lastName,
        data.dateOfBirth,
        data.gender,
        data.address,
        data.phone,
        data.sectionId,
        data.status,
        data.enrollmentDate,
        id,
      ]
    );
  });

  return getStudent(id, actor);
};

// --------------------------------------------------------- deactivate
const deactivateStudent = async (id) => {
  const result = await db.query(
    "UPDATE students SET status = 'inactive' WHERE id = $1 RETURNING id",
    [id]
  );
  if (result.rowCount === 0) throw new AppError('Student not found', 404);
};

module.exports = { listStudents, getStudent, createStudent, updateStudent, deactivateStudent };