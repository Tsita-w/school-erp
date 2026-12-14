const express = require('express');
const db = require('../config/db');

const router = express.Router();

// GET /api/health
router.get('/', async (req, res) => {
  const result = await db.query('SELECT NOW() AS server_time');
  res.json({
    success: true,
    message: 'School ERP API is running',
    databaseTime: result.rows[0].server_time,
  });
});

module.exports = router;