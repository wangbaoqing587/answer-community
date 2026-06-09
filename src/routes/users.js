const express = require('express');
const { authenticate } = require('../middleware/auth');
const { getProfile, updateProfile, changePassword } = require('../controllers/userController');
const {
  toggleFollow,
  getFollowing,
  getFollowingQuestions,
  getRecommended,
} = require('../controllers/followController');
const { getFavorites } = require('../controllers/favoriteController');

const router = express.Router();

router.get('/recommended', getRecommended);
router.get('/me', authenticate, getProfile);
router.put('/me', authenticate, updateProfile);
router.put('/me/password', authenticate, changePassword);
router.get('/me/favorites', authenticate, getFavorites);
router.get('/me/following', authenticate, getFollowing);
router.get('/me/following/questions', authenticate, getFollowingQuestions);
router.post('/:id/follow', authenticate, toggleFollow);

module.exports = router;
