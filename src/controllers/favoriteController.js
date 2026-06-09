const Favorite = require('../models/favorite');
const Question = require('../models/question');

async function toggleFavorite(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ message: '无效的问题 ID' });

  const question = await Question.findById(id);
  if (!question) return res.status(404).json({ message: '问题不存在' });

  const exists = await Favorite.exists(req.user.id, id);
  if (exists) {
    await Favorite.remove(req.user.id, id);
    const favoritesCount = await Favorite.countByQuestionId(id);
    return res.json({ message: '已取消收藏', favorited: false, favorites_count: favoritesCount });
  }

  await Favorite.add(req.user.id, id);
  const favoritesCount = await Favorite.countByQuestionId(id);
  res.json({ message: '收藏成功', favorited: true, favorites_count: favoritesCount });
}

async function getFavorites(req, res) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 10));

  const { questionIds, total } = await Favorite.findQuestionsByUser(req.user.id, {
    page,
    pageSize,
  });
  const data = await Question.findByIds(questionIds, req.user.id);

  res.json({
    data,
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize) || 0,
    },
  });
}

module.exports = { toggleFavorite, getFavorites };
