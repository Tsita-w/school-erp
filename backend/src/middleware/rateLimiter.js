const rateLimit = require('express-rate-limit');

// At most 20 login attempts per IP address every 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please try again in 15 minutes.',
    details: null,
  },
});

module.exports = { loginLimiter };