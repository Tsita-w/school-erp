import api from './axiosClient';
import type { ApiResponse, SectionOption } from '../types';

export const fetchSections = async () => {
  const res = await api.get<ApiResponse<SectionOption[]>>('/lookups/sections');
  return res.data.data;
};