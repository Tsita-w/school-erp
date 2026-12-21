const { z } = require('zod');

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use the date format YYYY-MM-DD')
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Enter a valid date');

// Empty strings and missing values both become null
const optionalText = (max) =>
  z.string().trim().max(max, `Must be at most ${max} characters`).nullish().transform((v) => v || null);

const guardianSchema = z.object({
  firstName: z.string().trim().min(1, 'Guardian first name is required').max(100),
  lastName: z.string().trim().min(1, 'Guardian last name is required').max(100),
  phone: z.string().trim().min(5, 'Guardian phone is too short').max(30),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Enter a valid guardian email')
    .or(z.literal(''))
    .nullish()
    .transform((v) => v || null),
  relationship: z.enum(['father', 'mother', 'guardian', 'other'], {
    error: 'Choose the guardian relationship',
  }),
});

const studentBase = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  dateOfBirth: dateString.refine(
    (value) => value <= new Date().toISOString().slice(0, 10),
    'Date of birth cannot be in the future'
  ),
  gender: z.enum(['male', 'female'], { error: 'Gender must be male or female' }),
  address: optionalText(255),
  phone: optionalText(30),
  sectionId: z.number({ error: 'sectionId must be a number' }).int().positive().nullish().transform((v) => v ?? null),
  enrollmentDate: dateString.nullish().transform((v) => v ?? null),
});

const createStudentSchema = studentBase.extend({
  guardian: guardianSchema.nullish().transform((v) => v ?? null),
});

const updateStudentSchema = studentBase.extend({
  status: z.enum(['active', 'inactive', 'graduated', 'transferred'], { error: 'Invalid status' }),
});

module.exports = { createStudentSchema, updateStudentSchema };