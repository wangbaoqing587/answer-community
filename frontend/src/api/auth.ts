import type { User } from '../types/user';
import request from './request';

interface LoginParams {
  username: string;
  password: string;
}

interface RegisterParams {
  username: string;
  email: string;
  password: string;
}

interface LoginResponse {
  token: string;
  user: User;
}

export function login(data: LoginParams) {
  return request.post<LoginResponse>('/auth/login', data);
}

export function register(data: RegisterParams) {
  return request.post<{ message: string }>('/auth/register', data);
}
