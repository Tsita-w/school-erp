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