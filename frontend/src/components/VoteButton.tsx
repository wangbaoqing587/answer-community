import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/request';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import './VoteButton.css';

interface VoteButtonProps {
  votes: number;
  isVoted: boolean;
  onVote: () => Promise<{ voted: boolean; votes: number }>;
  size?: 'sm' | 'md';
}

export default function VoteButton({ votes, isVoted, onVote, size = 'md' }: VoteButtonProps) {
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
    <button
      type="button"
      className={`vote-btn vote-btn-${size} ${voted ? 'voted' : ''}`}
      onClick={handleClick}
      disabled={loading}
      title={voted ? '取消点赞' : '点赞'}
    >
      <span className="vote-icon">▲</span>
      <span className="vote-count">{count}</span>
    </button>
  );
}
