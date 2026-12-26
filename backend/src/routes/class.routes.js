const express = require('express');
const controller = require('../controllers/class.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { classSchema, sectionSchema, classSubjectsSchema } = require('../validators/class.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('classes:read'), controller.listClasses);
router.get('/:id', requirePermission('classes:read'), controller.getClass);
router.post('/', requirePermission('classes:manage'), validate(classSchema), controller.createClass);
router.put('/:id', requirePermission('classes:manage'), validate(classSchema), controller.updateClass);
router.delete('/:id', requirePermission('classes:manage'), controller.deleteClass);

router.put('/:id/subjects', requirePermission('classes:manage'), validate(classSubjectsSchema), controller.setClassSubjects);
router.post('/:id/sections', requirePermission('classes:manage'), validate(sectionSchema), controller.createSection);

module.exports = router;