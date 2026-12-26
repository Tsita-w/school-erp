const express = require('express');
const controller = require('../controllers/class.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { subjectSchema } = require('../validators/subject.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('classes:read'), controller.listSubjects);
router.post('/', requirePermission('classes:manage'), validate(subjectSchema), controller.createSubject);
router.put('/:id', requirePermission('classes:manage'), validate(subjectSchema), controller.updateSubject);
router.delete('/:id', requirePermission('classes:manage'), controller.deactivateSubject);

module.exports = router;