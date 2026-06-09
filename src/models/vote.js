const pool = require('../config/database');
const { questionVoted, answerVoted } = require('../config/points');
const User = require('./user');

const TARGET_TABLE = {
  question: 'questions',
  answer: 'answers',
};

const VOTE_POINTS = {
  question: questionVoted,
  answer: answerVoted,
};

async function toggle({ userId, targetType, targetId }) {
  const table = TARGET_TABLE[targetType];
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [existing] = await connection.query(
      'SELECT id FROM votes WHERE user_id = ? AND target_type = ? AND target_id = ?',
      [userId, targetType, targetId]
    );

    const [targetRows] = await connection.query(
      `SELECT author_id FROM ${table} WHERE id = ?`,
      [targetId]
    );
    const authorId = targetRows[0]?.author_id;
    const votePoints = VOTE_POINTS[targetType];

    if (existing.length) {
      await connection.query('DELETE FROM votes WHERE id = ?', [existing[0].id]);
      await connection.query(
        `UPDATE ${table} SET votes = GREATEST(votes - 1, 0) WHERE id = ?`,
        [targetId]
      );
      if (authorId && authorId !== userId) {
        await User.deductPoints(authorId, votePoints, connection);
      }
    } else {
      await connection.query(
        'INSERT INTO votes (user_id, target_type, target_id) VALUES (?, ?, ?)',
        [userId, targetType, targetId]
      );
      await connection.query(`UPDATE ${table} SET votes = votes + 1 WHERE id = ?`, [targetId]);
      if (authorId && authorId !== userId) {
        await User.addPoints(authorId, votePoints, connection);
      }
    }

    const [rows] = await connection.query(`SELECT votes FROM ${table} WHERE id = ?`, [
      targetId,
    ]);

    await connection.commit();
    return { voted: !existing.length, votes: rows[0].votes };
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function hasVoted(userId, targetType, targetId) {
  if (!userId) return false;

  const [rows] = await pool.query(
    'SELECT id FROM votes WHERE user_id = ? AND target_type = ? AND target_id = ?',
    [userId, targetType, targetId]
  );
  return rows.length > 0;
}

async function getVotedTargetIds(userId, targetType, targetIds) {
  if (!userId || !targetIds.length) return new Set();

  const [rows] = await pool.query(
    'SELECT target_id FROM votes WHERE user_id = ? AND target_type = ? AND target_id IN (?)',
    [userId, targetType, targetIds]
  );
  return new Set(rows.map((row) => row.target_id));
}

module.exports = { toggle, hasVoted, getVotedTargetIds };
