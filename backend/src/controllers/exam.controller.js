const service = require('../services/exam.service');
const parseId = require('../utils/parseId');

const terms = async (req, res) => {
  res.json({ success: true, data: await service.listTerms() });
};

const grades = async (req, res) => {
  res.json({ success: true, data: await service.listGrades() });
};

const list = async (req, res) => {
  const { exams, meta } = await service.listExams(req.query, req.user);
  res.json({ success: true, data: exams, meta });
};

const getOne = async (req, res) => {
  res.json({ success: true, data: await service.getExam(parseId(req.params.id), req.user) });
};

const create = async (req, res) => {
  const data = await service.createExam(req.body, req.user);
  res.status(201).json({ success: true, message: 'Exam created', data });
};

const update = async (req, res) => {
  const data = await service.updateExam(parseId(req.params.id), req.body, req.user);
  res.json({ success: true, message: 'Exam updated', data });
};

const remove = async (req, res) => {
  await service.deleteExam(parseId(req.params.id), req.user);
  res.json({ success: true, message: 'Exam deleted' });
};

const marksRoster = async (req, res) => {
  res.json({ success: true, data: await service.getMarksRoster(parseId(req.params.id), req.user) });
};

const saveMarks = async (req, res) => {
  const data = await service.saveMarks(parseId(req.params.id), req.body, req.user);
  res.json({ success: true, message: 'Marks saved', data });
};

const results = async (req, res) => {
  res.json({ success: true, data: await service.getResults(parseId(req.params.id), req.user) });
};

const performance = async (req, res) => {
  res.json({ success: true, data: await service.getPerformance(req.query, req.user) });
};

module.exports = {
  terms, grades, list, getOne, create, update, remove,
  marksRoster, saveMarks, results, performance,
};