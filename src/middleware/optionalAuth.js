const jwt = require('jsonwebtoken');
const { secret } = require('../config/jwt');

function optionalAuthenticate(req, res, next) {
  const authHeader = req.headers.authorization;

  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = jwt.verify(token, secret);
    } catch {
      // 无效 token 视为未登录
    }
  }

  next();
}

module.exports = { optionalAuthenticate };
