const express = require('express');
const controller = require('../controllers/teacher.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const {
  createTeacherSchema,
  updateTeacherSchema,
  assignmentSchema,
} = require('../validators/teacher.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('teachers:read'), controller.list);
router.get('/:id', requirePermission('teachers:read'), controller.getOne);
router.post('/', requirePermission('teachers:create'), validate(createTeacherSchema), controller.create);
router.put('/:id', requirePermission('teachers:update'), validate(updateTeacherSchema), controller.update);
router.delete('/:id', requirePermission('teachers:delete'), controller.deactivate);

router.post('/:id/assignments', requirePermission('teachers:update'), validate(assignmentSchema), controller.addAssignment);
router.delete('/:id/assignments/:assignmentId', requirePermission('teachers:update'), controller.removeAssignment);

module.exports = router;