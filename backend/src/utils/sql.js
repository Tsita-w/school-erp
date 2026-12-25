const asText = (value) => (typeof value === 'string' ? value.trim() : '');

// % and _ are wildcards in LIKE
const escapeLike = (value) => value.replace(/[\\%_]/g, '\\$&');

module.exports = { asText, escapeLike };