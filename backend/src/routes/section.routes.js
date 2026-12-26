const express = require('express');
const controller = require('../controllers/class.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { sectionSchema } = require('../validators/class.validator');

const router = express.Router();

router.use(authenticate, requirePermission('classes:manage'));

router.put('/:id', validate(sectionSchema), controller.updateSection);
router.delete('/:id', controller.deleteSection);

module.exports = router;