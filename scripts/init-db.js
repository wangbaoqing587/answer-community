require('dotenv').config();

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = Number(process.env.DB_PORT) || 3306;
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'answer_community';

async function initDatabase() {
  const schemaPath = path.join(__dirname, '../database/schema.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');

  const connection = await mysql.createConnection({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    multipleStatements: true,
  });

  try {
    console.log('正在初始化数据库...');
    await connection.query(schemaSql);
    console.log(
      `数据库 "${DB_NAME}" 初始化完成，表已创建：users, questions, answers, comments, votes, favorites, follows`
    );
  } finally {
    await connection.end();
  }
}

initDatabase().catch((err) => {
  console.error('数据库初始化失败：', err.message);
  process.exit(1);
});
