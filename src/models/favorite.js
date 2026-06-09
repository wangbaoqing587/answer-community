const pool = require('../config/database');

async function add(userId, questionId) {
  await pool.query('INSERT INTO favorites (user_id, question_id) VALUES (?, ?)', [
    userId,
    questionId,
  ]);
}

async function remove(userId, questionId) {
  const [result] = await pool.query(
    'DELETE FROM favorites WHERE user_id = ? AND question_id = ?',
    [userId, questionId]
  );
  return result.affectedRows > 0;
}

async function exists(userId, questionId) {
  const [rows] = await pool.query(
    'SELECT id FROM favorites WHERE user_id = ? AND question_id = ?',
    [userId, questionId]
  );
  return rows.length > 0;
}

async function getFavoritedQuestionIds(userId, questionIds) {
  if (!userId || !questionIds.length) return new Set();
  const [rows] = await pool.query(
    'SELECT question_id FROM favorites WHERE user_id = ? AND question_id IN (?)',
    [userId, questionIds]
  );
  return new Set(rows.map((r) => r.question_id));
}

async function findQuestionsByUser(userId, { page = 1, pageSize = 10 }) {
  const offset = (page - 1) * pageSize;
  const [countRows] = await pool.query(
    'SELECT COUNT(*) AS total FROM favorites WHERE user_id = ?',
    [userId]
  );
  const total = countRows[0].total;

  const [rows] = await pool.query(
    `SELECT q.id FROM favorites f
     JOIN questions q ON f.question_id = q.id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC
     LIMIT ? OFFSET ?`,
    [userId, pageSize, offset]
  );

  return { questionIds: rows.map((r) => r.id), total, page, pageSize };
}

async function countByQuestionId(questionId) {
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS total FROM favorites WHERE question_id = ?',
    [questionId]
  );
  return rows[0].total;
}

module.exports = {
  add,
  remove,
  exists,
  getFavoritedQuestionIds,
  findQuestionsByUser,
  countByQuestionId,
};
