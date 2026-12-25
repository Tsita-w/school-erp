-- =====================================================
-- School ERP - Database Schema
-- Layer 1: Access Control
-- =====================================================

-- Development only: remove old tables so we can re-run this file.
-- (Order matters: children first, parents last.)

DROP TABLE IF EXISTS announcements CASCADE;
DROP TABLE IF EXISTS report_cards CASCADE;
DROP TABLE IF EXISTS examination_marks CASCADE;
DROP TABLE IF EXISTS examinations CASCADE;
DROP TABLE IF EXISTS assignment_submissions CASCADE;
DROP TABLE IF EXISTS assignments CASCADE;
DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS class_schedules CASCADE;
DROP TABLE IF EXISTS classrooms CASCADE;
DROP TABLE IF EXISTS teacher_assignments CASCADE;
DROP TABLE IF EXISTS class_subjects CASCADE;
DROP TABLE IF EXISTS grades CASCADE;
DROP TABLE IF EXISTS student_guardians CASCADE;
DROP TABLE IF EXISTS staff CASCADE;
DROP TABLE IF EXISTS teachers CASCADE;
DROP TABLE IF EXISTS guardians CASCADE;
DROP TABLE IF EXISTS students CASCADE;
DROP TABLE IF EXISTS sections CASCADE;
DROP TABLE IF EXISTS classes CASCADE;
DROP TABLE IF EXISTS subjects CASCADE;
DROP TABLE IF EXISTS terms CASCADE;
DROP TABLE IF EXISTS academic_years CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP SEQUENCE IF EXISTS student_number_seq;
DROP SEQUENCE IF EXISTS teacher_number_seq;
DROP SEQUENCE IF EXISTS staff_number_seq;
DROP FUNCTION IF EXISTS set_updated_at() CASCADE;

