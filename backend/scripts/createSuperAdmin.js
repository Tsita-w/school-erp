require('../src/config/env');
const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/db');

const run = async () => {
  const [email, password] = process.argv.slice(2);

  if (!email || !password || password.length < 8) {
    console.error('Usage: node scripts/createSuperAdmin.js <email> <password (min 8 chars)>');
    process.exitCode = 1;
    return;
  }

  try {
    const role = await pool.query("SELECT id FROM roles WHERE name = 'super_admin'");
    const hash = await bcrypt.hash(password, 12);
    const result = await pool.query(
      'INSERT INTO users (email, password_hash, role_id) VALUES ($1, $2, $3) RETURNING id, email',
      [email.toLowerCase(), hash, role.rows[0].id]
    );
    console.log('Super admin created:', result.rows[0]);
  } catch (err) {
    console.error('Failed:', err.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
};

run();