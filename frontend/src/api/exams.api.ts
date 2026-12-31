import api from './axiosClient';
import type {
  ApiResponse,
  ExamDetail,
  ExamListItem,
  ExamPayload,
  ExamQuery,
  ExamResults,
  ExamUpdatePayload,
  GradeBand,
  MarksPayload,
  MarksRosterStudent,
  PaginatedResponse,
  Performance,
  TermOption,
} from '../types';

export const fetchTerms = async () => {
  const res = await api.get<ApiResponse<TermOption[]>>('/exams/terms');
  return res.data.data;
};

export const fetchGrades = async () => {
  const res = await api.get<ApiResponse<GradeBand[]>>('/exams/grades');
  return res.data.data;
};

export const fetchExams = async (query: ExamQuery) => {
  const res = await api.get<PaginatedResponse<ExamListItem>>('/exams', { params: query });
  return res.data;
};

export const fetchExam = async (id: string) => {
  const res = await api.get<ApiResponse<ExamDetail>>(`/exams/${id}`);
  return res.data.data;
};

export const createExam = async (payload: ExamPayload) => {
  const res = await api.post<ApiResponse<ExamDetail>>('/exams', payload);
  return res.data.data;
};

export const updateExam = async (id: number | string, payload: ExamUpdatePayload) => {
  const res = await api.put<ApiResponse<ExamDetail>>(`/exams/${id}`, payload);
  return res.data.data;
};

export const deleteExam = async (id: number | string) => {
  await api.delete(`/exams/${id}`);
};

export const fetchMarksRoster = async (id: string) => {
  const res = await api.get<ApiResponse<MarksRosterStudent[]>>(`/exams/${id}/marks`);
  return res.data.data;
};

export const saveMarks = async (id: string, payload: MarksPayload) => {
  await api.put(`/exams/${id}/marks`, payload);
};

export const fetchExamResults = async (id: string) => {
  const res = await api.get<ApiResponse<ExamResults>>(`/exams/${id}/results`);
  return res.data.data;
};

export const fetchPerformance = async (termId: string, studentId?: string) => {
  const res = await api.get<ApiResponse<Performance>>('/exams/performance', {
    params: { termId, studentId },
  });
  return res.data.data;
};