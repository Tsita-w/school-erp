import api from './axiosClient';
import type {
  ApiResponse,
  ClassDetail,
  ClassListItem,
  ClassPayload,
  SectionPayload,
} from '../types';

export const fetchClasses = async () => {
  const res = await api.get<ApiResponse<ClassListItem[]>>('/classes');
  return res.data.data;
};

export const fetchClass = async (id: number | string) => {
  const res = await api.get<ApiResponse<ClassDetail>>(`/classes/${id}`);
  return res.data.data;
};

export const createClass = async (payload: ClassPayload) => {
  const res = await api.post<ApiResponse<ClassDetail>>('/classes', payload);
  return res.data.data;
};

export const updateClass = async (id: number | string, payload: ClassPayload) => {
  const res = await api.put<ApiResponse<ClassDetail>>(`/classes/${id}`, payload);
  return res.data.data;
};

export const deleteClass = async (id: number | string) => {
  await api.delete(`/classes/${id}`);
};

export const updateClassSubjects = async (id: number | string, subjectIds: number[]) => {
  const res = await api.put<ApiResponse<ClassDetail>>(`/classes/${id}/subjects`, { subjectIds });
  return res.data.data;
};

export const createSection = async (classId: number | string, payload: SectionPayload) => {
  await api.post(`/classes/${classId}/sections`, payload);
};

export const updateSection = async (id: number | string, payload: SectionPayload) => {
  await api.put(`/sections/${id}`, payload);
};

export const deleteSection = async (id: number | string) => {
  await api.delete(`/sections/${id}`);
};