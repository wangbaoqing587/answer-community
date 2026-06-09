# API 文档

Base URL: `http://localhost:3000/api`

## 认证

### POST /auth/register
注册，新用户赠送 20 积分。

### POST /auth/login
登录，返回 `{ token, user }`。

## 用户

### GET /users/me
获取当前用户信息（需登录）。

### PUT /users/me
更新个人信息（需登录）。

### PUT /users/me/password
修改密码（需登录）。Body: `{ oldPassword, newPassword }`

### GET /users/me/favorites
我的收藏列表（需登录）。

### GET /users/me/following
我关注的用户（需登录）。

### GET /users/me/following/questions
关注用户的问题（需登录）。

### GET /users/recommended
推荐关注用户 Top 5。

### POST /users/:id/follow
关注/取消关注（需登录）。

## 问题

### GET /questions
问题列表。Query: `page`, `pageSize`, `search`, `tag`, `sort`(latest|hot|unsolved)

响应包含 `featured_answer` 精选回答。

### GET /questions/tags/popular
热门标签列表。

### GET /questions/:id
问题详情（含回答列表）。

### POST /questions
发布问题（需登录，消耗 5 积分）。

### PUT /questions/:id
编辑问题（需登录，仅作者）。

### DELETE /questions/:id
删除问题（需登录，仅作者）。

### POST /questions/:id/vote
点赞/取消点赞问题（需登录）。

### POST /questions/:id/favorite
收藏/取消收藏（需登录）。

## 回答

### POST /questions/:questionId/answers
发布回答（需登录，+10 积分）。

### PUT /questions/:questionId/answers/:answerId
编辑回答（需登录，仅作者）。

### DELETE /questions/:questionId/answers/:answerId
删除回答（需登录，仅作者）。

### POST /questions/:questionId/answers/:answerId/vote
点赞/取消点赞回答（需登录）。

### POST /questions/:questionId/answers/:answerId/accept
采纳回答（需登录，仅提问者，+30 积分）。

## 评论

### GET /questions/:questionId/answers/:answerId/comments
评论列表。

### POST /questions/:questionId/answers/:answerId/comments
发布评论（需登录）。

### DELETE /questions/:questionId/answers/:answerId/comments/:commentId
删除评论（需登录，仅作者）。

## 健康检查

### GET /health
`{ status: "ok" }`
