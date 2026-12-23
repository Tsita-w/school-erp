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