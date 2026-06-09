const Answer = require('../models/answer');
const Comment = require('../models/comment');

function validateContent(content) {
  if (!content || !content.trim()) {
    return '评论内容不能为空';
  }
  return null;
}

async function createComment(req, res) {
  const questionId = parseInt(req.params.questionId, 10);
  const answerId = parseInt(req.params.answerId, 10);

  if (!questionId || !answerId) {
    return res.status(400).json({ message: '无效的问题或回答 ID' });
  }

  const answer = await Answer.findByIdAndQuestionId(answerId, questionId);
  if (!answer) {
    return res.status(404).json({ message: '回答不存在或不属于该问题' });
  }

  const { content } = req.body;
  const validationError = validateContent(content);
  if (validationError) {
    return res.status(400).json({ message: validationError });
  }

  const comment = await Comment.create({
    content: content.trim(),
    answerId,
    authorId: req.user.id,
  });

  res.status(201).json({ message: '评论发布成功', comment });
}

async function getComments(req, res) {
  const questionId = parseInt(req.params.questionId, 10);
  const answerId = parseInt(req.params.answerId, 10);

  if (!questionId || !answerId) {
    return res.status(400).json({ message: '无效的问题或回答 ID' });
  }

  const answer = await Answer.findByIdAndQuestionId(answerId, questionId);
  if (!answer) {
    return res.status(404).json({ message: '回答不存在或不属于该问题' });
  }

  const comments = await Comment.findByAnswerId(answerId);
  res.json({ comments });
}

async function deleteComment(req, res) {
  const questionId = parseInt(req.params.questionId, 10);
  const answerId = parseInt(req.params.answerId, 10);
  const commentId = parseInt(req.params.commentId, 10);

  if (!questionId || !answerId || !commentId) {
    return res.status(400).json({ message: '无效的问题、回答或评论 ID' });
  }

  const comment = await Comment.findByIdAndAnswerId(commentId, answerId);
  if (!comment) {
    return res.status(404).json({ message: '评论不存在或不属于该回答' });
  }

  const authorId = await Comment.getAuthorId(commentId);
  if (authorId !== req.user.id) {
    return res.status(403).json({ message: '无权删除此评论' });
  }

  await Comment.deleteById(commentId);
  res.json({ message: '评论已删除' });
}

module.exports = { createComment, getComments, deleteComment };
