const express = require('express');
const controller = require('../controllers/student.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createStudentSchema, updateStudentSchema } = require('../validators/student.validator');

const router = express.Router();

router.use(authenticate); // every student route requires login

router.get('/', requirePermission('students:read'), controller.list);
router.get('/:id', requirePermission('students:read'), controller.getOne);
router.post('/', requirePermission('students:create'), validate(createStudentSchema), controller.create);
router.put('/:id', requirePermission('students:update'), validate(updateStudentSchema), controller.update);
router.delete('/:id', requirePermission('students:delete'), controller.deactivate);

module.exports = router;