const { Pool, types } = require('pg');
const env = require('./env');

// 1082 = DATE. Keep it as 'YYYY-MM-DD' text, avoiding time zone shifts.
types.setTypeParser(1082, (value) => value);

const pool = new Pool(env.db);

pool.on('error', (err) => {
  console.error('Unexpected database error:', err.message);
});

const query = (text, params) => pool.query(text, params);

// Runs several queries as one all-or-nothing unit
const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release(); // always give the connection back to the pool
  }
};

module.exports = { pool, query, withTransaction };