# 问答社区

基于 Node.js + Express + MySQL 后端和 React + TypeScript + Vite 前端的问答社区项目。

## 功能

- 用户注册/登录、个人中心、修改密码
- 发布/编辑/删除问题，发布/编辑/删除回答
- 点赞、采纳、评论
- 积分系统
- 收藏、关注用户
- 问题列表（最新/热门/未解决/标签筛选/搜索）

## 快速开始

### 环境要求

- Node.js 18+
- MySQL 8+

### 1. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 填入数据库密码和 JWT 密钥
```

### 2. 初始化数据库

```bash
npm run db:init
npm run db:seed   # 可选：填充演示数据
```

### 3. 启动开发服务

```bash
# 同时启动前后端
npm run dev:all

# 或分别启动
npm run dev          # 后端 http://localhost:3000
cd frontend && npm run dev  # 前端 http://localhost:5173
```

### 4. Docker 启动（可选）

```bash
docker-compose up -d
```

## 项目结构

```
├── src/                 # 后端源码
├── frontend/            # 前端源码
├── database/            # 数据库 schema
├── scripts/             # 初始化/种子脚本
├── tests/               # 后端测试
├── API.md               # API 文档
└── docker-compose.yml
```

## 积分规则

| 操作 | 积分 |
|------|------|
| 注册赠送 | +20 |
| 发布问题 | -5 |
| 回答问题 | +10 |
| 回答被采纳 | +30 |
| 问题被点赞 | +5 |
| 回答被点赞 | +10 |

## 生产部署

```bash
cd frontend && npm run build
NODE_ENV=production SERVE_STATIC=true JWT_SECRET=your_secret npm start
```
