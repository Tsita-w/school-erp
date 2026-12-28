const { z } = require('zod');
const { dateString, optionalText } = require('./common');

const statusEnum = z.enum(['present', 'absent', 'late', 'excused'], { error: 'Invalid attendance status' });

const rosterSchema = z.object({
  sectionId: z.number({ error: 'sectionId must be a number' }).int().positive(),
  date: dateString,
  records: z
    .array(
      z.object({
        studentId: z.number({ error: 'studentId must be a number' }).int().positive(),
        status: statusEnum,
        remarks: optionalText(255),
      })
    )
    .min(1, 'Select at least one student')
    .max(200, 'Too many students in one request')
    .refine((records) => new Set(records.map((r) => r.studentId)).size === records.length, {
      message: 'The same student appears more than once',
    }),
});

module.exports = { rosterSchema };