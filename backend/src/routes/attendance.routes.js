const express = require('express');
const controller = require('../controllers/attendance.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { rosterSchema } = require('../validators/attendance.validator');

const router = express.Router();

router.use(authenticate);

// Marking attendance
router.get('/sections', requirePermission('attendance:record'), controller.sections);
router.get('/roster', requirePermission('attendance:record'), controller.roster);
router.post('/roster', requirePermission('attendance:record'), validate(rosterSchema), controller.saveRoster);

// Viewing attendance
router.get('/records', requirePermission('attendance:read'), controller.records);
router.get('/summary', requirePermission('attendance:read'), controller.summary);
router.get('/my-summary', requirePermission('attendance:read'), controller.mySummary);

module.exports = router;