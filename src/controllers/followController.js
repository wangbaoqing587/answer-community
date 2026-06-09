const Follow = require('../models/follow');
const Question = require('../models/question');
const User = require('../models/user');

async function toggleFollow(req, res) {
  const followingId = parseInt(req.params.id, 10);
  if (!followingId) return res.status(400).json({ message: '无效的用户 ID' });
  if (followingId === req.user.id) {
    return res.status(400).json({ message: '不能关注自己' });
  }

  const user = await User.findById(followingId);
  if (!user) return res.status(404).json({ message: '用户不存在' });

  const exists = await Follow.exists(req.user.id, followingId);
  if (exists) {
    await Follow.remove(req.user.id, followingId);
    return res.json({ message: '已取消关注', following: false });
  }

  await Follow.add(req.user.id, followingId);
  res.json({ message: '关注成功', following: true });
}

async function getFollowing(req, res) {
  const users = await Follow.findFollowing(req.user.id);
  res.json({ users });
}

async function getFollowingQuestions(req, res) {
  const questionIds = await Follow.findFollowingQuestionIds(req.user.id);
  const data = await Question.findByIds(questionIds, req.user.id);
  res.json({ data });
}

async function getRecommended(req, res) {
  const users = await User.findRecommended(5);
  res.json({ users });
}

module.exports = {
  toggleFollow,
  getFollowing,
  getFollowingQuestions,
  getRecommended,
};
