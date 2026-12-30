const service = require('../services/assignment.service');
const parseId = require('../utils/parseId');

const options = async (req, res) => {
  res.json({ success: true, data: await service.listOptions(req.user) });
};

const list = async (req, res) => {
  const { assignments, meta } = await service.listAssignments(req.query, req.user);
  res.json({ success: true, data: assignments, meta });
};

const getOne = async (req, res) => {
  res.json({ success: true, data: await service.getAssignment(parseId(req.params.id), req.user) });
};

const create = async (req, res) => {
  const data = await service.createAssignment(req.body, req.user);
  res.status(201).json({ success: true, message: 'Assignment created', data });
};

const update = async (req, res) => {
  const data = await service.updateAssignment(parseId(req.params.id), req.body, req.user);
  res.json({ success: true, message: 'Assignment updated', data });
};

const remove = async (req, res) => {
  await service.deleteAssignment(parseId(req.params.id), req.user);
  res.json({ success: true, message: 'Assignment deleted' });
};

const saveResults = async (req, res) => {
  const data = await service.saveResults(parseId(req.params.id), req.body, req.user);
  res.json({ success: true, message: 'Results saved', data });
};

module.exports = { options, list, getOne, create, update, remove, saveResults };