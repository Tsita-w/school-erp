const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const studentRoutes = require('./student.routes');
const lookupRoutes = require('./lookup.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/lookups', lookupRoutes);
// Phase 7: router.use('/teachers', teacherRoutes);

module.exports = router;