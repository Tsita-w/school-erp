import api from './axiosClient';
import type { ApiResponse, SchedulePayload, ScheduleEntry, ScheduleOption } from '../types';

export interface ScheduleQuery {
  sectionId?: string;
  teacherId?: string;
  classroomId?: string;
}

export const fetchSchedules = async (query: ScheduleQuery) => {
  const res = await api.get<ApiResponse<ScheduleEntry[]>>('/schedules', { params: query });
  return res.data.data;
};

export const fetchScheduleOptions = async (sectionId: string) => {
  const res = await api.get<ApiResponse<ScheduleOption[]>>('/schedules/options', {
    params: { sectionId },
  });
  return res.data.data;
};

export const createSchedule = async (payload: SchedulePayload) => {
  await api.post('/schedules', payload);
};

export const updateSchedule = async (id: number, payload: SchedulePayload) => {
  await api.put(`/schedules/${id}`, payload);
};

export const deleteSchedule = async (id: number) => {
  await api.delete(`/schedules/${id}`);
};