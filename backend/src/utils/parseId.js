const AppError = require('./AppError');

// IDs in the URL must be digits only
const parseId = (value, name = 'id') => {
  const text = String(value);
  if (!/^\d{1,15}$/.test(text)) {
    throw new AppError(`Invalid ${name}`, 400);
  }
  return text;
};

module.exports = parseId;