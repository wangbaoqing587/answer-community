const pool = require('../config/database');

const AUTHOR_FIELDS = 'u.id AS author_id, u.username AS author_username, u.avatar AS author_avatar';

function formatComment(row) {
  return {
    id: row.id,
    content: row.content,
    answer_id: row.answer_id,
    author: {
      id: row.author_id,
      username: row.author_username,
      avatar: row.author_avatar,
    },
    created_at: row.created_at,
  };
}

async function create({ content, answerId, authorId }) {
  const [result] = await pool.query(
    'INSERT INTO comments (content, answer_id, author_id) VALUES (?, ?, ?)',
    [content, answerId, authorId]
  );
  return findById(result.insertId);
}

async function findById(id) {
  const [rows] = await pool.query(
    `SELECT c.*, ${AUTHOR_FIELDS}
     FROM comments c
     JOIN users u ON c.author_id = u.id
     WHERE c.id = ?`,
    [id]
  );
  return rows[0] ? formatComment(rows[0]) : null;
}

async function findByAnswerId(answerId) {
  const [rows] = await pool.query(
    `SELECT c.*, ${AUTHOR_FIELDS}
     FROM comments c
     JOIN users u ON c.author_id = u.id
     WHERE c.answer_id = ?
     ORDER BY c.created_at ASC`,
    [answerId]
  );
  return rows.map(formatComment);
}

async function findByIdAndAnswerId(id, answerId) {
  const [rows] = await pool.query(
    `SELECT c.*, ${AUTHOR_FIELDS}
     FROM comments c
     JOIN users u ON c.author_id = u.id
     WHERE c.id = ? AND c.answer_id = ?`,
    [id, answerId]
  );
  return rows[0] ? formatComment(rows[0]) : null;
}

async function deleteById(id) {
  const [result] = await pool.query('DELETE FROM comments WHERE id = ?', [id]);
  return result.affectedRows > 0;
}

async function getAuthorId(id) {
  const [rows] = await pool.query('SELECT author_id FROM comments WHERE id = ?', [id]);
  return rows[0]?.author_id ?? null;
}

module.exports = {
  create,
  findById,
  findByAnswerId,
  findByIdAndAnswerId,
  deleteById,
  getAuthorId,
};
