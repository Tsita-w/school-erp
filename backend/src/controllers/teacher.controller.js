const service = require('../services/teacher.service');
const parseId = require('../utils/parseId');

const list = async (req, res) => {
  const { teachers, meta } = await service.listTeachers(req.query);
  res.json({ success: true, data: teachers, meta });
};

const getOne = async (req, res) => {
  res.json({ success: true, data: await service.getTeacher(parseId(req.params.id)) });
};

const create = async (req, res) => {
  const teacher = await service.createTeacher(req.body);
  res.status(201).json({ success: true, message: 'Teacher registered', data: teacher });
};

const update = async (req, res) => {
  const teacher = await service.updateTeacher(parseId(req.params.id), req.body);
  res.json({ success: true, message: 'Teacher updated', data: teacher });
};

const deactivate = async (req, res) => {
  await service.deactivateTeacher(parseId(req.params.id));
  res.json({ success: true, message: 'Teacher deactivated' });
};

const addAssignment = async (req, res) => {
  const assignments = await service.addAssignment(parseId(req.params.id), req.body);
  res.status(201).json({ success: true, message: 'Assignment added', data: assignments });
};

const removeAssignment = async (req, res) => {
  await service.removeAssignment(parseId(req.params.id), parseId(req.params.assignmentId, 'assignmentId'));
  res.json({ success: true, message: 'Assignment removed' });
};

module.exports = { list, getOne, create, update, deactivate, addAssignment, removeAssignment };