const authService = require('../services/auth.service');

const login = async (req, res) => {
  const { email, password } = req.body;
  const data = await authService.login(email, password);
  res.json({ success: true, message: 'Login successful', data });
};

const register = async (req, res) => {
  const user = await authService.createUser(req.body, req.user);
  res.status(201).json({ success: true, message: 'User created', data: user });
};

const me = async (req, res) => {
  res.json({ success: true, data: req.user });
};

module.exports = { login, register, me };