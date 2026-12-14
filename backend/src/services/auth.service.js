const bcrypt = require('bcryptjs');
const db = require('../config/db');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/jwt');

const SALT_ROUNDS = 12;

// Used when the email doesn't exist, so the response time is the same
// as for a wrong password (this prevents attackers from discovering which emails exist)
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', SALT_ROUNDS);

const login = async (email, password) => {
  const { rows } = await db.query(
    `SELECT u.id, u.email, u.password_hash, u.is_active, r.name AS role
     FROM users u
     JOIN roles r ON r.id = u.role_id
     WHERE LOWER(u.email) = LOWER($1)`,
    [email]
  );
  const user = rows[0];

  const passwordOk = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);

  // Same message for "no such email" and "wrong password"
  if (!user || !passwordOk) {
    throw new AppError('Invalid email or password', 401);
  }
  if (!user.is_active) {
    throw new AppError('This account has been deactivated', 403);
  }

  await db.query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

  const token = signToken({ sub: String(user.id), role: user.role });

  return { token, user: { id: user.id, email: user.email, role: user.role } };
};

const createUser = async ({ email, password, roleId }, actor) => {
  const roleResult = await db.query('SELECT id, name FROM roles WHERE id = $1', [roleId]);
  const role = roleResult.rows[0];

  if (!role) {
    throw new AppError('Role does not exist', 400);
  }
  // Prevent privilege escalation
  if (role.name === 'super_admin' && actor.role !== 'super_admin') {
    throw new AppError('Only a super administrator can create another super administrator', 403);
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  // A duplicate email triggers PostgreSQL error 23505, which errorHandler turns into a 409
  const { rows } = await db.query(
    `INSERT INTO users (email, password_hash, role_id)
     VALUES ($1, $2, $3)
     RETURNING id, email, is_active, created_at`,
    [email, passwordHash, roleId]
  );

  return { ...rows[0], role: role.name };
};

module.exports = { login, createUser };