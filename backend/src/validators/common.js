const { z } = require('zod');

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date format YYYY-MM-DD')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date');

const optionalText = (max) =>
  z.string().trim().max(max, `Must be at most ${max} characters`).nullish().transform((v) => v || null);

const notInFuture = (value) => value <= new Date().toISOString().slice(0, 10);

module.exports = { dateString, optionalText, notInFuture };