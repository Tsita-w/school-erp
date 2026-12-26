import api from './axiosClient';
import type { ApiResponse, SubjectItem, SubjectPayload } from '../types';

export const fetchAllSubjects = async () => {
  const res = await api.get<ApiResponse<SubjectItem[]>>('/subjects');
  return res.data.data;
};

export const createSubject = async (payload: SubjectPayload) => {
  const res = await api.post<ApiResponse<SubjectItem>>('/subjects', payload);
  return res.data.data;
};

export const updateSubject = async (id: number | string, payload: SubjectPayload) => {
  const res = await api.put<ApiResponse<SubjectItem>>(`/subjects/${id}`, payload);
  return res.data.data;
};

export const deactivateSubject = async (id: number | string) => {
  await api.delete(`/subjects/${id}`);
};