import api from './axiosClient';
import type { ApiResponse, AuthUser, CreatedUser, LoginResult } from '../types';

export const loginRequest = async (email: string, password: string) => {
  const res = await api.post<ApiResponse<LoginResult>>('/auth/login', { email, password });
  return res.data.data;
};

export const fetchMe = async () => {
  const res = await api.get<ApiResponse<AuthUser>>('/auth/me');
  return res.data.data;
};

export const registerUser = async (payload: { email: string; password: string; roleId: number }) => {
  const res = await api.post<ApiResponse<CreatedUser>>('/auth/register', payload);
  return res.data.data;
};