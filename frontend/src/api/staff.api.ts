import api from './axiosClient';
import type {
  ApiResponse,
  ListQuery,
  PaginatedResponse,
  StaffMember,
  StaffPayload,
  UpdateStaffPayload,
} from '../types';

export const fetchStaff = async (query: ListQuery) => {
  const res = await api.get<PaginatedResponse<StaffMember>>('/staff', { params: query });
  return res.data;
};

export const fetchStaffMember = async (id: string) => {
  const res = await api.get<ApiResponse<StaffMember>>(`/staff/${id}`);
  return res.data.data;
};

export const createStaff = async (payload: StaffPayload) => {
  const res = await api.post<ApiResponse<StaffMember>>('/staff', payload);
  return res.data.data;
};

export const updateStaff = async (id: string, payload: UpdateStaffPayload) => {
  const res = await api.put<ApiResponse<StaffMember>>(`/staff/${id}`, payload);
  return res.data.data;
};

export const deactivateStaff = async (id: string) => {
  await api.delete(`/staff/${id}`);
};