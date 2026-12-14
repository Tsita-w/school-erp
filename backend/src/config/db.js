const { Pool } = require('pg');
const env = require('./env');

const pool = new Pool(env.db);

// If an idle connection breaks, log it instead of crashing silently
pool.on('error', (err) => {
  console.error('Unexpected database error:', err.message);
});

// Always use this with parameters:  query('SELECT * FROM users WHERE id = $1', [id])
const query = (text, params) => pool.query(text, params);

module.exports = { pool, query };