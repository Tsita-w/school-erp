const { z } = require('zod');
const { optionalText } = require('./common');

const classSchema = z.object({
  name: z.string().trim().min(1, 'Class name is required').max(50),
  level: z.number({ error: 'Level must be a number' }).int().min(1, 'Level must be at least 1').max(20),
  description: optionalText(255),
});

const sectionSchema = z.object({
  name: z.string().trim().min(1, 'Section name is required').max(20),
  capacity: z.number({ error: 'Capacity must be a number' }).int().min(1, 'Capacity must be at least 1').max(100),
});

const classSubjectsSchema = z.object({
  subjectIds: z
    .array(z.number().int().positive())
    .max(50)
    .transform((ids) => [...new Set(ids)]),
});

module.exports = { classSchema, sectionSchema, classSubjectsSchema };