const Answer = require('../models/answer');
const Question = require('../models/question');
const Vote = require('../models/vote');

async function voteQuestion(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!id) {
    return res.status(400).json({ message: '无效的问题 ID' });
  }

  const question = await Question.findById(id);
  if (!question) {
    return res.status(404).json({ message: '问题不存在' });
  }

  const result = await Vote.toggle({
    userId: req.user.id,
    targetType: 'question',
    targetId: id,
  });

  res.json({
    message: result.voted ? '点赞成功' : '已取消点赞',
    voted: result.voted,
    votes: result.votes,
  });
}

async function voteAnswer(req, res) {
  const questionId = parseInt(req.params.questionId, 10);
  const answerId = parseInt(req.params.answerId, 10);

  if (!questionId || !answerId) {
    return res.status(400).json({ message: '无效的问题或回答 ID' });
  }

  const answer = await Answer.findByIdAndQuestionId(answerId, questionId);
  if (!answer) {
    return res.status(404).json({ message: '回答不存在或不属于该问题' });
  }

  const result = await Vote.toggle({
    userId: req.user.id,
    targetType: 'answer',
    targetId: answerId,
  });

  res.json({
    message: result.voted ? '点赞成功' : '已取消点赞',
    voted: result.voted,
    votes: result.votes,
  });
}

module.exports = { voteQuestion, voteAnswer };
