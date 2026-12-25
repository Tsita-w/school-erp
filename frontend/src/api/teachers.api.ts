import api from './axiosClient';
import type {
  ApiResponse,
  AssignmentPayload,
  CreateTeacherPayload,
  ListQuery,
  PaginatedResponse,
  TeacherAssignment,
  TeacherDetail,
  TeacherListItem,
  UpdateTeacherPayload,
} from '../types';

export const fetchTeachers = async (query: ListQuery) => {
  const res = await api.get<PaginatedResponse<TeacherListItem>>('/teachers', { params: query });
  return res.data;
};

export const fetchTeacher = async (id: string) => {
  const res = await api.get<ApiResponse<TeacherDetail>>(`/teachers/${id}`);
  return res.data.data;
};

export const createTeacher = async (payload: CreateTeacherPayload) => {
  const res = await api.post<ApiResponse<TeacherDetail>>('/teachers', payload);
  return res.data.data;
};

export const updateTeacher = async (id: string, payload: UpdateTeacherPayload) => {
  const res = await api.put<ApiResponse<TeacherDetail>>(`/teachers/${id}`, payload);
  return res.data.data;
};

export const deactivateTeacher = async (id: string) => {
  await api.delete(`/teachers/${id}`);
};

export const addTeacherAssignment = async (id: string, payload: AssignmentPayload) => {
  const res = await api.post<ApiResponse<TeacherAssignment[]>>(`/teachers/${id}/assignments`, payload);
  return res.data.data;
};

export const removeTeacherAssignment = async (id: string, assignmentId: number) => {
  await api.delete(`/teachers/${id}/assignments/${assignmentId}`);
};