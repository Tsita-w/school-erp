const express = require('express');
const lookupService = require('../services/lookup.service');
const { authenticate, requirePermission } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate, requirePermission('classes:read'));

router.get('/sections', async (req, res) => {
  res.json({ success: true, data: await lookupService.listSections() });
});

router.get('/subjects', async (req, res) => {
  res.json({ success: true, data: await lookupService.listSubjects() });
});

router.get('/teachers', async (req, res) => {
  res.json({ success: true, data: await lookupService.listTeachers() });
});

module.exports = router;