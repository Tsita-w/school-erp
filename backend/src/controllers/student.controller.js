const studentService = require('../services/student.service');
const parseId = require('../utils/parseId');

const list = async (req, res) => {
  const { students, meta } = await studentService.listStudents(req.query, req.user);
  res.json({ success: true, data: students, meta });
};

const getOne = async (req, res) => {
  const student = await studentService.getStudent(parseId(req.params.id), req.user);
  res.json({ success: true, data: student });
};

const create = async (req, res) => {
  const student = await studentService.createStudent(req.body, req.user);
  res.status(201).json({ success: true, message: 'Student registered', data: student });
};

const update = async (req, res) => {
  const student = await studentService.updateStudent(parseId(req.params.id), req.body, req.user);
  res.json({ success: true, message: 'Student updated', data: student });
};

const deactivate = async (req, res) => {
  await studentService.deactivateStudent(parseId(req.params.id));
  res.json({ success: true, message: 'Student deactivated' });
};

module.exports = { list, getOne, create, update, deactivate };