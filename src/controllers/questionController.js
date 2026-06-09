const { publishQuestion } = require('../config/points');
const Answer = require('../models/answer');
const Question = require('../models/question');
const User = require('../models/user');
const { shouldRecordView } = require('../utils/viewDedup');

const VALID_SORTS = ['latest', 'hot', 'unsolved'];

function validateCreateInput({ title, content, tags }) {
  if (!title || !content) {
    return '标题和内容不能为空';
  }
  if (title.length > 200) {
    return '标题不能超过 200 个字符';
  }
  if (!title.trim() || !content.trim()) {
    return '标题和内容不能为空';
  }
  if (tags !== undefined && !Array.isArray(tags)) {
    return '标签必须是数组格式';
  }
  if (Array.isArray(tags) && tags.some((t) => typeof t !== 'string' || !t.trim())) {
    return '标签必须是非空字符串';
  }
  return null;
}

async function createQuestion(req, res) {
  const { title, content, tags = [] } = req.body;

  const validationError = validateCreateInput({ title, content, tags });
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const user = await User.findById(req.user.id);
  if (!user || user.points < publishQuestion) {
    return res.status(400).json({
      message: `积分不足，发布问题需要 ${publishQuestion} 积分`,
    });
  }

  const question = await Question.create({
    title: title.trim(),
    content: content.trim(),
    tags: tags.map((t) => t.trim()),
    authorId: req.user.id,
  });

  res.status(201).json({ message: '问题发布成功', question });
}

async function getQuestions(req, res) {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const pageSize = Math.min(50, Math.max(1, parseInt(req.query.pageSize, 10) || 10));
  const search = req.query.search?.trim() || undefined;
  const tag = req.query.tag?.trim() || undefined;
  const sort = VALID_SORTS.includes(req.query.sort) ? req.query.sort : 'latest';

  const result = await Question.findAll({
    page,
    pageSize,
    search,
    tag,
    sort,
    userId: req.user?.id,
  });
  res.json(result);
}

async function getQuestionById(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!id) {
    return res.status(400).json({ message: '无效的问题 ID' });
  }

  const question = await Question.findById(id, req.user?.id);
  if (!question) {
    return res.status(404).json({ message: '问题不存在' });
  }

  if (shouldRecordView(req, id)) {
    await Question.incrementViews(id);
    question.views += 1;
  }

  const answers = await Answer.findByQuestionId(id, req.user?.id);

  res.json({ question, answers });
}

async function updateQuestion(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!id) return res.status(400).json({ message: '无效的问题 ID' });

  const authorId = await Question.getAuthorId(id);
  if (!authorId) return res.status(404).json({ message: '问题不存在' });
  if (authorId !== req.user.id) {
    return res.status(403).json({ message: '无权编辑此问题' });
  }

  const { title, content, tags } = req.body;
  if (!title && !content && tags === undefined) {
    return res.status(400).json({ message: '请至少提供一个要更新的字段' });
  }

  const question = await Question.update(id, {
    title: title?.trim(),
    content: content?.trim(),
    tags: tags?.map((t) => t.trim()),
  });
  res.json({ message: '问题更新成功', question });
}

async function getPopularTags(req, res) {
  const tags = await Question.getPopularTags();
  res.json({ tags });
}

async function deleteQuestion(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!id) {
    return res.status(400).json({ message: '无效的问题 ID' });
  }

  const authorId = await Question.getAuthorId(id);
  if (!authorId) {
    return res.status(404).json({ message: '问题不存在' });
  }

  if (authorId !== req.user.id) {
    return res.status(403).json({ message: '无权删除此问题' });
  }

  await Question.deleteById(id);
  res.json({ message: '问题已删除' });
}

module.exports = {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  getPopularTags,
  deleteQuestion,
};
