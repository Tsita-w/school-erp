const service = require('../services/attendance.service');

const sections = async (req, res) => {
  res.json({ success: true, data: await service.listRecordableSections(req.user) });
};

const roster = async (req, res) => {
  res.json({ success: true, data: await service.getRoster(req.query, req.user) });
};

const saveRoster = async (req, res) => {
  const data = await service.saveRoster(req.body, req.user);
  res.json({ success: true, message: 'Attendance saved', data });
};

const records = async (req, res) => {
  const { records: rows, meta } = await service.listRecords(req.query, req.user);
  res.json({ success: true, data: rows, meta });
};

const summary = async (req, res) => {
  res.json({ success: true, data: await service.getSectionSummary(req.query, req.user) });
};

const mySummary = async (req, res) => {
  res.json({ success: true, data: await service.getMySummary(req.query, req.user) });
};

module.exports = { sections, roster, saveRoster, records, summary, mySummary };