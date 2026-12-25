const { z } = require('zod');
const { dateString, optionalText } = require('./common');

const createStaffSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  gender: z.enum(['male', 'female'], { error: 'Gender must be male or female' }),
  jobTitle: z.string().trim().min(1, 'Job title is required').max(100),
  department: optionalText(100),
  responsibilities: optionalText(2000),
  phone: optionalText(30),
  address: optionalText(255),
  hireDate: dateString.nullish().transform((v) => v ?? null),
});

const updateStaffSchema = createStaffSchema.extend({
  status: z.enum(['active', 'inactive', 'on_leave', 'resigned'], { error: 'Invalid status' }),
});

module.exports = { createStaffSchema, updateStaffSchema };