const { z } = require('zod');
const { optionalText } = require('./common');

const timeString = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use the time format HH:MM');
const id = (label) => z.number({ error: `${label} is required` }).int().positive();

const scheduleSchema = z
  .object({
    sectionId: id('Section'),
    subjectId: id('Subject'),
    teacherId: id('Teacher'),
    classroomId: id('Classroom'),
    dayOfWeek: z.number({ error: 'Choose a day' }).int().min(1).max(7), // 1 = Monday ... 7 = Sunday
    startTime: timeString,
    endTime: timeString,
  })
  .refine((d) => d.endTime > d.startTime, {
    message: 'End time must be after the start time',
    path: ['endTime'],
  });

const classroomSchema = z.object({
  name: z.string().trim().min(1, 'Classroom name is required').max(50),
  building: optionalText(50),
  capacity: z.number({ error: 'Capacity must be a number' }).int().min(1).max(500),
  roomType: z.enum(['classroom', 'lab', 'library', 'gym', 'hall'], { error: 'Invalid room type' }),
  isActive: z.boolean().optional().default(true),
});

module.exports = { scheduleSchema, classroomSchema };