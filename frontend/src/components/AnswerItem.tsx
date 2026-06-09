import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  acceptAnswer,
  deleteAnswer,
  updateAnswer,
  voteAnswer,
} from '../api/questions';
import { getErrorMessage } from '../api/request';
import type { Answer } from '../types';
import { formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import MarkdownContent from './MarkdownContent';
import Avatar from './Avatar';
import CommentSection from './CommentSection';
import { AnswerStats } from './InteractionStats';
import './AnswerItem.css';

interface AnswerItemProps {
  answer: Answer;
  questionId: number;
  isQuestionAuthor: boolean;
  onAccepted?: (answer: Answer) => void;
  onDeleted?: () => void;
  onUpdated?: (answer: Answer) => void;
}

export default function AnswerItem({
  answer,
  questionId,
  isQuestionAuthor,
  onAccepted,
  onDeleted,
  onUpdated,
}: AnswerItemProps) {
  const { user, isLoggedIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [accepted, setAccepted] = useState(answer.is_accepted);
  const [accepting, setAccepting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(answer.content);
  const [content, setContent] = useState(answer.content);
  const [commentExpanded, setCommentExpanded] = useState(false);
  const [commentCount, setCommentCount] = useState(answer.comments_count ?? 0);

  const isOwner = user?.id === answer.author.id;

  async function handleAccept() {
    if (!confirm('确定采纳这个回答？')) return;
    setAccepting(true);
    try {
      const { data } = await acceptAnswer(questionId, answer.id);
      setAccepted(true);
      onAccepted?.(data.answer);
      showToast('答案已采纳', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setAccepting(false);
    }
  }

  async function handleSaveEdit() {
    try {
      const { data } = await updateAnswer(questionId, answer.id, editContent);
      setContent(data.answer.content);
      setEditing(false);
      onUpdated?.(data.answer);
      showToast('回答已更新', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  async function handleDelete() {
    if (!confirm('确定删除这条回答？')) return;
    try {
      await deleteAnswer(questionId, answer.id);
      onDeleted?.();
      showToast('回答已删除', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  function handleCommentClick() {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    setCommentExpanded((prev) => !prev);
  }

  return (
    <div className={`answer-item ${accepted ? 'accepted' : ''}`}>
      <div className="answer-body">
        {accepted ? (
          <span className="accepted-badge">✓ 已采纳</span>
        ) : (
          isQuestionAuthor && (
            <button
              type="button"
              className="accept-btn"
              onClick={handleAccept}
              disabled={accepting}
            >
              采纳
            </button>
          )
        )}

        {editing ? (
          <div className="edit-area">
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              rows={5}
            />
            <div className="edit-actions">
              <button type="button" onClick={handleSaveEdit}>保存</button>
              <button type="button" onClick={() => setEditing(false)}>取消</button>
            </div>
          </div>
        ) : (
          <MarkdownContent content={content} className="answer-content" />
        )}

        <div className="answer-footer">
          <div className="answer-author">
            <Avatar username={answer.author.username} avatar={answer.author.avatar} size="sm" />
            <span>{answer.author.username}</span>
            <span className="dot">·</span>
            <span>{formatDate(answer.created_at)}</span>
          </div>

          <AnswerStats
            commentCount={commentCount}
            votes={answer.votes}
            isVoted={answer.is_voted}
            commentActive={commentExpanded}
            onCommentClick={handleCommentClick}
            onVote={async () => {
              const { data } = await voteAnswer(questionId, answer.id);
              return { voted: data.voted, votes: data.votes };
            }}
            isOwner={isOwner}
            editing={editing}
            onEdit={() => setEditing(true)}
            onDelete={handleDelete}
          />
        </div>

        <CommentSection
          questionId={questionId}
          answerId={answer.id}
          expanded={commentExpanded}
          onCommentCountChange={setCommentCount}
        />
      </div>
    </div>
  );
}
