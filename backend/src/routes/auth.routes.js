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



module.exports = router;