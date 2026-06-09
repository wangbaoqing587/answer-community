const bcrypt = require('bcrypt');
const User = require('../models/user');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function toPublicUser(user, stats) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    points: user.points,
    created_at: user.created_at,
    questions_count: stats?.questions_count ?? 0,
    answers_count: stats?.answers_count ?? 0,
  };
}

function validateUpdateInput({ username, email, avatar }) {
  if (username === undefined && email === undefined && avatar === undefined) {
    return '请至少提供一个要更新的字段';
  }
  if (username !== undefined) {
    if (!username.trim()) return '用户名不能为空';
    if (username.length < 3 || username.length > 20) {
      return '用户名长度需在 3-20 个字符之间';
    }
  }
  if (email !== undefined) {
    if (!email.trim()) return '邮箱不能为空';
    if (!EMAIL_REGEX.test(email)) return '邮箱格式不正确';
  }
  if (avatar !== undefined && avatar !== null && typeof avatar !== 'string') {
    return '头像必须是字符串';
  }
  return null;
}

async function getProfile(req, res) {
  const user = await User.findById(req.user.id);
  if (!user) {
    return res.status(404).json({ message: '用户不存在' });
  }

  const stats = await User.getStats(req.user.id);
  res.json({ user: toPublicUser(user, stats) });
}

async function updateProfile(req, res) {
  const { username, email, avatar } = req.body;

  const validationError = validateUpdateInput({ username, email, avatar });
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  if (username !== undefined) {
    const existing = await User.findByUsername(username.trim());
    if (existing && existing.id !== req.user.id) {
      return res.status(409).json({ message: '用户名已存在' });
    }
  }

  if (email !== undefined) {
    const existing = await User.findByEmail(email.trim());
    if (existing && existing.id !== req.user.id) {
      return res.status(409).json({ message: '邮箱已被注册' });
    }
  }

  const updates = {};
  if (username !== undefined) updates.username = username.trim();
  if (email !== undefined) updates.email = email.trim();
  if (avatar !== undefined) updates.avatar = avatar;

  const user = await User.updateProfile(req.user.id, updates);
  const stats = await User.getStats(req.user.id);

  res.json({ message: '个人信息更新成功', user: toPublicUser(user, stats) });
}

async function changePassword(req, res) {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ message: '旧密码和新密码不能为空' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: '新密码至少需要 6 位' });
  }

  const user = await User.findByIdWithPassword(req.user.id);
  if (!user) return res.status(404).json({ message: '用户不存在' });

  const isValid = await bcrypt.compare(oldPassword, user.password);
  if (!isValid) return res.status(401).json({ message: '旧密码不正确' });

  const hashed = await bcrypt.hash(newPassword, 10);
  await User.updatePassword(req.user.id, hashed);
  res.json({ message: '密码修改成功' });
}

module.exports = { getProfile, updateProfile, changePassword };
