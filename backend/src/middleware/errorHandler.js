const env = require('../config/env');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || null;

  // Translate PostgreSQL constraint errors (the ones you tested in psql)
  switch (err.code) {
    case '23505': // unique_violation
      statusCode = 409;
      message = 'A record with this value already exists';
      details = err.detail;
      break;
    case '23503': // foreign_key_violation
      statusCode = 409;
      message = 'This record is linked to another record that does not exist or still depends on it';
      details = err.detail;
      break;
    case '23514': // check_violation
      statusCode = 400;
      message = 'A value is not allowed by the database rules';
      details = err.constraint;
      break;
    case '23P01': // exclusion_violation (schedule double-booking)
      statusCode = 409;
      message = 'This conflicts with an existing booking';
      details = err.constraint;
      break;
    case '23502': // not_null_violation
      statusCode = 400;
      message = 'A required value is missing';
      details = err.column;
      break;
  }

  // Malformed JSON body sent by a client
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON in request body';
  }

  if (statusCode >= 500) {
    console.error(err); // log real bugs for ourselves
    if (env.nodeEnv === 'production') message = 'Internal server error'; // hide internals
  }

  res.status(statusCode).json({
    success: false,
    message,
    details,
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
};

module.exports = errorHandler;