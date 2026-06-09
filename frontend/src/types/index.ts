export interface Author {
  id: number;
  username: string;
  avatar: string | null;
}

export interface Question {
  id: number;
  title: string;
  content: string;
  tags: string[];
  author: Author;
  views: number;
  answers_count: number;
  votes: number;
  favorites_count: number;
  is_solved: boolean;
  is_voted: boolean;
  is_favorited?: boolean;
  featured_answer?: Answer | null;
  created_at: string;
  updated_at: string;
}

export interface PopularTag {
  tag: string;
  count: number;
}

export interface RecommendedUser {
  id: number;
  username: string;
  avatar: string | null;
  points: number;
}

export interface Answer {
  id: number;
  content: string;
  question_id: number;
  author: Author;
  votes: number;
  comments_count: number;
  is_accepted: boolean;
  is_voted: boolean;
  created_at: string;
  updated_at: string;
}

export interface Comment {
  id: number;
  content: string;
  answer_id: number;
  author: Author;
  created_at: string;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface QuestionListResponse {
  data: Question[];
  pagination: Pagination;
}

export interface QuestionDetailResponse {
  question: Question;
  answers: Answer[];
}

export interface VoteResponse {
  message: string;
  voted: boolean;
  votes: number;
}

export type QuestionSort = 'latest' | 'hot' | 'unsolved';

export type SidebarTab = 'featured' | 'hot' | 'unsolved' | 'topics' | 'favorites' | 'following';
