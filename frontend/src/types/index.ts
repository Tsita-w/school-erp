export type RoleName =
  | 'super_admin'
  | 'school_admin'
  | 'principal'
  | 'teacher'
  | 'registrar'
  | 'student'
  | 'parent';

export interface AuthUser {
  id: string;
  email: string;
  role: RoleName;
  permissions: string[];
}

export interface LoginResult {
  token: string;
  user: { id: string; email: string; role: RoleName };
}

// Every successful API response has this shape
export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface CreatedUser {
  id: string;
  email: string;
  role: RoleName;
  is_active: boolean;
  created_at: string;
}

export type Gender = 'male' | 'female';
export type StudentStatus = 'active' | 'inactive' | 'graduated' | 'transferred';
export type Relationship = 'father' | 'mother' | 'guardian' | 'other';

export interface PageMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  meta: PageMeta;
}

export interface SectionOption {
  id: number;
  section_name: string;
  capacity: number;
  class_id: number;
  class_name: string;
}

export interface StudentListItem {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  gender: Gender;
  date_of_birth: string;
  status: StudentStatus;
  section_id: number | null;
  class_name: string | null;
  section_name: string | null;
}

export interface Guardian {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  email: string | null;
  relationship: Relationship;
  is_primary: boolean;
}

export interface StudentDetail extends StudentListItem {
  address: string | null;
  phone: string | null;
  enrollment_date: string;
  created_at: string;
  updated_at: string;
  guardians: Guardian[];
}

export interface GuardianPayload {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  relationship: Relationship;
}

export interface StudentPayload {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Gender;
  phone: string;
  address: string;
  sectionId: number | null;
  enrollmentDate: string | null;
}

export interface CreateStudentPayload extends StudentPayload {
  guardian: GuardianPayload | null;
}

export interface UpdateStudentPayload extends StudentPayload {
  status: StudentStatus;
}

export type EmployeeStatus = 'active' | 'inactive' | 'on_leave' | 'resigned';

