import type { Question, QuestionListResponse, RecommendedUser } from '../types';
import type { User } from '../types/user';
import request from './request';

export function getProfile() {
  return request.get<{ user: User }>('/users/me');
}

export function updateProfile(data: {
  username?: string;
  email?: string;
  avatar?: string | null;
}) {
  return request.put<{ message: string; user: User }>('/users/me', data);
}

export function changePassword(data: { oldPassword: string; newPassword: string }) {
  return request.put<{ message: string }>('/users/me/password', data);
}

export function getFavorites(params?: { page?: number; pageSize?: number }) {
  return request.get<QuestionListResponse>('/users/me/favorites', { params });
}

export function getFollowing() {
  return request.get<{ users: RecommendedUser[] }>('/users/me/following');
}

export function getFollowingQuestions() {
  return request.get<{ data: Question[] }>('/users/me/following/questions');
}

export function getRecommendedUsers() {
  return request.get<{ users: RecommendedUser[] }>('/users/recommended');
}

export function toggleFollow(userId: number) {
  return request.post<{ message: string; following: boolean }>(
    `/users/${userId}/follow`
  );
}