-- -----------------------------------------------------
-- Helper: automatically refresh updated_at on every UPDATE
-- -----------------------------------------------------
CREATE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- -----------------------------------------------------
-- ROLES
-- -----------------------------------------------------
CREATE TABLE roles (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(50)  NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- -----------------------------------------------------
-- USERS
-- -----------------------------------------------------
CREATE TABLE users (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role_id       INT          NOT NULL REFERENCES roles(id),
    is_active     BOOLEAN      NOT NULL DEFAULT TRUE,
    last_login_at TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    -- Basic email shape check (real validation also happens in the API)
    CONSTRAINT users_email_format CHECK (email LIKE '%_@_%.__%')
);

-- Emails are unique ignoring upper/lower case
CREATE UNIQUE INDEX idx_users_email_lower ON users (LOWER(email));
-- We often look up users by role
CREATE INDEX idx_users_role_id ON users (role_id);

CREATE TRIGGER trg_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------
-- PERMISSIONS
-- -----------------------------------------------------
CREATE TABLE permissions (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        VARCHAR(100) NOT NULL UNIQUE,   -- e.g. 'students:create'
    description VARCHAR(255)
);

-- -----------------------------------------------------
-- ROLE_PERMISSIONS (junction table, many-to-many)
-- -----------------------------------------------------
CREATE TABLE role_permissions (
    role_id       INT NOT NULL REFERENCES roles(id)       ON DELETE CASCADE,
    permission_id INT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX idx_role_permissions_permission_id ON role_permissions (permission_id);

-- =====================================================
-- Layer 2: Academic Structure
-- =====================================================

-- -----------------------------------------------------
-- ACADEMIC_YEARS
-- -----------------------------------------------------
CREATE TABLE academic_years (
    id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name       VARCHAR(20) NOT NULL UNIQUE,          -- '2026-2027'
    start_date DATE        NOT NULL,
    end_date   DATE        NOT NULL,
    is_current BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT academic_years_dates CHECK (end_date > start_date)
);

-- Only ONE academic year may be current (partial unique index)
CREATE UNIQUE INDEX idx_academic_years_one_current
    ON academic_years (is_current) WHERE is_current = TRUE;

-- -----------------------------------------------------
-- TERMS
-- -----------------------------------------------------
CREATE TABLE terms (
    id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    academic_year_id INT         NOT NULL REFERENCES academic_years(id) ON DELETE CASCADE,
    name             VARCHAR(50) NOT NULL,           -- 'Term 1'
    start_date       DATE        NOT NULL,
    end_date         DATE        NOT NULL,

    CONSTRAINT terms_dates CHECK (end_date > start_date),
    CONSTRAINT terms_unique_name_per_year UNIQUE (academic_year_id, name)
);

-- -----------------------------------------------------
-- CLASSES (grade levels)
-- -----------------------------------------------------
CREATE TABLE classes (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(50) NOT NULL UNIQUE,         -- 'Grade 5'
    level       INT         NOT NULL,                -- 5, used for sorting
    description VARCHAR(255)
);

-- -----------------------------------------------------
-- SECTIONS (a group of students inside a class, per year)
-- -----------------------------------------------------
CREATE TABLE sections (
    id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    class_id         INT         NOT NULL REFERENCES classes(id),
    academic_year_id INT         NOT NULL REFERENCES academic_years(id),
    name             VARCHAR(20) NOT NULL,           -- 'A'
    capacity         INT         NOT NULL DEFAULT 30 CHECK (capacity > 0),

    CONSTRAINT sections_unique UNIQUE (class_id, academic_year_id, name)
);

CREATE INDEX idx_sections_academic_year_id ON sections (academic_year_id);

-- -----------------------------------------------------
-- SUBJECTS
-- -----------------------------------------------------
CREATE TABLE subjects (
    id          INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,        -- 'Mathematics'
    code        VARCHAR(20)  NOT NULL UNIQUE,        -- 'MATH'
    description VARCHAR(255),
    is_active   BOOLEAN      NOT NULL DEFAULT TRUE
);

-- =====================================================
-- Layer 3: People
-- =====================================================

-- -----------------------------------------------------
-- STUDENTS
-- -----------------------------------------------------
CREATE SEQUENCE student_number_seq START 1;
CREATE TABLE students (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT UNIQUE REFERENCES users(id) ON DELETE SET NULL,   -- 1:1
    student_number  VARCHAR(30)  NOT NULL UNIQUE,    -- 'STU-0001'
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    date_of_birth   DATE         NOT NULL,
    gender          VARCHAR(10)  NOT NULL CHECK (gender IN ('male', 'female')),
    address         VARCHAR(255),
    phone           VARCHAR(30),
    section_id      INT REFERENCES sections(id) ON DELETE SET NULL,
    enrollment_date DATE         NOT NULL DEFAULT CURRENT_DATE,
    status          VARCHAR(20)  NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'inactive', 'graduated', 'transferred')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_students_section_id ON students (section_id);
CREATE INDEX idx_students_name       ON students (last_name, first_name);
CREATE INDEX idx_students_status     ON students (status);

CREATE TRIGGER trg_students_updated_at
BEFORE UPDATE ON students
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------
-- GUARDIANS
-- -----------------------------------------------------
CREATE TABLE guardians (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    BIGINT UNIQUE REFERENCES users(id) ON DELETE SET NULL,        -- 1:1
    first_name VARCHAR(100) NOT NULL,
    last_name  VARCHAR(100) NOT NULL,
    phone      VARCHAR(30)  NOT NULL,
    email      VARCHAR(255),
    address    VARCHAR(255),
    occupation VARCHAR(100),
    created_at TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_guardians_name ON guardians (last_name, first_name);

CREATE TRIGGER trg_guardians_updated_at
BEFORE UPDATE ON guardians
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------
-- STUDENT_GUARDIANS (junction table, many-to-many)
-- -----------------------------------------------------
CREATE TABLE student_guardians (
    student_id   BIGINT      NOT NULL REFERENCES students(id)  ON DELETE CASCADE,
    guardian_id  BIGINT      NOT NULL REFERENCES guardians(id) ON DELETE CASCADE,
    relationship VARCHAR(20) NOT NULL
                 CHECK (relationship IN ('father', 'mother', 'guardian', 'other')),
    is_primary   BOOLEAN     NOT NULL DEFAULT FALSE,
    PRIMARY KEY (student_id, guardian_id)
);

CREATE INDEX idx_student_guardians_guardian_id ON student_guardians (guardian_id);

-- Each student may have at most ONE primary contact
CREATE UNIQUE INDEX idx_student_guardians_one_primary
    ON student_guardians (student_id) WHERE is_primary = TRUE;

CREATE SEQUENCE teacher_number_seq START 1;
CREATE SEQUENCE staff_number_seq START 1;

-- -----------------------------------------------------
-- TEACHERS
-- -----------------------------------------------------
CREATE TABLE teachers (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id         BIGINT UNIQUE REFERENCES users(id) ON DELETE SET NULL,   -- 1:1
    employee_number VARCHAR(30)  NOT NULL UNIQUE,    -- 'TCH-0001'
    first_name      VARCHAR(100) NOT NULL,
    last_name       VARCHAR(100) NOT NULL,
    gender          VARCHAR(10)  NOT NULL CHECK (gender IN ('male', 'female')),
    date_of_birth   DATE,
    phone           VARCHAR(30),
    address         VARCHAR(255),
    qualification   VARCHAR(150),                    -- 'BSc Mathematics'
    hire_date       DATE         NOT NULL DEFAULT CURRENT_DATE,
    status          VARCHAR(20)  NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'inactive', 'on_leave', 'resigned')),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_teachers_name ON teachers (last_name, first_name);

CREATE TRIGGER trg_teachers_updated_at
BEFORE UPDATE ON teachers
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------
-- STAFF (non-teaching employees)
-- -----------------------------------------------------
CREATE TABLE staff (
    id               BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id          BIGINT UNIQUE REFERENCES users(id) ON DELETE SET NULL,  -- 1:1
    employee_number  VARCHAR(30)  NOT NULL UNIQUE,   -- 'STF-0001'
    first_name       VARCHAR(100) NOT NULL,
    last_name        VARCHAR(100) NOT NULL,
    gender           VARCHAR(10)  NOT NULL CHECK (gender IN ('male', 'female')),
    job_title        VARCHAR(100) NOT NULL,          -- 'Librarian'
    department       VARCHAR(100),
    responsibilities TEXT,
    phone            VARCHAR(30),
    address          VARCHAR(255),
    hire_date        DATE         NOT NULL DEFAULT CURRENT_DATE,
    status           VARCHAR(20)  NOT NULL DEFAULT 'active'
                     CHECK (status IN ('active', 'inactive', 'on_leave', 'resigned')),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_staff_name ON staff (last_name, first_name);

CREATE TRIGGER trg_staff_updated_at
BEFORE UPDATE ON staff
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- =====================================================
-- Layer 4: Teaching, Scheduling, Operations, Assessment
-- =====================================================

-- Needed for the "no overlapping lessons" exclusion constraints
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- -----------------------------------------------------
-- CLASS_SUBJECTS (which subjects each grade studies, M:N)
-- -----------------------------------------------------
CREATE TABLE class_subjects (
    class_id   INT NOT NULL REFERENCES classes(id)  ON DELETE CASCADE,
    subject_id INT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    PRIMARY KEY (class_id, subject_id)
);

CREATE INDEX idx_class_subjects_subject_id ON class_subjects (subject_id);

-- -----------------------------------------------------
-- TEACHER_ASSIGNMENTS (teacher teaches subject to section)
-- -----------------------------------------------------
CREATE TABLE teacher_assignments (
    id         INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    teacher_id BIGINT NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
    section_id INT    NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    subject_id INT    NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
    is_class_teacher BOOLEAN NOT NULL DEFAULT FALSE,  -- homeroom teacher

    -- A section has only one teacher per subject
    CONSTRAINT teacher_assignments_unique UNIQUE (section_id, subject_id)
);

CREATE INDEX idx_teacher_assignments_teacher_id ON teacher_assignments (teacher_id);

-- -----------------------------------------------------
-- CLASSROOMS
-- -----------------------------------------------------
CREATE TABLE classrooms (
    id        INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name      VARCHAR(50) NOT NULL UNIQUE,            -- 'Room 101'
    building  VARCHAR(50),
    capacity  INT         NOT NULL DEFAULT 30 CHECK (capacity > 0),
    room_type VARCHAR(20) NOT NULL DEFAULT 'classroom'
              CHECK (room_type IN ('classroom', 'lab', 'library', 'gym', 'hall')),
    is_active BOOLEAN     NOT NULL DEFAULT TRUE
);

-- -----------------------------------------------------
-- CLASS_SCHEDULES (weekly timetable)
-- day_of_week: 1 = Monday ... 7 = Sunday
-- -----------------------------------------------------
CREATE TABLE class_schedules (
    id           INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    section_id   INT    NOT NULL REFERENCES sections(id)   ON DELETE CASCADE,
    subject_id   INT    NOT NULL REFERENCES subjects(id),
    teacher_id   BIGINT NOT NULL REFERENCES teachers(id),
    classroom_id INT    NOT NULL REFERENCES classrooms(id),
    day_of_week  INT    NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    start_time   TIME   NOT NULL,
    end_time     TIME   NOT NULL,

    CONSTRAINT schedules_time_order CHECK (end_time > start_time),

    -- The same TEACHER cannot be in two lessons that overlap
    CONSTRAINT no_teacher_overlap EXCLUDE USING gist (
        teacher_id WITH =, day_of_week WITH =,
        (tsrange(TIMESTAMP '2000-01-01' + start_time,
                 TIMESTAMP '2000-01-01' + end_time)) WITH &&
    ),
    -- The same CLASSROOM cannot host two overlapping lessons
    CONSTRAINT no_room_overlap EXCLUDE USING gist (
        classroom_id WITH =, day_of_week WITH =,
        (tsrange(TIMESTAMP '2000-01-01' + start_time,
                 TIMESTAMP '2000-01-01' + end_time)) WITH &&
    ),
    -- The same SECTION cannot have two overlapping lessons
    CONSTRAINT no_section_overlap EXCLUDE USING gist (
        section_id WITH =, day_of_week WITH =,
        (tsrange(TIMESTAMP '2000-01-01' + start_time,
                 TIMESTAMP '2000-01-01' + end_time)) WITH &&
    )
);

-- -----------------------------------------------------
-- ATTENDANCE
-- -----------------------------------------------------
CREATE TABLE attendance (
    id              BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id      BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    section_id      INT    NOT NULL REFERENCES sections(id),
    attendance_date DATE   NOT NULL,
    status          VARCHAR(10) NOT NULL
                    CHECK (status IN ('present', 'absent', 'late', 'excused')),
    remarks         VARCHAR(255),
    recorded_by     BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- One record per student per day
    CONSTRAINT attendance_unique UNIQUE (student_id, attendance_date)
);

CREATE INDEX idx_attendance_section_date ON attendance (section_id, attendance_date);

-- -----------------------------------------------------
-- ASSIGNMENTS
-- -----------------------------------------------------
CREATE TABLE assignments (
    id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    section_id  INT    NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
    subject_id  INT    NOT NULL REFERENCES subjects(id),
    teacher_id  BIGINT NOT NULL REFERENCES teachers(id),
    title       VARCHAR(200) NOT NULL,
    description TEXT,
    due_date    TIMESTAMPTZ  NOT NULL,
    max_marks   NUMERIC(6,2) NOT NULL DEFAULT 100 CHECK (max_marks > 0),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_assignments_section_id ON assignments (section_id);
CREATE INDEX idx_assignments_teacher_id ON assignments (teacher_id);
CREATE INDEX idx_assignments_due_date   ON assignments (due_date);

CREATE TRIGGER trg_assignments_updated_at
BEFORE UPDATE ON assignments
FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- -----------------------------------------------------
-- ASSIGNMENT_SUBMISSIONS
-- -----------------------------------------------------
CREATE TABLE assignment_submissions (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    assignment_id  BIGINT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
    student_id     BIGINT NOT NULL REFERENCES students(id)    ON DELETE CASCADE,
    content        TEXT,
    status         VARCHAR(15) NOT NULL DEFAULT 'pending'
                   CHECK (status IN ('pending', 'submitted', 'late', 'graded')),
    submitted_at   TIMESTAMPTZ,
    marks_obtained NUMERIC(6,2) CHECK (marks_obtained >= 0),
    feedback       TEXT,
    graded_at      TIMESTAMPTZ,

    CONSTRAINT submissions_unique UNIQUE (assignment_id, student_id)
);

CREATE INDEX idx_submissions_student_id ON assignment_submissions (student_id);

-- -----------------------------------------------------
-- EXAMINATIONS
-- -----------------------------------------------------
CREATE TABLE examinations (
    id               INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    term_id          INT NOT NULL REFERENCES terms(id),
    class_id         INT NOT NULL REFERENCES classes(id),
    subject_id       INT NOT NULL REFERENCES subjects(id),
    name             VARCHAR(100) NOT NULL,           -- 'Grade 5 Math Midterm'
    exam_type        VARCHAR(15)  NOT NULL
                     CHECK (exam_type IN ('quiz', 'midterm', 'final')),
    exam_date        DATE NOT NULL,
    start_time       TIME,
    duration_minutes INT  CHECK (duration_minutes > 0),
    total_marks      NUMERIC(6,2) NOT NULL CHECK (total_marks > 0),
    pass_marks       NUMERIC(6,2) NOT NULL CHECK (pass_marks >= 0),
    created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

    CONSTRAINT exam_pass_le_total CHECK (pass_marks <= total_marks),
    CONSTRAINT exam_unique UNIQUE (term_id, class_id, subject_id, exam_type)
);

CREATE INDEX idx_examinations_exam_date ON examinations (exam_date);

-- -----------------------------------------------------
-- EXAMINATION_MARKS
-- -----------------------------------------------------
CREATE TABLE examination_marks (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    examination_id INT    NOT NULL REFERENCES examinations(id) ON DELETE CASCADE,
    student_id     BIGINT NOT NULL REFERENCES students(id)    ON DELETE CASCADE,
    marks_obtained NUMERIC(6,2) CHECK (marks_obtained >= 0),
    is_absent      BOOLEAN NOT NULL DEFAULT FALSE,
    remarks        VARCHAR(255),
    entered_by     BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT exam_marks_unique UNIQUE (examination_id, student_id)
);

CREATE INDEX idx_exam_marks_student_id ON examination_marks (student_id);

-- -----------------------------------------------------
-- GRADES (percentage range -> letter)
-- -----------------------------------------------------
CREATE TABLE grades (
    id             INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    letter         VARCHAR(2)    NOT NULL UNIQUE,     -- 'A'
    min_percentage NUMERIC(5,2)  NOT NULL CHECK (min_percentage >= 0),
    max_percentage NUMERIC(5,2)  NOT NULL CHECK (max_percentage <= 100),
    remark         VARCHAR(50),                       -- 'Excellent'

    CONSTRAINT grades_range CHECK (min_percentage <= max_percentage),
    -- Two grades cannot cover the same percentage
    CONSTRAINT grades_no_overlap EXCLUDE USING gist (
        (numrange(min_percentage, max_percentage, '[]')) WITH &&
    )
);

-- -----------------------------------------------------
-- REPORT_CARDS (a saved snapshot of a student's term result)
-- -----------------------------------------------------
CREATE TABLE report_cards (
    id                    BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    student_id            BIGINT NOT NULL REFERENCES students(id) ON DELETE CASCADE,
    term_id               INT    NOT NULL REFERENCES terms(id),
    total_marks           NUMERIC(8,2) NOT NULL,
    marks_obtained        NUMERIC(8,2) NOT NULL,
    average_percentage    NUMERIC(5,2) NOT NULL CHECK (average_percentage BETWEEN 0 AND 100),
    grade_id              INT REFERENCES grades(id),
    attendance_percentage NUMERIC(5,2) CHECK (attendance_percentage BETWEEN 0 AND 100),
    class_rank            INT CHECK (class_rank > 0),
    teacher_remarks       TEXT,
    principal_remarks     TEXT,
    status                VARCHAR(15) NOT NULL DEFAULT 'draft'
                          CHECK (status IN ('draft', 'published')),
    generated_by          BIGINT REFERENCES users(id) ON DELETE SET NULL,
    generated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT report_cards_unique UNIQUE (student_id, term_id)
);

CREATE INDEX idx_report_cards_term_id ON report_cards (term_id);

-- -----------------------------------------------------
-- ANNOUNCEMENTS
-- -----------------------------------------------------
CREATE TABLE announcements (
    id         BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title      VARCHAR(200) NOT NULL,
    body       TEXT         NOT NULL,
    audience   VARCHAR(15)  NOT NULL DEFAULT 'all'
               CHECK (audience IN ('all', 'staff', 'teachers', 'students', 'parents')),
    priority   VARCHAR(10)  NOT NULL DEFAULT 'normal'
               CHECK (priority IN ('low', 'normal', 'high')),
    created_by BIGINT REFERENCES users(id) ON DELETE SET NULL,
    published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expires_at   TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT announcements_expiry CHECK (expires_at IS NULL OR expires_at > published_at)
);

CREATE INDEX idx_announcements_published_at ON announcements (published_at DESC);