const bcrypt = require('bcryptjs');
const db = require('../config/db');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { asText, escapeLike } = require('../utils/sql');

const STATUSES = ['active', 'inactive', 'on_leave', 'resigned'];

// A teacher who is on leave may still log in; inactive or resigned may not
const accountShouldBeActive = (status) => status === 'active' || status === 'on_leave';

// ---------------------------------------------------------------- list
const listTeachers = async (query) => {
  const { page, limit, offset } = parsePagination(query);
  const where = [];
  const params = [];

  const search = asText(query.search);
  if (search) {
    params.push(`%${escapeLike(search)}%`);
    const p = `$${params.length}`;
    where.push(
      `(t.first_name ILIKE ${p} OR t.last_name ILIKE ${p} OR t.employee_number ILIKE ${p}
        OR (t.first_name || ' ' || t.last_name) ILIKE ${p})`
    );
  }

  const status = asText(query.status);
  if (status && status !== 'all') {
    if (!STATUSES.includes(status)) throw new AppError('Invalid status filter', 400);
    params.push(status);
    where.push(`t.status = $${params.length}`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const count = await db.query(`SELECT COUNT(*) AS total FROM teachers t ${whereSql}`, params);
  const total = Number(count.rows[0].total);

  const { rows } = await db.query(
    `SELECT t.id, t.employee_number, t.first_name, t.last_name, t.gender, t.phone,
            t.qualification, t.status, u.email AS account_email,
            (SELECT COUNT(*)::int FROM teacher_assignments ta WHERE ta.teacher_id = t.id) AS assignment_count
     FROM teachers t
     LEFT JOIN users u ON u.id = t.user_id
     ${whereSql}
     ORDER BY t.last_name, t.first_name, t.id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return { teachers: rows, meta: buildMeta(total, page, limit) };
};

// ------------------------------------------------------------ get one
const listAssignments = async (teacherId) => {
  const { rows } = await db.query(
    `SELECT ta.id, ta.section_id, ta.subject_id, ta.is_class_teacher,
            c.name AS class_name, s.name AS section_name,
            sub.name AS subject_name, sub.code AS subject_code
     FROM teacher_assignments ta
     JOIN sections s   ON s.id = ta.section_id
     JOIN classes c    ON c.id = s.class_id
     JOIN subjects sub ON sub.id = ta.subject_id
     WHERE ta.teacher_id = $1
     ORDER BY c.level, s.name, sub.name`,
    [teacherId]
  );
  return rows;
};

const getTeacher = async (id) => {
  const { rows } = await db.query(
    `SELECT t.id, t.employee_number, t.first_name, t.last_name, t.gender, t.date_of_birth,
            t.phone, t.address, t.qualification, t.hire_date, t.status,
            t.created_at, t.updated_at, u.email AS account_email
     FROM teachers t
     LEFT JOIN users u ON u.id = t.user_id
     WHERE t.id = $1`,
    [id]
  );
  if (!rows[0]) throw new AppError('Teacher not found', 404);

  return { ...rows[0], assignments: await listAssignments(id) };
};

// ------------------------------------------------------------- create
const createTeacher = async (data) => {
  // Hash BEFORE opening the transaction: hashing is slow, and we don't want to hold a connection
  const passwordHash = data.account ? await bcrypt.hash(data.account.password, 12) : null;

  const teacherId = await db.withTransaction(async (client) => {
    let userId = null;

    if (data.account) {
      const role = await client.query("SELECT id FROM roles WHERE name = 'teacher'");
      // A duplicate email raises error 23505, which errorHandler turns into 409
      const user = await client.query(
        'INSERT INTO users (email, password_hash, role_id) VALUES ($1, $2, $3) RETURNING id',
        [data.account.email, passwordHash, role.rows[0].id]
      );
      userId = user.rows[0].id;
    }

    const number = await client.query(
      `SELECT 'TCH-' || LPAD(nextval('teacher_number_seq')::text, 4, '0') AS employee_number`
    );

    const { rows } = await client.query(
      `INSERT INTO teachers
         (user_id, employee_number, first_name, last_name, gender, date_of_birth,
          phone, address, qualification, hire_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10::date, CURRENT_DATE))
       RETURNING id`,
      [
        userId,
        number.rows[0].employee_number,
        data.firstName,
        data.lastName,
        data.gender,
        data.dateOfBirth,
        data.phone,
        data.address,
        data.qualification,
        data.hireDate,
      ]
    );
    return rows[0].id;
  });

  return getTeacher(teacherId);
};

// ------------------------------------------------------------- update
const updateTeacher = async (id, data) => {
  await db.withTransaction(async (client) => {
    const { rows } = await client.query(
      `UPDATE teachers SET
         first_name = $1, last_name = $2, gender = $3, date_of_birth = $4,
         phone = $5, address = $6, qualification = $7, status = $8,
         hire_date = COALESCE($9::date, hire_date)
       WHERE id = $10
       RETURNING user_id`,
      [
        data.firstName,
        data.lastName,
        data.gender,
        data.dateOfBirth,
        data.phone,
        data.address,
        data.qualification,
        data.status,
        data.hireDate,
        id,
      ]
    );
    if (!rows[0]) throw new AppError('Teacher not found', 404);

    // Keep the login in step with the employment status
    if (rows[0].user_id) {
      await client.query('UPDATE users SET is_active = $1 WHERE id = $2', [
        accountShouldBeActive(data.status),
        rows[0].user_id,
      ]);
    }
  });

  return getTeacher(id);
};

// --------------------------------------------------------- deactivate
const deactivateTeacher = async (id) => {
  await db.withTransaction(async (client) => {
    const { rows } = await client.query(
      "UPDATE teachers SET status = 'inactive' WHERE id = $1 RETURNING user_id",
      [id]
    );
    if (!rows[0]) throw new AppError('Teacher not found', 404);

    if (rows[0].user_id) {
      await client.query('UPDATE users SET is_active = FALSE WHERE id = $1', [rows[0].user_id]);
    }
  });
};

// -------------------------------------------------------- assignments
const addAssignment = async (teacherId, { sectionId, subjectId, isClassTeacher }) => {
  const teacher = await db.query('SELECT id FROM teachers WHERE id = $1', [teacherId]);
  if (!teacher.rows[0]) throw new AppError('Teacher not found', 404);

  const section = await db.query('SELECT id FROM sections WHERE id = $1', [sectionId]);
  if (!section.rows[0]) throw new AppError('Section does not exist', 400);

  // Business rule: the class must actually study this subject
  const allowed = await db.query(
    `SELECT 1 FROM sections s
     JOIN class_subjects cs ON cs.class_id = s.class_id
     WHERE s.id = $1 AND cs.subject_id = $2`,
    [sectionId, subjectId]
  );
  if (!allowed.rows[0]) throw new AppError('This subject is not taught in that class', 400);

  try {
    await db.withTransaction(async (client) => {
      // Only one homeroom teacher per section
      if (isClassTeacher) {
        await client.query('UPDATE teacher_assignments SET is_class_teacher = FALSE WHERE section_id = $1', [
          sectionId,
        ]);
      }
      await client.query(
        `INSERT INTO teacher_assignments (teacher_id, section_id, subject_id, is_class_teacher)
         VALUES ($1, $2, $3, $4)`,
        [teacherId, sectionId, subjectId, isClassTeacher]
      );
    });
  } catch (err) {
    if (err.code === '23505') {
      throw new AppError('This section already has a teacher for that subject', 409);
    }
    throw err;
  }

  return listAssignments(teacherId);
};

const removeAssignment = async (teacherId, assignmentId) => {
  const result = await db.query(
    'DELETE FROM teacher_assignments WHERE id = $1 AND teacher_id = $2',
    [assignmentId, teacherId]
  );
  if (result.rowCount === 0) throw new AppError('Assignment not found', 404);
};

module.exports = {
  listTeachers,
  getTeacher,
  createTeacher,
  updateTeacher,
  deactivateTeacher,
  addAssignment,
  removeAssignment,
};