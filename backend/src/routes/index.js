const express = require('express');
const healthRoutes = require('./health.routes');

const router = express.Router();

router.use('/health', healthRoutes);
// Phase 4: router.use('/auth', authRoutes);
// Phase 6: router.use('/students', studentRoutes);

module.exports = router;