const service = require('../services/staff.service');
const parseId = require('../utils/parseId');

const list = async (req, res) => {
  const { staff, meta } = await service.listStaff(req.query);
  res.json({ success: true, data: staff, meta });
};

const getOne = async (req, res) => {
  res.json({ success: true, data: await service.getStaffMember(parseId(req.params.id)) });
};

const create = async (req, res) => {
  const member = await service.createStaff(req.body);
  res.status(201).json({ success: true, message: 'Staff member registered', data: member });
};

const update = async (req, res) => {
  const member = await service.updateStaff(parseId(req.params.id), req.body);
  res.json({ success: true, message: 'Staff member updated', data: member });
};

const deactivate = async (req, res) => {
  await service.deactivateStaff(parseId(req.params.id));
  res.json({ success: true, message: 'Staff member deactivated' });
};

module.exports = { list, getOne, create, update, deactivate };