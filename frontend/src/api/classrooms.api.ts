import api from './axiosClient';
import type { ApiResponse, ClassroomItem, ClassroomPayload } from '../types';

export const fetchClassrooms = async () => {
  const res = await api.get<ApiResponse<ClassroomItem[]>>('/classrooms');
  return res.data.data;
};

export const createClassroom = async (payload: ClassroomPayload) => {
  const res = await api.post<ApiResponse<ClassroomItem>>('/classrooms', payload);
  return res.data.data;
};

export const updateClassroom = async (id: number | string, payload: ClassroomPayload) => {
  const res = await api.put<ApiResponse<ClassroomItem>>(`/classrooms/${id}`, payload);
  return res.data.data;
};

export const deactivateClassroom = async (id: number | string) => {
  await api.delete(`/classrooms/${id}`);
};