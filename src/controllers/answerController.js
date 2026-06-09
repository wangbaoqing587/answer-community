const Answer = require('../models/answer');
const Question = require('../models/question');

function validateContent(content) {
  if (!content || !content.trim()) {
    return '回答内容不能为空';
  }
  return null;
}

async function createAnswer(req, res) {
  const questionId = parseInt(req.params.questionId, 10);
  if (!questionId) {
    return res.status(400).json({ message: '无效的问题 ID' });
  }

  const question = await Question.findById(questionId);
  if (!question) {
    return res.status(404).json({ message: '问题不存在' });
  }

  const { content } = req.body;
  const validationError = validateContent(content);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const answer = await Answer.create({
    content: content.trim(),
    questionId,
    authorId: req.user.id,
  });

  res.status(201).json({ message: '回答发布成功', answer });
}

async function acceptAnswer(req, res) {
  const questionId = parseInt(req.params.questionId, 10);
  const answerId = parseInt(req.params.answerId, 10);

  if (!questionId || !answerId) {
    return res.status(400).json({ message: '无效的问题或回答 ID' });
  }

  const questionAuthorId = await Question.getAuthorId(questionId);
  if (!questionAuthorId) {
    return res.status(404).json({ message: '问题不存在' });
  }

  if (questionAuthorId !== req.user.id) {
    return res.status(403).json({ message: '只有提问者可以采纳答案' });
  }

  const answer = await Answer.accept({ questionId, answerId, userId: req.user.id });
  if (!answer) {
    return res.status(404).json({ message: '回答不存在或不属于该问题' });
  }

  res.json({ message: '答案已采纳', answer });
}

async function updateAnswer(req, res) {
  const questionId = parseInt(req.params.questionId, 10);
  const answerId = parseInt(req.params.answerId, 10);

  if (!questionId || !answerId) {
    return res.status(400).json({ message: '无效的问题或回答 ID' });
  }

  const authorId = await Answer.getAuthorId(answerId);
  if (!authorId) return res.status(404).json({ message: '回答不存在' });
  if (authorId !== req.user.id) {
    return res.status(403).json({ message: '无权编辑此回答' });
  }

  const { content } = req.body;
  const validationError = validateContent(content);
  if (validationError) return res.status(400).json({ message: validationError });

  const answer = await Answer.update(answerId, { content: content.trim() });
  res.json({ message: '回答更新成功', answer });
}

async function deleteAnswer(req, res) {
  const questionId = parseInt(req.params.questionId, 10);
  const answerId = parseInt(req.params.answerId, 10);

  if (!questionId || !answerId) {
    return res.status(400).json({ message: '无效的问题或回答 ID' });
  }

  const answer = await Answer.findByIdAndQuestionId(answerId, questionId);
  if (!answer) {
    return res.status(404).json({ message: '回答不存在或不属于该问题' });
  }

  const authorId = await Answer.getAuthorId(answerId);
  if (authorId !== req.user.id) {
    return res.status(403).json({ message: '无权删除此回答' });
  }

  await Answer.deleteById(answerId);
  res.json({ message: '回答已删除' });
}

module.exports = { createAnswer, updateAnswer, deleteAnswer, acceptAnswer };
