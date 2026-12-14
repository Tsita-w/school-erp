const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signToken = (payload) =>
  jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn });

// Throws if the token is invalid, tampered with, or expired
const verifyToken = (token) => jwt.verify(token, env.jwt.secret);

module.exports = { signToken, verifyToken };