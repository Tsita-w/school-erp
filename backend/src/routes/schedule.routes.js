const express = require('express');
const controller = require('../controllers/schedule.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { scheduleSchema } = require('../validators/schedule.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('schedules:read'), controller.list);
router.get('/options', requirePermission('schedules:manage'), controller.options);
router.post('/', requirePermission('schedules:manage'), validate(scheduleSchema), controller.create);
router.put('/:id', requirePermission('schedules:manage'), validate(scheduleSchema), controller.update);
router.delete('/:id', requirePermission('schedules:manage'), controller.remove);

module.exports = router;