const express = require('express');
const controller = require('../controllers/staff.controller');
const validate = require('../middleware/validate');
const { authenticate, requirePermission } = require('../middleware/auth');
const { createStaffSchema, updateStaffSchema } = require('../validators/staff.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', requirePermission('staff:read'), controller.list);
router.get('/:id', requirePermission('staff:read'), controller.getOne);
router.post('/', requirePermission('staff:create'), validate(createStaffSchema), controller.create);
router.put('/:id', requirePermission('staff:update'), validate(updateStaffSchema), controller.update);
router.delete('/:id', requirePermission('staff:delete'), controller.deactivate);

module.exports = router;