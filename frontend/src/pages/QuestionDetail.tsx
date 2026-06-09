import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  createAnswer,
  deleteQuestion,
  getQuestion,
  toggleFavorite,
  updateQuestion,
  voteQuestion,
} from '../api/questions';
import { getErrorMessage } from '../api/request';
import AnswerItem from '../components/AnswerItem';
import Avatar from '../components/Avatar';
import MarkdownContent from '../components/MarkdownContent';
import TagList from '../components/TagList';
import { QuestionStats } from '../components/InteractionStats';
import type { Answer, Question } from '../types';
import { formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import './QuestionDetail.css';

export default function QuestionDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isLoggedIn, user } = useAuth();
  const { showToast } = useToast();

  const [question, setQuestion] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [answerContent, setAnswerContent] = useState('');
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [favorited, setFavorited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const answerFormRef = useRef<HTMLTextAreaElement>(null);

  const questionId = Number(id);

  const loadDetail = useCallback(async () => {
    if (!questionId) return;
    setLoading(true);
    setError('');
    try {
      const { data } = await getQuestion(questionId);
      setQuestion(data.question);
      setAnswers(data.answers);
      setFavorited(data.question.is_favorited ?? false);
      setEditTitle(data.question.title);
      setEditContent(data.question.content);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [questionId]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  useEffect(() => {
    if (window.location.hash === '#answer-form' && answerFormRef.current) {
      answerFormRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      answerFormRef.current.focus();
    }
  }, [loading, question]);

  async function handleSubmitAnswer(e: FormEvent) {
    e.preventDefault();
    if (!answerContent.trim()) return;

    setSubmitting(true);
    try {
      const { data } = await createAnswer(questionId, answerContent.trim());
      setAnswers((prev) => [...prev, data.answer]);
      setAnswerContent('');
      if (question) {
        setQuestion({ ...question, answers_count: question.answers_count + 1 });
      }
      showToast('回答发布成功', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleFavorite() {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    try {
      const { data } = await toggleFavorite(questionId);
      setFavorited(data.favorited);
      if (question) {
        setQuestion({ ...question, favorites_count: data.favorites_count });
      }
      showToast(data.message, 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  async function handleSaveEdit() {
    try {
      const { data } = await updateQuestion(questionId, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setQuestion(data.question);
      setEditing(false);
      showToast('问题已更新', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  async function handleDeleteQuestion() {
    if (!confirm('确定删除这个问题？')) return;
    try {
      await deleteQuestion(questionId);
      showToast('问题已删除', 'success');
      navigate('/');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  function handleAnswerAccepted(answer: Answer) {
    setAnswers((prev) =>
      prev.map((a) => ({
        ...a,
        is_accepted: a.id === answer.id,
      }))
    );
    if (question) {
      setQuestion({ ...question, is_solved: true });
    }
  }

  if (loading) return <div className="detail-loading">加载中...</div>;
  if (error || !question) return <div className="detail-error">{error || '问题不存在'}</div>;

  const isQuestionAuthor = user?.id === question.author.id;

  return (
    <div className="detail-page">
      <div className="question-detail">
        <div className="question-body">
          <div className="question-meta-top">
            {question.is_solved && <span className="solved-badge">已解决</span>}
            {editing ? (
              <input
                className="edit-title-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            ) : (
              <h1>{question.title}</h1>
            )}
          </div>

          <TagList tags={question.tags} size="md" />

          {editing ? (
            <div className="edit-area">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={8}
              />
              <div className="edit-actions">
                <button type="button" onClick={handleSaveEdit}>保存</button>
                <button type="button" onClick={() => setEditing(false)}>取消</button>
              </div>
            </div>
          ) : (
            <MarkdownContent content={question.content} className="question-content" />
          )}

          <div className="question-info">
            <div className="author-row">
              <Avatar username={question.author.username} avatar={question.author.avatar} />
              <span>{question.author.username}</span>
              <span className="dot">·</span>
              <span>发布于 {formatDate(question.created_at)}</span>
            </div>
            <QuestionStats
              votes={question.votes}
              isVoted={question.is_voted}
              views={question.views}
              onVote={async () => {
                const { data } = await voteQuestion(questionId);
                return { voted: data.voted, votes: data.votes };
              }}
              favoritesCount={question.favorites_count}
              favorited={favorited}
              onFavoriteClick={handleToggleFavorite}
              isQuestionAuthor={isQuestionAuthor}
              editing={editing}
              onEdit={() => setEditing(true)}
              onDelete={handleDeleteQuestion}
            />
          </div>
        </div>
      </div>

      <section className="answers-section">
        <h2>{answers.length} 个回答</h2>

        <div className="answers-list">
          {answers.map((answer) => (
            <AnswerItem
              key={answer.id}
              answer={answer}
              questionId={questionId}
              isQuestionAuthor={isQuestionAuthor}
              onAccepted={handleAnswerAccepted}
              onDeleted={() => {
                setAnswers((prev) => prev.filter((a) => a.id !== answer.id));
                setQuestion({
                  ...question,
                  answers_count: Math.max(question.answers_count - 1, 0),
                });
              }}
            />
          ))}
          {!answers.length && (
            <div className="no-answers">还没有回答，来抢沙发吧</div>
          )}
        </div>

        {isLoggedIn ? (
          <form id="answer-form" className="answer-form" onSubmit={handleSubmitAnswer}>
            <h3>撰写回答</h3>
            <textarea
              ref={answerFormRef}
              value={answerContent}
              onChange={(e) => setAnswerContent(e.target.value)}
              placeholder="分享你的见解，支持 Markdown..."
              rows={5}
            />
            <button type="submit" disabled={submitting || !answerContent.trim()}>
              {submitting ? '提交中...' : '提交回答'}
            </button>
          </form>
        ) : (
          <div className="login-prompt">
            <Link to="/login">登录</Link> 后参与回答
          </div>
        )}
      </section>
    </div>
  );
}
