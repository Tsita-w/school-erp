const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const studentRoutes = require('./student.routes');
const teacherRoutes = require('./teacher.routes');
const staffRoutes = require('./staff.routes');
const lookupRoutes = require('./lookup.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/teachers', teacherRoutes);
router.use('/staff', staffRoutes);
router.use('/lookups', lookupRoutes);
// Phase 8: router.use('/classes', classRoutes);

module.exports = router;