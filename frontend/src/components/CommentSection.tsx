import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  createComment,
  deleteComment,
  getComments,
} from '../api/questions';
import { getErrorMessage } from '../api/request';
import type { Comment } from '../types';
import { formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from './Avatar';
import './CommentSection.css';

interface CommentSectionProps {
  questionId: number;
  answerId: number;
  expanded: boolean;
  onCommentCountChange?: (count: number) => void;
}

export default function CommentSection({
  questionId,
  answerId,
  expanded,
  onCommentCountChange,
}: CommentSectionProps) {
  const { isLoggedIn, user } = useAuth();
  const { showToast } = useToast();
  const [comments, setComments] = useState<Comment[]>([]);
  const [content, setContent] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (expanded && !loaded) {
      loadComments();
    }
  }, [expanded, loaded, questionId, answerId]);

  useEffect(() => {
    if (expanded) {
      inputRef.current?.focus();
    }
  }, [expanded]);

  async function loadComments() {
    setLoading(true);
    try {
      const { data } = await getComments(questionId, answerId);
      setComments(data.comments);
      onCommentCountChange?.(data.comments.length);
      setLoaded(true);
    } catch {
      setComments([]);
      setLoaded(true);
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;

    setSubmitting(true);
    try {
      const { data } = await createComment(questionId, answerId, content.trim());
      setComments((prev) => {
        const next = [...prev, data.comment];
        onCommentCountChange?.(next.length);
        return next;
      });
      setContent('');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(commentId: number) {
    if (!confirm('确定删除这条评论？')) return;
    try {
      await deleteComment(questionId, answerId, commentId);
      setComments((prev) => {
        const next = prev.filter((c) => c.id !== commentId);
        onCommentCountChange?.(next.length);
        return next;
      });
      showToast('评论已删除', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  if (!expanded) return null;

  return (
    <div className="comment-section">
      <div className="comment-body">
        {loading ? (
          <p className="comment-hint">加载中...</p>
        ) : (
          <div className="comment-list">
            {comments.map((comment) => (
              <div key={comment.id} className="comment-item">
                <Avatar
                  username={comment.author.username}
                  avatar={comment.author.avatar}
                  size="sm"
                />
                <div className="comment-content">
                  <div className="comment-meta">
                    <span className="comment-author">{comment.author.username}</span>
                    <span>{formatDate(comment.created_at)}</span>
                    {user?.id === comment.author.id && (
                      <button
                        type="button"
                        className="comment-delete"
                        onClick={() => handleDelete(comment.id)}
                      >
                        删除
                      </button>
                    )}
                  </div>
                  <p>{comment.content}</p>
                </div>
              </div>
            ))}
            {!comments.length && <p className="comment-hint">暂无评论</p>}
          </div>
        )}

        {isLoggedIn ? (
          <form className="comment-form" onSubmit={handleSubmit}>
            <input
              ref={inputRef}
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="写下你的评论..."
            />
            <button type="submit" disabled={submitting || !content.trim()}>
              发送
            </button>
          </form>
        ) : (
          <p className="comment-hint">登录后可评论</p>
        )}
      </div>
    </div>
  );
}
