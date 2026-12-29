import api from './axiosClient';
import type {
  ApiResponse,
  AttendanceRecord,
  AttendanceSection,
  AttendanceSummaryRow,
  PaginatedResponse,
  RecordsQuery,
  RosterPayload,
  RosterStudent,
} from '../types';

export const fetchAttendanceSections = async () => {
  const res = await api.get<ApiResponse<AttendanceSection[]>>('/attendance/sections');
  return res.data.data;
};

export const fetchRoster = async (sectionId: string, date: string) => {
  const res = await api.get<ApiResponse<RosterStudent[]>>('/attendance/roster', {
    params: { sectionId, date },
  });
  return res.data.data;
};

export const saveRoster = async (payload: RosterPayload) => {
  await api.post('/attendance/roster', payload);
};

export const fetchRecords = async (query: RecordsQuery) => {
  const res = await api.get<PaginatedResponse<AttendanceRecord>>('/attendance/records', { params: query });
  return res.data;
};

export const fetchSectionSummary = async (sectionId: string, from: string, to: string) => {
  const res = await api.get<ApiResponse<AttendanceSummaryRow[]>>('/attendance/summary', {
    params: { sectionId, from, to },
  });
  return res.data.data;
};

export const fetchMySummary = async (from: string, to: string) => {
  const res = await api.get<ApiResponse<AttendanceSummaryRow[]>>('/attendance/my-summary', {
    params: { from, to },
  });
  return res.data.data;
};