export interface ListQuery {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface SubjectOption {
  id: number;
  name: string;
  code: string;
}

export interface TeacherListItem {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  gender: Gender;
  phone: string | null;
  qualification: string | null;
  status: EmployeeStatus;
  account_email: string | null;
  assignment_count: number;
}

export interface TeacherAssignment {
  id: number;
  section_id: number;
  subject_id: number;
  is_class_teacher: boolean;
  class_name: string;
  section_name: string;
  subject_name: string;
  subject_code: string;
}

export interface TeacherDetail {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  gender: Gender;
  date_of_birth: string | null;
  phone: string | null;
  address: string | null;
  qualification: string | null;
  hire_date: string;
  status: EmployeeStatus;
  account_email: string | null;
  assignments: TeacherAssignment[];
}

export interface TeacherPayload {
  firstName: string;
  lastName: string;
  gender: Gender;
  dateOfBirth: string | null;
  phone: string;
  address: string;
  qualification: string;
  hireDate: string | null;
}

export interface CreateTeacherPayload extends TeacherPayload {
  account: { email: string; password: string } | null;
}

export interface UpdateTeacherPayload extends TeacherPayload {
  status: EmployeeStatus;
}

export interface AssignmentPayload {
  sectionId: number;
  subjectId: number;
  isClassTeacher: boolean;
}

export interface StaffMember {
  id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  gender: Gender;
  job_title: string;
  department: string | null;
  responsibilities: string | null;
  phone: string | null;
  address: string | null;
  hire_date: string;
  status: EmployeeStatus;
}

export interface StaffPayload {
  firstName: string;
  lastName: string;
  gender: Gender;
  jobTitle: string;
  department: string;
  responsibilities: string;
  phone: string;
  address: string;
  hireDate: string | null;
}

export interface UpdateStaffPayload extends StaffPayload {
  status: EmployeeStatus;
}

export interface ClassListItem {
  id: number;
  name: string;
  level: number;
  description: string | null;
  section_count: number;
  student_count: number;
  subject_count: number;
}

export interface SectionSummary {
  id: number;
  name: string;
  capacity: number;
  student_count: number;
  class_teacher: string | null;
}

export interface ClassSubjectChoice {
  id: number;
  name: string;
  code: string;
  assigned: boolean;
}

export interface ClassDetail {
  id: number;
  name: string;
  level: number;
  description: string | null;
  sections: SectionSummary[];
  subjects: ClassSubjectChoice[];
}

export interface ClassPayload {
  name: string;
  level: number;
  description: string;
}

export interface SectionPayload {
  name: string;
  capacity: number;
}

export interface SubjectItem {
  id: number;
  name: string;
  code: string;
  description: string | null;
  is_active: boolean;
  class_count: number;
}

export interface SubjectPayload {
  name: string;
  code: string;
  description: string;
  isActive: boolean;
}

export type RoomType = 'classroom' | 'lab' | 'library' | 'gym' | 'hall';

export interface ClassroomItem {
  id: number;
  name: string;
  building: string | null;
  capacity: number;
  room_type: RoomType;
  is_active: boolean;
  lesson_count: number;
}

export interface ClassroomPayload {
  name: string;
  building: string;
  capacity: number;
  roomType: RoomType;
  isActive: boolean;
}

export interface TeacherOption {
  id: string;
  name: string;
}

export interface ScheduleEntry {
  id: number;
  section_id: number;
  subject_id: number;
  teacher_id: string;
  classroom_id: number;
  day_of_week: number;
  start_time: string;
  end_time: string;
  class_name: string;
  section_name: string;
  subject_name: string;
  subject_code: string;
  teacher_name: string;
  classroom_name: string;
}

export interface ScheduleOption {
  teacher_id: string;
  subject_id: number;
  teacher_name: string;
  subject_name: string;
}

export interface SchedulePayload {
  sectionId: number;
  subjectId: number;
  teacherId: number;
  classroomId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceSection {
  id: number;
  section_name: string;
  class_name: string;
  student_count: number;
}

export interface RosterStudent {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  status: AttendanceStatus | null;
  remarks: string | null;
}

export interface RosterPayload {
  sectionId: number;
  date: string;
  records: { studentId: number; status: AttendanceStatus; remarks: string }[];
}

export interface AttendanceRecord {
  id: string;
  attendance_date: string;
  status: AttendanceStatus;
  remarks: string | null;
  student_id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  class_name: string;
  section_name: string;
}

export interface RecordsQuery {
  sectionId?: string;
  studentId?: string;
  from?: string;
  to?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface AttendanceSummaryRow {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  class_name: string | null;
  section_name: string | null;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
  percentage: number | null;
}

export type SubmissionStatus = 'pending' | 'submitted' | 'late' | 'graded';

export interface AssignmentOption {
  section_id: number;
  subject_id: number;
  teacher_id: string;
  class_name: string;
  section_name: string;
  subject_name: string;
  teacher_name: string;
}

export interface AssignmentListItem {
  id: string;
  title: string;
  due_date: string;
  max_marks: string;
  section_id: number;
  subject_id: number;
  class_name: string;
  section_name: string;
  subject_name: string;
  teacher_name: string;
  student_count: number;
  submitted_count: number;
  graded_count: number;
}

export interface AssignmentResult {
  student_id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  status: SubmissionStatus;
  marks_obtained: string | null;
  feedback: string | null;
}

export interface AssignmentDetail {
  id: string;
  title: string;
  description: string | null;
  due_date: string;
  max_marks: string;
  section_id: number;
  subject_id: number;
  teacher_id: string;
  class_name: string;
  section_name: string;
  subject_name: string;
  teacher_name: string;
  created_at: string;
  results: AssignmentResult[];
}

export interface AssignmentQuery {
  sectionId?: string;
  subjectId?: string;
  when?: string;
  page?: number;
  limit?: number;
}

export interface AssignmentCreatePayload {
  sectionId: number;
  subjectId: number;
  title: string;
  description: string;
  dueDate: string;
  maxMarks: number;
}

export interface AssignmentUpdatePayload {
  title: string;
  description: string;
  dueDate: string;
  maxMarks: number;
}

export interface ResultsPayload {
  results: {
    studentId: number;
    status: 'pending' | 'submitted' | 'late';
    marks: number | null;
    feedback: string;
  }[];
}

export type ExamType = 'quiz' | 'midterm' | 'final';

export interface TermOption {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  year_name: string;
  is_current: boolean;
}

export interface GradeBand {
  id: number;
  letter: string;
  min_percentage: string;
  max_percentage: string;
  remark: string | null;
}

export interface ExamDetail {
  id: number;
  name: string;
  exam_type: ExamType;
  exam_date: string;
  start_time: string | null;
  duration_minutes: number | null;
  total_marks: string;
  pass_marks: string;
  term_id: number;
  class_id: number;
  subject_id: number;
  term_name: string;
  term_start: string;
  term_end: string;
  class_name: string;
  subject_name: string;
}

export interface ExamListItem extends ExamDetail {
  marks_count: number;
  student_count: number;
}

export interface ExamQuery {
  termId?: string;
  classId?: string;
  when?: string;
  page?: number;
  limit?: number;
}

export interface ExamPayload {
  termId: number;
  classId: number;
  subjectId: number;
  name: string;
  examType: ExamType;
  examDate: string;
  startTime: string | null;
  durationMinutes: number | null;
  totalMarks: number;
  passMarks: number;
}

export interface ExamUpdatePayload {
  name: string;
  examDate: string;
  startTime: string | null;
  durationMinutes: number | null;
  totalMarks: number;
  passMarks: number;
}

export interface MarksRosterStudent {
  id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  section_name: string;
  marks_obtained: string | null;
  is_absent: boolean;
  remarks: string | null;
}

export interface MarksPayload {
  marks: { studentId: number; marks: number | null; isAbsent: boolean; remarks: string }[];
}

export interface ExamResultRow {
  student_id: string;
  student_number: string;
  first_name: string;
  last_name: string;
  section_name: string;
  marks_obtained: string | null;
  is_absent: boolean;
  remarks: string | null;
  percentage: string | null;
  grade: string | null;
  passed: boolean | null;
  class_rank: number | null;
}

export interface ExamStats {
  entered: number;
  absent: number;
  average: number | null;
  highest: number | null;
  lowest: number | null;
  passed: number;
  passRate: number | null;
}

export interface ExamResults {
  exam: ExamDetail;
  results: ExamResultRow[];
  stats: ExamStats | null;
}

export interface PerformanceExam {
  id: number;
  name: string;
  exam_type: ExamType;
  exam_date: string;
  total_marks: string;
  pass_marks: string;
  subject_name: string;
  marks_obtained: string | null;
  is_absent: boolean;
  percentage: string | null;
  grade: string | null;
}

export interface Performance {
  student: {
    id: string;
    student_number: string;
    first_name: string;
    last_name: string;
    class_name: string;
    section_name: string;
  };
  term: { id: number; name: string };
  exams: PerformanceExam[];
  summary: {
    counted: number;
    obtained: number;
    possible: number;
    average: number | null;
    grade: string | null;
    passedCount: number;
  };
}