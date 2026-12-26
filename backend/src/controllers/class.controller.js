const classService = require('../services/class.service');
const sectionService = require('../services/section.service');
const subjectService = require('../services/subject.service');
const parseId = require('../utils/parseId');

// ----- classes
const listClasses = async (req, res) => {
  res.json({ success: true, data: await classService.listClasses() });
};

const getClass = async (req, res) => {
  res.json({ success: true, data: await classService.getClass(parseId(req.params.id)) });
};

const createClass = async (req, res) => {
  const data = await classService.createClass(req.body);
  res.status(201).json({ success: true, message: 'Class created', data });
};

const updateClass = async (req, res) => {
  const data = await classService.updateClass(parseId(req.params.id), req.body);
  res.json({ success: true, message: 'Class updated', data });
};

const deleteClass = async (req, res) => {
  await classService.deleteClass(parseId(req.params.id));
  res.json({ success: true, message: 'Class deleted' });
};

const setClassSubjects = async (req, res) => {
  const data = await classService.setClassSubjects(parseId(req.params.id), req.body.subjectIds);
  res.json({ success: true, message: 'Class subjects saved', data });
};

// ----- sections
const createSection = async (req, res) => {
  const data = await sectionService.createSection(parseId(req.params.id), req.body);
  res.status(201).json({ success: true, message: 'Section created', data });
};

const updateSection = async (req, res) => {
  const data = await sectionService.updateSection(parseId(req.params.id), req.body);
  res.json({ success: true, message: 'Section updated', data });
};

const deleteSection = async (req, res) => {
  await sectionService.deleteSection(parseId(req.params.id));
  res.json({ success: true, message: 'Section deleted' });
};

// ----- subjects
const listSubjects = async (req, res) => {
  res.json({ success: true, data: await subjectService.listSubjects() });
};

const createSubject = async (req, res) => {
  const data = await subjectService.createSubject(req.body);
  res.status(201).json({ success: true, message: 'Subject created', data });
};

const updateSubject = async (req, res) => {
  const data = await subjectService.updateSubject(parseId(req.params.id), req.body);
  res.json({ success: true, message: 'Subject updated', data });
};

const deactivateSubject = async (req, res) => {
  await subjectService.deactivateSubject(parseId(req.params.id));
  res.json({ success: true, message: 'Subject deactivated' });
};

module.exports = {
  listClasses,
  getClass,
  createClass,
  updateClass,
  deleteClass,
  setClassSubjects,
  createSection,
  updateSection,
  deleteSection,
  listSubjects,
  createSubject,
  updateSubject,
  deactivateSubject,
};