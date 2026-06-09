const express = require('express');
const authRoutes = require('./auth');
const questionRoutes = require('./questions');
const userRoutes = require('./users');
const { apiLimiter } = require('../middleware/rateLimiter');

const router = express.Router();

router.get('/health', (req, res) => {
  res.json({ status: 'ok', message: '问答社区 API 运行正常' });
});

router.use(apiLimiter);
router.use('/auth', authRoutes);
router.use('/questions', questionRoutes);
router.use('/users', userRoutes);

module.exports = router;
