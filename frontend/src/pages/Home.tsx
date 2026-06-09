import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  getFavorites,
  getFollowing,
  getFollowingQuestions,
  getRecommendedUsers,
  toggleFollow,
} from '../api/users';
import { getPopularTags, getQuestions } from '../api/questions';
import { getErrorMessage } from '../api/request';
import Pagination from '../components/Pagination';
import QuestionCard from '../components/QuestionCard';
import Avatar from '../components/Avatar';
import type { PopularTag, Question, QuestionSort, RecommendedUser, SidebarTab } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import './Home.css';

const SIDEBAR_TABS: { key: SidebarTab; label: string; sort?: QuestionSort }[] = [
  { key: 'featured', label: '精选推荐', sort: 'latest' },
  { key: 'hot', label: '热门榜单', sort: 'hot' },
  { key: 'unsolved', label: '未解决', sort: 'unsolved' },
  { key: 'topics', label: '话题广场' },
  { key: 'favorites', label: '我的收藏' },
  { key: 'following', label: '关注用户' },
];

export default function Home() {
  const { isLoggedIn, user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const tab = (searchParams.get('tab') as SidebarTab) || 'featured';
  const sort = (searchParams.get('sort') as QuestionSort) || 'latest';
  const search = searchParams.get('search') || '';
  const tag = searchParams.get('tag') || '';
  const page = Number(searchParams.get('page')) || 1;

  const [questions, setQuestions] = useState<Question[]>([]);
  const [hotQuestions, setHotQuestions] = useState<Question[]>([]);
  const [popularTags, setPopularTags] = useState<PopularTag[]>([]);
  const [recommendedUsers, setRecommendedUsers] = useState<RecommendedUser[]>([]);
  const [followingIds, setFollowingIds] = useState<Set<number>>(new Set());
  const [followLoadingId, setFollowLoadingId] = useState<number | null>(null);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      if (tab === 'favorites') {
        if (!isLoggedIn) {
          setQuestions([]);
          setLoading(false);
          return;
        }
        const { data } = await getFavorites({ page, pageSize: 10 });
        setQuestions(data.data);
        setPagination(data.pagination);
        return;
      }

      if (tab === 'following') {
        if (!isLoggedIn) {
          setQuestions([]);
          setLoading(false);
          return;
        }
        const { data } = await getFollowingQuestions();
        setQuestions(data.data);
        setPagination({ page: 1, pageSize: 10, total: data.data.length, totalPages: 1 });
        return;
      }

      const sortMap: Record<string, QuestionSort> = {
        featured: 'latest',
        hot: 'hot',
        unsolved: 'unsolved',
        topics: sort,
      };
      const currentSort = sortMap[tab] || sort;

      const { data } = await getQuestions({
        page,
        pageSize: 10,
        search: search || undefined,
        tag: tag || undefined,
        sort: currentSort,
      });
      setQuestions(data.data);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, sort, search, tag, page, isLoggedIn]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  useEffect(() => {
    getQuestions({ sort: 'hot', pageSize: 10 })
      .then(({ data }) => setHotQuestions(data.data))
      .catch(() => setHotQuestions([]));
    getPopularTags()
      .then(({ data }) => setPopularTags(data.tags))
      .catch(() => setPopularTags([]));
    getRecommendedUsers()
      .then(({ data }) => setRecommendedUsers(data.users))
      .catch(() => setRecommendedUsers([]));
  }, []);

  useEffect(() => {
    if (isLoggedIn) {
      getFollowing()
        .then(({ data }) => setFollowingIds(new Set(data.users.map((u) => u.id))))
        .catch(() => setFollowingIds(new Set()));
    } else {
      setFollowingIds(new Set());
    }
  }, [isLoggedIn]);

  async function handleFollow(userId: number) {
    if (!isLoggedIn) {
      navigate('/login');
      return;
    }
    setFollowLoadingId(userId);
    try {
      const { data } = await toggleFollow(userId);
      setFollowingIds((prev) => {
        const next = new Set(prev);
        if (data.following) next.add(userId);
        else next.delete(userId);
        return next;
      });
      showToast(data.message, 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setFollowLoadingId(null);
    }
  }

  function handleTabChange(key: SidebarTab) {
    const params = new URLSearchParams();
    params.set('tab', key);
    if (key === 'featured') params.set('sort', 'latest');
    if (key === 'hot') params.set('sort', 'hot');
    if (key === 'unsolved') params.set('sort', 'unsolved');
    setSearchParams(params);
  }

  function handleTagClick(t: string) {
    const params = new URLSearchParams(searchParams);
    params.set('tab', 'topics');
    params.set('tag', t);
    params.delete('page');
    setSearchParams(params);
  }

  function handlePageChange(p: number) {
    const params = new URLSearchParams(searchParams);
    params.set('page', String(p));
    setSearchParams(params);
  }

  const displayTags = popularTags.length
    ? popularTags.map((t) => t.tag)
    : ['javascript', 'nodejs', 'react', 'typescript', 'python', 'mysql'];

  return (
    <div className="home-layout">
      <aside className="sidebar-left">
        <nav className="sidebar-tabs">
          {SIDEBAR_TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`sidebar-tab ${tab === item.key ? 'active' : ''}`}
              onClick={() => handleTabChange(item.key)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {tab === 'topics' && (
          <div className="topic-cloud">
            <h3>热门话题</h3>
            <div className="topic-tags">
              {displayTags.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`topic-tag ${tag === t ? 'active' : ''}`}
                  onClick={() => handleTagClick(t)}
                >
                  #{t}
                </button>
              ))}
            </div>
            {tag && (
              <button
                type="button"
                className="clear-tag"
                onClick={() => {
                  const params = new URLSearchParams(searchParams);
                  params.delete('tag');
                  setSearchParams(params);
                }}
              >
                清除筛选
              </button>
            )}
          </div>
        )}
      </aside>

      <section className="home-main">
        {(search || tag) && (
          <div className="filter-bar">
            {search && <span>搜索：{search}</span>}
            {tag && <span>标签：#{tag}</span>}
          </div>
        )}

        {(tab === 'favorites' || tab === 'following') && !isLoggedIn && (
          <div className="empty-state">
            <p>请先登录</p>
            <span>
              <Link to="/login">去登录</Link> 查看{tab === 'favorites' ? '收藏' : '关注'}内容
            </span>
          </div>
        )}

        {loading && <div className="loading">加载中...</div>}
        {error && <div className="error-msg">{error}</div>}
        {!loading && !error && !questions.length && tab !== 'favorites' && tab !== 'following' && (
          <div className="empty-state">
            <p>暂无问题</p>
            <span>成为第一个提问的人吧</span>
          </div>
        )}
        {!loading && !error && (tab === 'favorites' || tab === 'following') && isLoggedIn && !questions.length && (
          <div className="empty-state">
            <p>暂无内容</p>
            <span>{tab === 'favorites' ? '收藏感兴趣的问题' : '关注用户查看他们的提问'}</span>
          </div>
        )}

        <div className="question-list">
          {questions.map((q) => (
            <QuestionCard key={q.id} question={q} featuredAnswer={q.featured_answer} />
          ))}
        </div>

        {tab !== 'following' && (
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
          />
        )}
      </section>

      <aside className="sidebar-right">
        <div className="sidebar-card">
          <h3>全站热榜</h3>
          <ol className="hot-list">
            {hotQuestions.map((q, i) => (
              <li key={q.id}>
                <span className="hot-rank">{i + 1}</span>
                <Link to={`/question/${q.id}`} className="hot-title">
                  {q.title}
                </Link>
                <span className="hot-votes">{q.votes} 赞</span>
              </li>
            ))}
            {!hotQuestions.length && <p className="sidebar-empty">暂无数据</p>}
          </ol>
        </div>

        <div className="sidebar-card">
          <h3>推荐关注</h3>
          <div className="recommend-users">
            {recommendedUsers
              .filter((u) => u.id !== user?.id)
              .map((u) => (
                <div key={u.id} className="recommend-user">
                  <Avatar username={u.username} avatar={u.avatar} size="sm" />
                  <span className="recommend-name">{u.username}</span>
                  <button
                    type="button"
                    className={`follow-btn ${followingIds.has(u.id) ? 'following' : ''}`}
                    onClick={() => handleFollow(u.id)}
                    disabled={followLoadingId === u.id}
                  >
                    {followingIds.has(u.id) ? '已关注' : '+ 关注'}
                  </button>
                </div>
              ))}
            {!recommendedUsers.length && <p className="sidebar-empty">暂无推荐</p>}
          </div>
        </div>
      </aside>
    </div>
  );
}
