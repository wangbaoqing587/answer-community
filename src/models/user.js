const pool = require('../config/database');
const { initialPoints } = require('../config/points');

async function findByUsername(username) {
  const [rows] = await pool.query(
    'SELECT id, username, email, password, avatar, points, created_at FROM users WHERE username = ?',
    [username]
  );
  return rows[0] || null;
}

async function findByEmail(email) {
  const [rows] = await pool.query(
    'SELECT id, username, email, password, avatar, points, created_at FROM users WHERE email = ?',
    [email]
  );
  return rows[0] || null;
}

async function create({ username, email, password }) {
  const [result] = await pool.query(
    'INSERT INTO users (username, email, password, points) VALUES (?, ?, ?, ?)',
    [username, email, password, initialPoints]
  );
  return result.insertId;
}

async function updatePassword(id, hashedPassword) {
  await pool.query('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, id]);
}

async function findRecommended(limit = 5) {
  const [rows] = await pool.query(
    'SELECT id, username, avatar, points FROM users ORDER BY points DESC LIMIT ?',
    [limit]
  );
  return rows;
}

async function findByIdWithPassword(id) {
  const [rows] = await pool.query(
    'SELECT id, username, email, password, avatar, points, created_at FROM users WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

async function addPoints(userId, points, connection = pool) {
  await connection.query('UPDATE users SET points = points + ? WHERE id = ?', [
    points,
    userId,
  ]);
}

async function deductPoints(userId, points, connection = pool) {
  await connection.query(
    'UPDATE users SET points = GREATEST(points - ?, 0) WHERE id = ?',
    [points, userId]
  );
}

async function findById(id) {
  const [rows] = await pool.query(
    'SELECT id, username, email, avatar, points, created_at FROM users WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

async function getStats(id) {
  const [rows] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM questions WHERE author_id = ?) AS questions_count,
       (SELECT COUNT(*) FROM answers WHERE author_id = ?) AS answers_count`,
    [id, id]
  );
  return rows[0];
}

async function updateProfile(id, { username, email, avatar }) {
  const fields = [];
  const values = [];

  if (username !== undefined) {
    fields.push('username = ?');
    values.push(username);
  }
  if (email !== undefined) {
    fields.push('email = ?');
    values.push(email);
  }
  if (avatar !== undefined) {
    fields.push('avatar = ?');
    values.push(avatar);
  }

  if (!fields.length) return findById(id);

  await pool.query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
  return findById(id);
}

module.exports = {
  findByUsername,
  findByEmail,
  findById,
  findByIdWithPassword,
  findRecommended,
  create,
  addPoints,
  deductPoints,
  getStats,
  updateProfile,
  updatePassword,
};

