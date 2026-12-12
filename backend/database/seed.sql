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