-- =====================================================
-- School ERP - Seed Data
-- =====================================================

INSERT INTO roles (name, description) VALUES
    ('super_admin',  'Full system access'),
    ('school_admin', 'Manages school operations and academic records'),
    ('principal',    'Views reports and monitors school performance'),
    ('teacher',      'Manages attendance, assignments and exam marks'),
    ('registrar',    'Registers students and manages student records'),
    ('student',      'Views own academic information'),
    ('parent',       'Views own children''s academic information');

-- Academic year and terms
INSERT INTO academic_years (name, start_date, end_date, is_current)
VALUES ('2026-2027', '2026-09-01', '2027-06-30', TRUE);

INSERT INTO terms (academic_year_id, name, start_date, end_date)
SELECT id, t.name, t.start_date::date, t.end_date::date
FROM academic_years,
     (VALUES ('Term 1', '2026-09-01', '2026-12-20'),
             ('Term 2', '2027-01-10', '2027-03-31'),
             ('Term 3', '2027-04-10', '2027-06-30')) AS t(name, start_date, end_date)
WHERE is_current = TRUE;

-- Classes (Grade 1 to Grade 6)
INSERT INTO classes (name, level) VALUES
    ('Grade 1', 1), ('Grade 2', 2), ('Grade 3', 3),
    ('Grade 4', 4), ('Grade 5', 5), ('Grade 6', 6);

-- Sections A and B for every class in the current year
INSERT INTO sections (class_id, academic_year_id, name)
SELECT c.id, ay.id, s.name
FROM classes c
CROSS JOIN academic_years ay
CROSS JOIN (VALUES ('A'), ('B')) AS s(name)
WHERE ay.is_current = TRUE;

-- Subjects
INSERT INTO subjects (name, code) VALUES
    ('Mathematics', 'MATH'),
    ('English',     'ENG'),
    ('Science',     'SCI'),
    ('Social Studies', 'SOC'),
    ('Physical Education', 'PE');

    -- Every class studies every subject
INSERT INTO class_subjects (class_id, subject_id)
SELECT c.id, s.id FROM classes c CROSS JOIN subjects s;

-- Grading scale
INSERT INTO grades (letter, min_percentage, max_percentage, remark) VALUES
    ('A', 90.00, 100.00, 'Excellent'),
    ('B', 80.00,  89.99, 'Very Good'),
    ('C', 70.00,  79.99, 'Good'),
    ('D', 60.00,  69.99, 'Satisfactory'),
    ('E', 50.00,  59.99, 'Pass'),
    ('F',  0.00,  49.99, 'Fail');

-- Classrooms
INSERT INTO classrooms (name, building, capacity, room_type) VALUES
    ('Room 101', 'Main', 30, 'classroom'),
    ('Room 102', 'Main', 30, 'classroom'),
    ('Science Lab', 'Main', 25, 'lab');

-- =====================================================
-- Permissions and role mapping
-- =====================================================
INSERT INTO permissions (code, description) VALUES
    ('users:read',            'View user accounts'),
    ('users:create',          'Create user accounts'),
    ('users:update',          'Update user accounts'),
    ('users:delete',          'Deactivate or delete user accounts'),
    ('roles:manage',          'Manage roles and permissions'),
    ('students:read',         'View students'),
    ('students:create',       'Register students'),
    ('students:update',       'Update students'),
    ('students:delete',       'Deactivate students'),
    ('teachers:read',         'View teachers'),
    ('teachers:create',       'Register teachers'),
    ('teachers:update',       'Update teachers'),
    ('teachers:delete',       'Deactivate teachers'),
    ('staff:read',            'View staff'),
    ('staff:create',          'Register staff'),
    ('staff:update',          'Update staff'),
    ('staff:delete',          'Deactivate staff'),
    ('classes:read',          'View classes, sections and subjects'),
    ('classes:manage',        'Create and edit classes, sections and subjects'),
    ('schedules:read',        'View timetables'),
    ('schedules:manage',      'Create and edit timetables'),
    ('attendance:read',       'View attendance'),
    ('attendance:record',     'Record attendance'),
    ('assignments:read',      'View assignments'),
    ('assignments:manage',    'Create assignments and record marks'),
    ('exams:read',            'View examinations and results'),
    ('exams:manage',          'Create examinations'),
    ('marks:enter',           'Enter examination marks'),
    ('reportcards:read',      'View report cards'),
    ('reportcards:generate',  'Generate report cards'),
    ('announcements:read',    'View announcements'),
    ('announcements:manage',  'Create announcements'),
    ('dashboard:view',        'View the dashboard'),
    ('reports:view',          'View school reports');

-- Super admin: every permission
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.name = 'super_admin';

-- School admin: everything except managing roles
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p
WHERE r.name = 'school_admin' AND p.code <> 'roles:manage';

-- The other roles: explicit list
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM (VALUES
    ('principal', 'dashboard:view'),   ('principal', 'reports:view'),
    ('principal', 'students:read'),    ('principal', 'teachers:read'),
    ('principal', 'staff:read'),       ('principal', 'classes:read'),
    ('principal', 'schedules:read'),   ('principal', 'attendance:read'),
    ('principal', 'assignments:read'), ('principal', 'exams:read'),
    ('principal', 'reportcards:read'), ('principal', 'announcements:read'),

    ('teacher', 'dashboard:view'),     ('teacher', 'students:read'),
    ('teacher', 'classes:read'),       ('teacher', 'schedules:read'),
    ('teacher', 'attendance:read'),    ('teacher', 'attendance:record'),
    ('teacher', 'assignments:read'),   ('teacher', 'assignments:manage'),
    ('teacher', 'exams:read'),         ('teacher', 'marks:enter'),
    ('teacher', 'announcements:read'),

    ('registrar', 'dashboard:view'),   ('registrar', 'students:read'),
    ('registrar', 'students:create'),  ('registrar', 'students:update'),
    ('registrar', 'classes:read'),     ('registrar', 'announcements:read'),

    ('student', 'dashboard:view'),     ('student', 'attendance:read'),
    ('student', 'assignments:read'),   ('student', 'exams:read'),
    ('student', 'reportcards:read'),   ('student', 'schedules:read'),
    ('student', 'announcements:read'),

    ('parent', 'dashboard:view'),      ('parent', 'attendance:read'),
    ('parent', 'assignments:read'),    ('parent', 'exams:read'),
    ('parent', 'reportcards:read'),    ('parent', 'announcements:read')
) AS m(role_name, permission_code)
JOIN roles r       ON r.name = m.role_name
JOIN permissions p ON p.code = m.permission_code;