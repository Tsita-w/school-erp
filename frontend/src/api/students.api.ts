import api from './axiosClient';
import type {
  ApiResponse,
  CreateStudentPayload,
  PaginatedResponse,
  StudentDetail,
  StudentListItem,
  UpdateStudentPayload,
} from '../types';

export interface StudentQuery {
  search?: string;
  status?: string;
  sectionId?: string;
  page?: number;
  limit?: number;
}

export const fetchStudents = async (query: StudentQuery) => {
  const res = await api.get<PaginatedResponse<StudentListItem>>('/students', { params: query });
  return res.data;
};

export const fetchStudent = async (id: string) => {
  const res = await api.get<ApiResponse<StudentDetail>>(`/students/${id}`);
  return res.data.data;
};

export const createStudent = async (payload: CreateStudentPayload) => {
  const res = await api.post<ApiResponse<StudentDetail>>('/students', payload);
  return res.data.data;
};

export const updateStudent = async (id: string, payload: UpdateStudentPayload) => {
  const res = await api.put<ApiResponse<StudentDetail>>(`/students/${id}`, payload);
  return res.data.data;
};

export const deactivateStudent = async (id: string) => {
  await api.delete(`/students/${id}`);
};