import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { createQuestion } from '../api/questions';
import { getErrorMessage } from '../api/request';
import { useAuth } from '../context/AuthContext';
import './Ask.css';

export default function Ask() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    if (!title.trim() || !content.trim()) {
      setError('标题和内容不能为空');
      return;
    }

    const tags = tagsInput
      .split(/[,，\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    setLoading(true);
    try {
      const { data } = await createQuestion({
        title: title.trim(),
        content: content.trim(),
        tags,
      });
      navigate(`/question/${data.question.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="ask-page">
      <div className="ask-card">
        <h1>发布问题</h1>
        <p className="ask-hint">
          发布问题将消耗 5 积分，当前积分：<strong>{user?.points ?? 0}</strong>
        </p>

        <form className="ask-form" onSubmit={handleSubmit}>
          {error && <div className="ask-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="title">问题标题</label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="请用一句话描述你的问题"
              maxLength={200}
            />
          </div>

          <div className="form-group">
            <label htmlFor="content">问题描述</label>
            <textarea
              id="content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="详细描述你的问题，支持 Markdown 格式"
              rows={8}
            />
          </div>

          <div className="form-group">
            <label htmlFor="tags">标签</label>
            <input
              id="tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="用逗号分隔，如：javascript, nodejs"
            />
          </div>

          <button type="submit" className="ask-submit" disabled={loading}>
            {loading ? '发布中...' : '发布问题'}
          </button>
        </form>
      </div>
    </div>
  );
}
