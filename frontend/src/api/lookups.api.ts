import api from './axiosClient';
import type { ApiResponse, SectionOption, SubjectOption } from '../types';

export const fetchSections = async () => {
  const res = await api.get<ApiResponse<SectionOption[]>>('/lookups/sections');
  return res.data.data;
};

export const fetchSubjects = async () => {
  const res = await api.get<ApiResponse<SubjectOption[]>>('/lookups/subjects');
  return res.data.data;
};