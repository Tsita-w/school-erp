const express = require('express');
const lookupService = require('../services/lookup.service');
const { authenticate, requirePermission } = require('../middleware/auth');

const router = express.Router();

router.get('/sections', authenticate, requirePermission('classes:read'), async (req, res) => {
  const sections = await lookupService.listSections();
  res.json({ success: true, data: sections });
});

module.exports = router;