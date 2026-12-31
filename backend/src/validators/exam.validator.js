const { z } = require('zod');
const { dateString, optionalText } = require('./common');

const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use the time format HH:MM');

const editableFields = {
  name: z.string().trim().min(1, 'Exam name is required').max(100),
  examDate: dateString,
  startTime: timeString.nullish().transform((v) => v ?? null),
  durationMinutes: z.number().int().min(1).max(600).nullish().transform((v) => v ?? null),
  totalMarks: z.number({ error: 'Total marks must be a number' }).positive('Total marks must be above 0').max(9999.99),
  passMarks: z.number({ error: 'Pass marks must be a number' }).min(0, 'Pass marks cannot be negative').max(9999.99),
};

// .omit() can't be used on refined schemas, so the check is added last
const passCheck = (schema) =>
  schema.refine((d) => d.passMarks <= d.totalMarks, {
    message: 'Pass marks cannot be higher than total marks',
    path: ['passMarks'],
  });

const examSchema = passCheck(
  z.object({
    termId: z.number({ error: 'termId must be a number' }).int().positive(),
    classId: z.number({ error: 'classId must be a number' }).int().positive(),
    subjectId: z.number({ error: 'subjectId must be a number' }).int().positive(),
    examType: z.enum(['quiz', 'midterm', 'final'], { error: 'Invalid exam type' }),
    ...editableFields,
  })
);

// The term, class, subject and type can't change after creation
const updateExamSchema = passCheck(z.object({ ...editableFields }));

const marksSchema = z.object({
  marks: z
    .array(
      z
        .object({
          studentId: z.number({ error: 'studentId must be a number' }).int().positive(),
          marks: z.number().min(0, 'Marks cannot be negative').max(9999.99).nullish().transform((v) => v ?? null),
          isAbsent: z.boolean().optional().default(false),
          remarks: optionalText(255),
        })
        .refine((row) => !(row.isAbsent && row.marks !== null), {
          message: 'An absent student cannot have marks',
          path: ['marks'],
        })
    )
    .min(1, 'Select at least one student')
    .max(300, 'Too many students in one request')
    .refine((rows) => new Set(rows.map((r) => r.studentId)).size === rows.length, {
      message: 'The same student appears more than once',
    }),
});

module.exports = { examSchema, updateExamSchema, marksSchema };