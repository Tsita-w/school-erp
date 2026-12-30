const express = require('express');
const controller = require('../controllers/assignment.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const {
  assignmentSchema,
  updateAssignmentSchema,
  resultsSchema,
} = require('../validators/assignment.validator');

const router = express.Router();

router.use(authenticate);

router.get('/options', requirePermission('assignments:manage'), controller.options);
router.get('/', requirePermission('assignments:read'), controller.list);
router.get('/:id', requirePermission('assignments:read'), controller.getOne);
router.post('/', requirePermission('assignments:manage'), validate(assignmentSchema), controller.create);
router.put('/:id', requirePermission('assignments:manage'), validate(updateAssignmentSchema), controller.update);
router.delete('/:id', requirePermission('assignments:manage'), controller.remove);
router.put('/:id/results', requirePermission('assignments:manage'), validate(resultsSchema), controller.saveResults);

module.exports = router;