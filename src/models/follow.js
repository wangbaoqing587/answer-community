const pool = require('../config/database');

async function add(followerId, followingId) {
  await pool.query('INSERT INTO follows (follower_id, following_id) VALUES (?, ?)', [
    followerId,
    followingId,
  ]);
}

async function remove(followerId, followingId) {
  const [result] = await pool.query(
    'DELETE FROM follows WHERE follower_id = ? AND following_id = ?',
    [followerId, followingId]
  );
  return result.affectedRows > 0;
}

async function exists(followerId, followingId) {
  const [rows] = await pool.query(
    'SELECT id FROM follows WHERE follower_id = ? AND following_id = ?',
    [followerId, followingId]
  );
  return rows.length > 0;
}

async function findFollowing(userId) {
  const [rows] = await pool.query(
    `SELECT u.id, u.username, u.avatar, u.points
     FROM follows f
     JOIN users u ON f.following_id = u.id
     WHERE f.follower_id = ?
     ORDER BY f.created_at DESC`,
    [userId]
  );
  return rows;
}

async function findFollowingQuestionIds(userId) {
  const [rows] = await pool.query(
    `SELECT q.id FROM questions q
     JOIN follows f ON q.author_id = f.following_id
     WHERE f.follower_id = ?
     ORDER BY q.created_at DESC
     LIMIT 50`,
    [userId]
  );
  return rows.map((r) => r.id);
}

module.exports = { add, remove, exists, findFollowing, findFollowingQuestionIds };
