const express = require('express');
const controller = require('../controllers/exam.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { examSchema, updateExamSchema, marksSchema } = require('../validators/exam.validator');

const router = express.Router();

router.use(authenticate);

// Fixed paths first, so "/terms" is never mistaken for "/:id"
router.get('/terms', requirePermission('exams:read'), controller.terms);
router.get('/grades', requirePermission('exams:read'), controller.grades);
router.get('/performance', requirePermission('exams:read'), controller.performance);

router.get('/', requirePermission('exams:read'), controller.list);
router.post('/', requirePermission('exams:manage'), validate(examSchema), controller.create);
router.get('/:id', requirePermission('exams:read'), controller.getOne);
router.put('/:id', requirePermission('exams:manage'), validate(updateExamSchema), controller.update);
router.delete('/:id', requirePermission('exams:manage'), controller.remove);

router.get('/:id/marks', requirePermission('marks:enter'), controller.marksRoster);
router.put('/:id/marks', requirePermission('marks:enter'), validate(marksSchema), controller.saveMarks);
router.get('/:id/results', requirePermission('exams:read'), controller.results);

module.exports = router;