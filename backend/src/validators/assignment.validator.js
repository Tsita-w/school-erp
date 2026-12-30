const { z } = require('zod');
const { optionalText } = require('./common');

const dueDate = z
  .string({ error: 'Due date is required' })
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Enter a valid due date and time');

const assignmentSchema = z.object({
  sectionId: z.number({ error: 'sectionId must be a number' }).int().positive(),
  subjectId: z.number({ error: 'subjectId must be a number' }).int().positive(),
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: optionalText(5000),
  dueDate,
  maxMarks: z
    .number({ error: 'Maximum marks must be a number' })
    .positive('Maximum marks must be above 0')
    .max(9999.99),
});

// The class and subject can't change after creation
const updateAssignmentSchema = assignmentSchema.omit({ sectionId: true, subjectId: true });

const resultsSchema = z.object({
  results: z
    .array(
      z.object({
        studentId: z.number({ error: 'studentId must be a number' }).int().positive(),
        status: z.enum(['pending', 'submitted', 'late'], { error: 'Invalid submission status' }),
        marks: z.number().min(0, 'Marks cannot be negative').max(9999.99).nullish().transform((v) => v ?? null),
        feedback: optionalText(2000),
      })
    )
    .min(1, 'Select at least one student')
    .max(200, 'Too many students in one request')
    .refine((rows) => new Set(rows.map((r) => r.studentId)).size === rows.length, {
      message: 'The same student appears more than once',
    }),
});

module.exports = { assignmentSchema, updateAssignmentSchema, resultsSchema };