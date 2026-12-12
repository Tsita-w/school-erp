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