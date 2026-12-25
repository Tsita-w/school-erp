const { z } = require('zod');
const { dateString, optionalText, notInFuture } = require('./common');

const accountSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid account email'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72, 'Password must be at most 72 characters')
    .regex(/[A-Za-z]/, 'Password must contain a letter')
    .regex(/[0-9]/, 'Password must contain a number'),
});

const teacherBase = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  gender: z.enum(['male', 'female'], { error: 'Gender must be male or female' }),
  dateOfBirth: dateString
    .refine(notInFuture, 'Date of birth cannot be in the future')
    .nullish()
    .transform((v) => v ?? null),
  phone: optionalText(30),
  address: optionalText(255),
  qualification: optionalText(150),
  hireDate: dateString.nullish().transform((v) => v ?? null),
});

const createTeacherSchema = teacherBase.extend({
  account: accountSchema.nullish().transform((v) => v ?? null),
});

const updateTeacherSchema = teacherBase.extend({
  status: z.enum(['active', 'inactive', 'on_leave', 'resigned'], { error: 'Invalid status' }),
});

const assignmentSchema = z.object({
  sectionId: z.number({ error: 'sectionId must be a number' }).int().positive(),
  subjectId: z.number({ error: 'subjectId must be a number' }).int().positive(),
  isClassTeacher: z.boolean().optional().default(false),
});

module.exports = { createTeacherSchema, updateTeacherSchema, assignmentSchema };