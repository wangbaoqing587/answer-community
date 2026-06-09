require('dotenv').config();

const bcrypt = require('bcrypt');
const mysql = require('mysql2/promise');

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = Number(process.env.DB_PORT) || 3306;
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'answer_community';

async function seed() {
  const connection = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
  });

  try {
    const [existing] = await connection.query('SELECT COUNT(*) AS c FROM users');
    if (existing[0].c > 0) {
      console.log('数据库已有数据，跳过种子填充');
      return;
    }

    const password = await bcrypt.hash('123456', 10);

    await connection.query(
      'INSERT INTO users (username, email, password, points) VALUES (?, ?, ?, ?), (?, ?, ?, ?), (?, ?, ?, ?)',
      [
        'alice', 'alice@example.com', password, 50,
        'bob', 'bob@example.com', password, 80,
        'charlie', 'charlie@example.com', password, 30,
      ]
    );

    await connection.query(
      `INSERT INTO questions (title, content, tags, author_id, views, answers_count, votes, is_solved) VALUES
       (?, ?, ?, 1, 120, 2, 15, 1),
       (?, ?, ?, 2, 80, 1, 8, 0),
       (?, ?, ?, 1, 45, 0, 3, 0)`,
      [
        '如何学习 Node.js？', '我是初学者，请问从哪里入手比较好？', JSON.stringify(['nodejs', '入门']),
        'React 和 Vue 怎么选？', '准备做一个新项目，纠结技术选型。', JSON.stringify(['react', 'vue']),
        'MySQL 索引优化有哪些技巧？', '查询变慢了，想了解索引优化方法。', JSON.stringify(['mysql', '性能']),
      ]
    );

    await connection.query(
      `INSERT INTO answers (content, question_id, author_id, votes, is_accepted) VALUES
       (?, 1, 2, 10, 1),
       (?, 1, 3, 5, 0),
       (?, 2, 1, 6, 0)`,
      [
        '建议从官方文档开始，然后做一个 Express 小项目练手。',
        '可以看 Node.js 设计模式这本书，配合实践效果更好。',
        '如果团队熟悉 React 就选 React，生态更成熟。',
      ]
    );

    await connection.query(
      'INSERT INTO follows (follower_id, following_id) VALUES (1, 2), (1, 3), (2, 1)'
    );

    await connection.query(
      'INSERT INTO favorites (user_id, question_id) VALUES (1, 2), (2, 1)'
    );

    console.log('种子数据填充完成');
    console.log('测试账号: alice / bob / charlie，密码均为 123456');
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error('种子数据填充失败：', err.message);
  process.exit(1);
});
