const express = require('express');
const authController = require('../controllers/auth.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimiter');
const { loginSchema, registerSchema } = require('../validators/auth.validator');

const router = express.Router();

// Public
router.post('/login', loginLimiter, validate(loginSchema), authController.login);

// Any logged-in user
router.get('/me', authenticate, authController.me);

// Only users with the users:create permission (admins)
router.post(
  '/register',
  authenticate,
  requirePermission('users:create'),
  validate(registerSchema),
  authController.register
);

// TEMPORARY: only used to test RBAC. We delete this in Phase 5.
router.get('/rbac-demo', authenticate, requirePermission('roles:manage'), (req, res) => {
  res.json({ success: true, message: `Welcome, ${req.user.role}. You have roles:manage.` });
});

module.exports = router;