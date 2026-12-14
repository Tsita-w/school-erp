const env = require('./config/env');
const app = require('./app');
const { pool } = require('./config/db');

const start = async () => {
  try {
    await pool.query('SELECT 1');
    console.log('Database connected');

    const server = app.listen(env.port, () => {
      console.log(`Server running on http://localhost:${env.port}`);
    });

    // Close cleanly when you press Ctrl+C
    const shutdown = async () => {
      console.log('Shutting down...');
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

start();