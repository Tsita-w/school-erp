const db = require('../config/db');
const AppError = require('../utils/AppError');
const { verifyToken } = require('../utils/jwt');

const USER_WITH_PERMISSIONS_SQL = `
  SELECT u.id, u.email, u.is_active, r.name AS role,
         COALESCE(array_agg(p.code::text) FILTER (WHERE p.code IS NOT NULL), ARRAY[]::text[]) AS permissions
  FROM users u
  JOIN roles r ON r.id = u.role_id
  LEFT JOIN role_permissions rp ON rp.role_id = r.id
  LEFT JOIN permissions p ON p.id = rp.permission_id
  WHERE u.id = $1
  GROUP BY u.id, r.name`;

// Step 1: who are you?
const authenticate = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw new AppError('Authentication required', 401);
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    throw new AppError('Invalid or expired token', 401);
  }

  const { rows } = await db.query(USER_WITH_PERMISSIONS_SQL, [payload.sub]);
  const user = rows[0];

  if (!user || !user.is_active) {
    throw new AppError('Account not found or deactivated', 401);
  }

  req.user = user; // available in every later middleware and controller
  next();
};

// Step 2: are you allowed? The user needs AT LEAST ONE of the listed permissions.
const requirePermission = (...codes) => (req, res, next) => {
  const allowed = codes.some((code) => req.user.permissions.includes(code));
  if (!allowed) {
    return next(new AppError('You do not have permission to perform this action', 403));
  }
  next();
};

module.exports = { authenticate, requirePermission };