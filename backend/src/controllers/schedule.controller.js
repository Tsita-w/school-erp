const scheduleService = require('../services/schedule.service');
const classroomService = require('../services/classroom.service');
const parseId = require('../utils/parseId');

// ----- timetable
const list = async (req, res) => {
  res.json({ success: true, data: await scheduleService.listSchedules(req.query, req.user) });
};

const options = async (req, res) => {
  res.json({ success: true, data: await scheduleService.getSectionOptions(req.query) });
};

const create = async (req, res) => {
  const data = await scheduleService.createSchedule(req.body);
  res.status(201).json({ success: true, message: 'Lesson added', data });
};

const update = async (req, res) => {
  const data = await scheduleService.updateSchedule(parseId(req.params.id), req.body);
  res.json({ success: true, message: 'Lesson updated', data });
};

const remove = async (req, res) => {
  await scheduleService.deleteSchedule(parseId(req.params.id));
  res.json({ success: true, message: 'Lesson deleted' });
};

// ----- classrooms
const listClassrooms = async (req, res) => {
  res.json({ success: true, data: await classroomService.listClassrooms() });
};

const createClassroom = async (req, res) => {
  const data = await classroomService.createClassroom(req.body);
  res.status(201).json({ success: true, message: 'Classroom created', data });
};

const updateClassroom = async (req, res) => {
  const data = await classroomService.updateClassroom(parseId(req.params.id), req.body);
  res.json({ success: true, message: 'Classroom updated', data });
};

const deactivateClassroom = async (req, res) => {
  await classroomService.deactivateClassroom(parseId(req.params.id));
  res.json({ success: true, message: 'Classroom deactivated' });
};

module.exports = {
  list,
  options,
  create,
  update,
  remove,
  listClassrooms,
  createClassroom,
  updateClassroom,
  deactivateClassroom,
};