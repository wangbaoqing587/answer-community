const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/user');
const { secret, expiresIn } = require('../config/jwt');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateRegisterInput({ username, email, password }) {
  if (!username || !email || !password) {
    return '用户名、邮箱和密码不能为空';
  }
  if (username.length < 3 || username.length > 20) {
    return '用户名长度需在 3-20 个字符之间';
  }
  if (!EMAIL_REGEX.test(email)) {
    return '邮箱格式不正确';
  }
  if (password.length < 6) {
    return '密码至少需要 6 位';
  }
  return null;
}

function toPublicUser(user) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    avatar: user.avatar,
    points: user.points,
    created_at: user.created_at,
  };
}

async function register(req, res) {
  const { username, email, password } = req.body;

  const validationError = validateRegisterInput({ username, email, password });
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const existingUsername = await User.findByUsername(username);
  if (existingUsername) {
    return res.status(409).json({ message: '用户名已存在' });
  }

  const existingEmail = await User.findByEmail(email);
  if (existingEmail) {
    return res.status(409).json({ message: '邮箱已被注册' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await User.create({ username, email, password: hashedPassword });

  res.status(201).json({ message: '注册成功' });
}

async function login(req, res) {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ message: '用户名和密码不能为空' });
  }

  const user = await User.findByUsername(username);
  if (!user) {
    return res.status(401).json({ message: '用户名或密码错误' });
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    return res.status(401).json({ message: '用户名或密码错误' });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username },
    secret,
    { expiresIn }
  );

  res.json({
    token,
    user: toPublicUser(user),
  });
}

module.exports = { register, login };
