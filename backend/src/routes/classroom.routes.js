const express = require('express');
const controller = require('../controllers/schedule.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { classroomSchema } = require('../validators/schedule.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('classes:read'), controller.listClassrooms);
router.post('/', requirePermission('classes:manage'), validate(classroomSchema), controller.createClassroom);
router.put('/:id', requirePermission('classes:manage'), validate(classroomSchema), controller.updateClassroom);
router.delete('/:id', requirePermission('classes:manage'), controller.deactivateClassroom);

module.exports = router;