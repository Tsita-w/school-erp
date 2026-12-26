const { z } = require('zod');
const { optionalText } = require('./common');

const subjectSchema = z.object({
  name: z.string().trim().min(1, 'Subject name is required').max(100),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, 'Code must be at least 2 characters')
    .max(20)
    .regex(/^[A-Z0-9_-]+$/, 'Use letters, numbers, - or _ only'),
  description: optionalText(255),
  isActive: z.boolean().optional().default(true),
});

module.exports = { subjectSchema };