const express = require('express');
const { authenticate } = require('../middleware/auth');
const { optionalAuthenticate } = require('../middleware/optionalAuth');
const {
  createQuestion,
  getQuestions,
  getQuestionById,
  updateQuestion,
  getPopularTags,
  deleteQuestion,
} = require('../controllers/questionController');
const {
  createAnswer,
  updateAnswer,
  deleteAnswer,
  acceptAnswer,
} = require('../controllers/answerController');
const { toggleFavorite } = require('../controllers/favoriteController');
const { createComment, getComments, deleteComment } = require('../controllers/commentController');
const { voteQuestion, voteAnswer } = require('../controllers/voteController');

const router = express.Router();

router.get('/tags/popular', getPopularTags);
router.get('/', optionalAuthenticate, getQuestions);
router.post('/', authenticate, createQuestion);
router.get('/:id', optionalAuthenticate, getQuestionById);
router.put('/:id', authenticate, updateQuestion);
router.delete('/:id', authenticate, deleteQuestion);
router.post('/:id/vote', authenticate, voteQuestion);
router.post('/:id/favorite', authenticate, toggleFavorite);
router.post('/:questionId/answers', authenticate, createAnswer);
router.put('/:questionId/answers/:answerId', authenticate, updateAnswer);
router.delete('/:questionId/answers/:answerId', authenticate, deleteAnswer);
router.post('/:questionId/answers/:answerId/vote', authenticate, voteAnswer);
router.post('/:questionId/answers/:answerId/accept', authenticate, acceptAnswer);
router.get('/:questionId/answers/:answerId/comments', getComments);
router.post('/:questionId/answers/:answerId/comments', authenticate, createComment);
router.delete('/:questionId/answers/:answerId/comments/:commentId', authenticate, deleteComment);

module.exports = router;
