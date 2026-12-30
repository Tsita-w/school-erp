import api from './axiosClient';
import type {
  ApiResponse,
  AssignmentCreatePayload,
  AssignmentDetail,
  AssignmentListItem,
  AssignmentOption,
  AssignmentQuery,
  AssignmentUpdatePayload,
  PaginatedResponse,
  ResultsPayload,
} from '../types';

export const fetchAssignmentOptions = async () => {
  const res = await api.get<ApiResponse<AssignmentOption[]>>('/assignments/options');
  return res.data.data;
};

export const fetchAssignments = async (query: AssignmentQuery) => {
  const res = await api.get<PaginatedResponse<AssignmentListItem>>('/assignments', { params: query });
  return res.data;
};

export const fetchAssignment = async (id: string) => {
  const res = await api.get<ApiResponse<AssignmentDetail>>(`/assignments/${id}`);
  return res.data.data;
};

export const createAssignment = async (payload: AssignmentCreatePayload) => {
  const res = await api.post<ApiResponse<AssignmentDetail>>('/assignments', payload);
  return res.data.data;
};

export const updateAssignment = async (id: string, payload: AssignmentUpdatePayload) => {
  const res = await api.put<ApiResponse<AssignmentDetail>>(`/assignments/${id}`, payload);
  return res.data.data;
};

export const deleteAssignment = async (id: string) => {
  await api.delete(`/assignments/${id}`);
};

export const saveAssignmentResults = async (id: string, payload: ResultsPayload) => {
  await api.put(`/assignments/${id}/results`, payload);
};