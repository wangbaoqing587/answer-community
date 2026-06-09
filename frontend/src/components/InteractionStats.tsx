import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/request';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AnswerIcon, CommentIcon, FavoriteIcon, MoreIcon, ViewIcon, VoteIcon } from './Icons';
import './InteractionStats.css';

interface StatItemProps {
  icon: ReactNode;
  count: number;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  title?: string;
}

export function StatItem({ icon, count, onClick, active, disabled, title }: StatItemProps) {
  const Tag = onClick ? 'button' : 'span';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      className={`stat-item ${onClick ? 'clickable' : ''} ${active ? 'active' : ''}`}
      onClick={onClick}
      disabled={disabled}
      title={title}
    >
      <span className="stat-icon">{icon}</span>
      <span className="stat-count">{count}</span>
    </Tag>
  );
}

interface VoteStatProps {
  votes: number;
  isVoted: boolean;
  onVote: () => Promise<{ voted: boolean; votes: number }>;
}

export function VoteStat({ votes, isVoted, onVote }: VoteStatProps) {
  const { isLoggedIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [count, setCount] = useState(votes);
  const [voted, setVoted] = useState(isVoted);
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }

    setLoading(true);
    try {
      const result = await onVote();
      setCount(result.votes);
      setVoted(result.voted);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <StatItem
      icon={<VoteIcon className="stat-svg" />}
      count={count}
      onClick={handleClick}
      active={voted}
      disabled={loading}
      title={voted ? '取消点赞' : '点赞'}
    />
  );
}

interface FavoriteStatProps {
  count: number;
  favorited?: boolean;
  onFavoriteClick?: () => void | Promise<void>;
}

function FavoriteStat({ count, favorited, onFavoriteClick }: FavoriteStatProps) {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    if (!onFavoriteClick) return;

    setLoading(true);
    try {
      await onFavoriteClick();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      className={`stat-item clickable vertical ${favorited ? 'favorited' : ''}`}
      onClick={handleClick}
      disabled={loading}
      title={favorited ? '取消收藏' : '收藏'}
    >
      <span className="stat-icon">
        <FavoriteIcon className="stat-svg" filled={favorited} />
      </span>
      <span className="stat-count">{count}</span>
    </button>
  );
}

interface MoreMenuProps {
  onEdit: () => void;
  onDelete: () => void;
  showEdit?: boolean;
}

function MoreMenu({ onEdit, onDelete, showEdit = true }: MoreMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  return (
    <div className="stat-more-menu" ref={menuRef}>
      <button
        type="button"
        className={`stat-item clickable icon-only ${open ? 'active' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        title="更多操作"
      >
        <span className="stat-icon">
          <MoreIcon className="stat-svg" />
        </span>
      </button>
      {open && (
        <div className="stat-more-dropdown">
          {showEdit && (
            <button
              type="button"
              className="stat-more-item"
              onClick={() => {
                setOpen(false);
                onEdit();
              }}
            >
              编辑
            </button>
          )}
          <button
            type="button"
            className="stat-more-item danger"
            onClick={() => {
              setOpen(false);
              onDelete();
            }}
          >
            删除
          </button>
        </div>
      )}
    </div>
  );
}

interface QuestionStatsProps {
  votes: number;
  isVoted: boolean;
  views: number;
  onVote: () => Promise<{ voted: boolean; votes: number }>;
  answersCount?: number;
  onAnswerClick?: () => void;
  favoritesCount?: number;
  favorited?: boolean;
  onFavoriteClick?: () => void | Promise<void>;
  isQuestionAuthor?: boolean;
  editing?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function QuestionStats({
  votes,
  isVoted,
  views,
  onVote,
  answersCount,
  onAnswerClick,
  favoritesCount,
  favorited,
  onFavoriteClick,
  isQuestionAuthor,
  editing,
  onEdit,
  onDelete,
}: QuestionStatsProps) {
  const { isLoggedIn } = useAuth();
  const navigate = useNavigate();

  function handleAnswerClick() {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    onAnswerClick?.();
  }

  return (
    <div className="interaction-stats">
      {answersCount !== undefined && onAnswerClick && (
        <StatItem
          icon={<AnswerIcon className="stat-svg" />}
          count={answersCount}
          onClick={handleAnswerClick}
          title="回答问题"
        />
      )}
      <VoteStat votes={votes} isVoted={isVoted} onVote={onVote} />
      {favoritesCount !== undefined && (
        <FavoriteStat
          count={favoritesCount}
          favorited={favorited}
          onFavoriteClick={onFavoriteClick}
        />
      )}
      <StatItem icon={<ViewIcon className="stat-svg" />} count={views} title="浏览量" />
      {isQuestionAuthor && onEdit && onDelete && (
        <MoreMenu onEdit={onEdit} onDelete={onDelete} showEdit={!editing} />
      )}
    </div>
  );
}

interface AnswerStatsProps {
  commentCount: number;
  votes: number;
  isVoted: boolean;
  commentActive?: boolean;
  onCommentClick: () => void;
  onVote: () => Promise<{ voted: boolean; votes: number }>;
  isOwner?: boolean;
  editing?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

export function AnswerStats({
  commentCount,
  votes,
  isVoted,
  commentActive,
  onCommentClick,
  onVote,
  isOwner,
  editing,
  onEdit,
  onDelete,
}: AnswerStatsProps) {
  return (
    <div className="interaction-stats">
      <StatItem
        icon={<CommentIcon className="stat-svg" />}
        count={commentCount}
        onClick={onCommentClick}
        active={commentActive}
        title="评论"
      />
      <VoteStat votes={votes} isVoted={isVoted} onVote={onVote} />
      {isOwner && onEdit && onDelete && (
        <MoreMenu onEdit={onEdit} onDelete={onDelete} showEdit={!editing} />
      )}
    </div>
  );
}
