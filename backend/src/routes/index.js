const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const studentRoutes = require('./student.routes');
const teacherRoutes = require('./teacher.routes');
const staffRoutes = require('./staff.routes');
const classRoutes = require('./class.routes');
const sectionRoutes = require('./section.routes');
const subjectRoutes = require('./subject.routes');
const classroomRoutes = require('./classroom.routes');
const scheduleRoutes = require('./schedule.routes');
const lookupRoutes = require('./lookup.routes');
const attendanceRoutes = require('./attendance.routes');
const assignmentRoutes = require('./assignment.routes');
const examRoutes = require('./exam.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/students', studentRoutes);
router.use('/teachers', teacherRoutes);
router.use('/staff', staffRoutes);
router.use('/classes', classRoutes);
router.use('/sections', sectionRoutes);
router.use('/subjects', subjectRoutes);
router.use('/classrooms', classroomRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/attendance', attendanceRoutes);
router.use('/lookups', lookupRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/exams', examRoutes);
// Phase 9: router.use('/attendance', attendanceRoutes);

module.exports = router;