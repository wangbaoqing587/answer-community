import { useEffect, useState, type FormEvent } from 'react';
import { changePassword, getProfile, updateProfile } from '../api/users';
import { getErrorMessage } from '../api/request';
import type { User } from '../types/user';
import { formatDate } from '../utils/format';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Avatar from '../components/Avatar';
import './Profile.css';

export default function Profile() {
  const { user: authUser, updateUser } = useAuth();
  const { showToast } = useToast();

  const [user, setUser] = useState<User | null>(authUser);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [username, setUsername] = useState(authUser?.username || '');
  const [email, setEmail] = useState(authUser?.email || '');
  const [avatar, setAvatar] = useState(authUser?.avatar || '');
  const [editing, setEditing] = useState(false);
  const [editingPassword, setEditingPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    getProfile()
      .then(({ data }) => {
        setUser(data.user);
        setUsername(data.user.username);
        setEmail(data.user.email);
        setAvatar(data.user.avatar || '');
        updateUser(data.user);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [updateUser]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);

    try {
      const { data } = await updateProfile({
        username: username.trim(),
        email: email.trim(),
        avatar: avatar.trim() || null,
      });
      setUser(data.user);
      updateUser(data.user);
      setEditing(false);
      setSuccess('个人信息更新成功');
      showToast('个人信息更新成功', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setChangingPassword(true);
    setError('');
    try {
      await changePassword({ oldPassword, newPassword });
      setOldPassword('');
      setNewPassword('');
      setEditingPassword(false);
      showToast('密码修改成功', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setChangingPassword(false);
    }
  }

  if (loading) return <div className="profile-loading">加载中...</div>;
  if (!user) return <div className="profile-error">{error || '加载失败'}</div>;

  return (
    <div className="profile-page">
      <div className="profile-card">
        <div className="profile-header">
          <Avatar username={user.username} avatar={user.avatar} size="lg" />
          <div className="profile-info">
            <h1>{user.username}</h1>
            <p className="profile-email">{user.email}</p>
            <p className="profile-joined">加入于 {formatDate(user.created_at)}</p>
          </div>
        </div>

        <div className="profile-stats">
          <div className="stat-item">
            <span className="stat-value">{user.points}</span>
            <span className="stat-label">积分</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{user.questions_count ?? 0}</span>
            <span className="stat-label">提问</span>
          </div>
          <div className="stat-item">
            <span className="stat-value">{user.answers_count ?? 0}</span>
            <span className="stat-label">回答</span>
          </div>
        </div>

        {success && <div className="profile-success">{success}</div>}
        {error && <div className="profile-error-msg">{error}</div>}

        {!editing && !editingPassword ? (
          <div className="profile-view">
            <div className="info-row">
              <span className="info-label">用户名</span>
              <span>{user.username}</span>
            </div>
            <div className="info-row">
              <span className="info-label">邮箱</span>
              <span>{user.email}</span>
            </div>
            <div className="info-row">
              <span className="info-label">头像</span>
              <span>{user.avatar || '未设置'}</span>
            </div>
            <div className="profile-actions">
              <button
                type="button"
                className="edit-btn"
                onClick={() => {
                  setEditing(true);
                  setEditingPassword(false);
                  setError('');
                }}
              >
                编辑资料
              </button>
              <button
                type="button"
                className="edit-btn"
                onClick={() => {
                  setEditingPassword(true);
                  setEditing(false);
                  setOldPassword('');
                  setNewPassword('');
                  setError('');
                }}
              >
                修改密码
              </button>
            </div>
          </div>
        ) : editing ? (
          <form className="profile-form" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="username">用户名</label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">邮箱</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="avatar">头像 URL</label>
              <input
                id="avatar"
                type="text"
                value={avatar}
                onChange={(e) => setAvatar(e.target.value)}
                placeholder="输入头像图片链接"
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="save-btn" disabled={saving}>
                {saving ? '保存中...' : '保存'}
              </button>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setEditing(false);
                  setUsername(user.username);
                  setEmail(user.email);
                  setAvatar(user.avatar || '');
                  setError('');
                }}
              >
                取消
              </button>
            </div>
          </form>
        ) : (
          <form className="profile-form" onSubmit={handleChangePassword}>
            <div className="form-group">
              <label htmlFor="oldPassword">当前密码</label>
              <input
                id="oldPassword"
                type="password"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
              />
            </div>
            <div className="form-group">
              <label htmlFor="newPassword">新密码</label>
              <input
                id="newPassword"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="save-btn" disabled={changingPassword}>
                {changingPassword ? '保存中...' : '保存'}
              </button>
              <button
                type="button"
                className="cancel-btn"
                onClick={() => {
                  setEditingPassword(false);
                  setOldPassword('');
                  setNewPassword('');
                  setError('');
                }}
              >
                取消
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
