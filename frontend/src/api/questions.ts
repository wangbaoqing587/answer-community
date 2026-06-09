import type {
  Answer,
  Comment,
  Question,
  QuestionDetailResponse,
  QuestionListResponse,
  QuestionSort,
  VoteResponse,
} from '../types';
import request from './request';

interface QuestionListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  tag?: string;
  sort?: QuestionSort;
}

export function getQuestions(params: QuestionListParams = {}) {
  return request.get<QuestionListResponse>('/questions', { params });
}

export function getQuestion(id: number) {
  return request.get<QuestionDetailResponse>(`/questions/${id}`);
}

export function createQuestion(data: { title: string; content: string; tags: string[] }) {
  return request.post<{ message: string; question: Question }>('/questions', data);
}

export function updateQuestion(
  id: number,
  data: { title?: string; content?: string; tags?: string[] }
) {
  return request.put<{ message: string; question: Question }>(`/questions/${id}`, data);
}

export function deleteQuestion(id: number) {
  return request.delete<{ message: string }>(`/questions/${id}`);
}

export function toggleFavorite(id: number) {
  return request.post<{ message: string; favorited: boolean; favorites_count: number }>(
    `/questions/${id}/favorite`
  );
}

export function getPopularTags() {
  return request.get<{ tags: { tag: string; count: number }[] }>(
    '/questions/tags/popular'
  );
}

export function voteQuestion(id: number) {
  return request.post<VoteResponse>(`/questions/${id}/vote`);
}

export function createAnswer(questionId: number, content: string) {
  return request.post<{ message: string; answer: Answer }>(
    `/questions/${questionId}/answers`,
    { content }
  );
}

export function updateAnswer(questionId: number, answerId: number, content: string) {
  return request.put<{ message: string; answer: Answer }>(
    `/questions/${questionId}/answers/${answerId}`,
    { content }
  );
}

export function deleteAnswer(questionId: number, answerId: number) {
  return request.delete<{ message: string }>(
    `/questions/${questionId}/answers/${answerId}`
  );
}

export function voteAnswer(questionId: number, answerId: number) {
  return request.post<VoteResponse>(
    `/questions/${questionId}/answers/${answerId}/vote`
  );
}

export function acceptAnswer(questionId: number, answerId: number) {
  return request.post<{ message: string; answer: Answer }>(
    `/questions/${questionId}/answers/${answerId}/accept`
  );
}

export function getComments(questionId: number, answerId: number) {
  return request.get<{ comments: Comment[] }>(
    `/questions/${questionId}/answers/${answerId}/comments`
  );
}

export function createComment(questionId: number, answerId: number, content: string) {
  return request.post<{ message: string; comment: Comment }>(
    `/questions/${questionId}/answers/${answerId}/comments`,
    { content }
  );
}

export function deleteComment(questionId: number, answerId: number, commentId: number) {
  return request.delete<{ message: string }>(
    `/questions/${questionId}/answers/${answerId}/comments/${commentId}`
  );
}
