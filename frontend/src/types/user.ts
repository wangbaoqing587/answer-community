export interface User {
  id: number;
  username: string;
  email: string;
  avatar: string | null;
  points: number;
  created_at: string;
  questions_count?: number;
  answers_count?: number;
}
