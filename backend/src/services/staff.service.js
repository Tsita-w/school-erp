const db = require('../config/db');
const AppError = require('../utils/AppError');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { asText, escapeLike } = require('../utils/sql');

const STATUSES = ['active', 'inactive', 'on_leave', 'resigned'];

const COLUMNS = `id, employee_number, first_name, last_name, gender, job_title, department,
                 responsibilities, phone, address, hire_date, status`;

const listStaff = async (query) => {
  const { page, limit, offset } = parsePagination(query);
  const where = [];
  const params = [];

  const search = asText(query.search);
  if (search) {
    params.push(`%${escapeLike(search)}%`);
    const p = `$${params.length}`;
    where.push(
      `(first_name ILIKE ${p} OR last_name ILIKE ${p} OR employee_number ILIKE ${p}
        OR job_title ILIKE ${p} OR (first_name || ' ' || last_name) ILIKE ${p})`
    );
  }

  const status = asText(query.status);
  if (status && status !== 'all') {
    if (!STATUSES.includes(status)) throw new AppError('Invalid status filter', 400);
    params.push(status);
    where.push(`status = $${params.length}`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';

  const count = await db.query(`SELECT COUNT(*) AS total FROM staff ${whereSql}`, params);
  const total = Number(count.rows[0].total);

  const { rows } = await db.query(
    `SELECT ${COLUMNS} FROM staff ${whereSql}
     ORDER BY last_name, first_name, id
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, offset]
  );

  return { staff: rows, meta: buildMeta(total, page, limit) };
};

const getStaffMember = async (id) => {
  const { rows } = await db.query(`SELECT ${COLUMNS} FROM staff WHERE id = $1`, [id]);
  if (!rows[0]) throw new AppError('Staff member not found', 404);
  return rows[0];
};

const createStaff = async (data) => {
  const { rows } = await db.query(
    `INSERT INTO staff
       (employee_number, first_name, last_name, gender, job_title, department,
        responsibilities, phone, address, hire_date)
     VALUES ('STF-' || LPAD(nextval('staff_number_seq')::text, 4, '0'),
             $1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9::date, CURRENT_DATE))
     RETURNING id`,
    [
      data.firstName,
      data.lastName,
      data.gender,
      data.jobTitle,
      data.department,
      data.responsibilities,
      data.phone,
      data.address,
      data.hireDate,
    ]
  );
  return getStaffMember(rows[0].id);
};

const updateStaff = async (id, data) => {
  const result = await db.query(
    `UPDATE staff SET
       first_name = $1, last_name = $2, gender = $3, job_title = $4, department = $5,
       responsibilities = $6, phone = $7, address = $8, status = $9,
       hire_date = COALESCE($10::date, hire_date)
     WHERE id = $11`,
    [
      data.firstName,
      data.lastName,
      data.gender,
      data.jobTitle,
      data.department,
      data.responsibilities,
      data.phone,
      data.address,
      data.status,
      data.hireDate,
      id,
    ]
  );
  if (result.rowCount === 0) throw new AppError('Staff member not found', 404);
  return getStaffMember(id);
};

const deactivateStaff = async (id) => {
  const result = await db.query("UPDATE staff SET status = 'inactive' WHERE id = $1", [id]);
  if (result.rowCount === 0) throw new AppError('Staff member not found', 404);
};

module.exports = { listStaff, getStaffMember, createStaff, updateStaff, deactivateStaff };