import { useEffect, useState, type FormEvent } from 'react';
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Avatar from './Avatar';
import './Layout.css';

export default function Layout() {
  const { isLoggedIn, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (location.pathname === '/') {
      setSearch(searchParams.get('search') || '');
    }
  }, [location.pathname, searchParams]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    navigate(`/?${params.toString()}`);
  }

  const isHome = location.pathname === '/';

  return (
    <div className="layout">
      <header className="header">
        <div className="header-left">
          <Link to="/" className="logo">
            问答社区
          </Link>
        </div>

        <div className="header-center">
          <form className="search-form" onSubmit={handleSearch}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜索问题..."
            />
            <button type="submit">搜索</button>
          </form>
        </div>

        <div className="header-actions">
          {isLoggedIn ? (
            <>
              <Link to="/ask" className="ask-btn">
                提问
              </Link>
              <Link to="/profile" className="profile-link">
                <Avatar username={user!.username} avatar={user!.avatar} size="sm" />
                <span className="username">{user!.username}</span>
              </Link>
              <button type="button" className="logout-btn" onClick={logout}>
                退出
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                登录
              </Link>
              <Link to="/register" className="nav-link register-link">
                注册
              </Link>
            </>
          )}
        </div>
      </header>

      <main className={`main ${isHome ? 'main-full' : ''}`}>
        <Outlet />
      </main>
    </div>
  );
}
