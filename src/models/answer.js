const pool = require('../config/database');
const {
  createAnswer: createAnswerPoints,
  acceptAnswer: acceptAnswerPoints,
  answerVoted,
} = require('../config/points');
const User = require('./user');
const Vote = require('./vote');

const AUTHOR_FIELDS = 'u.id AS author_id, u.username AS author_username, u.avatar AS author_avatar';
const COMMENTS_COUNT =
  '(SELECT COUNT(*) FROM comments c WHERE c.answer_id = a.id) AS comments_count';

function formatAnswer(row, isVoted = false) {
  return {
    id: row.id,
    content: row.content,
    question_id: row.question_id,
    author: {
      id: row.author_id,
      username: row.author_username,
      avatar: row.author_avatar,
    },
    votes: row.votes,
    comments_count: Number(row.comments_count ?? 0),
    is_accepted: Boolean(row.is_accepted),
    is_voted: isVoted,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

async function findById(id, userId) {
  const [rows] = await pool.query(
    `SELECT a.*, ${AUTHOR_FIELDS}, ${COMMENTS_COUNT}
     FROM answers a
     JOIN users u ON a.author_id = u.id
     WHERE a.id = ?`,
    [id]
  );
  if (!rows[0]) return null;

  const isVoted = await Vote.hasVoted(userId, 'answer', id);
  return formatAnswer(rows[0], isVoted);
}

async function findByIdAndQuestionId(id, questionId, userId) {
  const [rows] = await pool.query(
    `SELECT a.*, ${AUTHOR_FIELDS}, ${COMMENTS_COUNT}
     FROM answers a
     JOIN users u ON a.author_id = u.id
     WHERE a.id = ? AND a.question_id = ?`,
    [id, questionId]
  );
  if (!rows[0]) return null;

  const isVoted = await Vote.hasVoted(userId, 'answer', id);
  return formatAnswer(rows[0], isVoted);
}

async function findByQuestionId(questionId, userId) {
  const [rows] = await pool.query(
    `SELECT a.*, ${AUTHOR_FIELDS}, ${COMMENTS_COUNT}
     FROM answers a
     JOIN users u ON a.author_id = u.id
     WHERE a.question_id = ?
     ORDER BY a.is_accepted DESC, a.votes DESC, a.created_at ASC`,
    [questionId]
  );

  const votedIds = await Vote.getVotedTargetIds(
    userId,
    'answer',
    rows.map((row) => row.id)
  );

  return rows.map((row) => formatAnswer(row, votedIds.has(row.id)));
}

async function create({ content, questionId, authorId }) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO answers (content, question_id, author_id) VALUES (?, ?, ?)',
      [content, questionId, authorId]
    );

    await connection.query(
      'UPDATE questions SET answers_count = answers_count + 1 WHERE id = ?',
      [questionId]
    );

    await User.addPoints(authorId, createAnswerPoints, connection);

    await connection.commit();
    return findById(result.insertId, authorId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function deleteById(id) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.query(
      'SELECT id, question_id, author_id, votes, is_accepted FROM answers WHERE id = ?',
      [id]
    );
    const answer = rows[0];
    if (!answer) {
      await connection.rollback();
      return false;
    }

    await User.deductPoints(answer.author_id, createAnswerPoints, connection);
    if (answer.is_accepted) {
      await User.deductPoints(answer.author_id, acceptAnswerPoints, connection);
    }
    if (answer.votes > 0) {
      await User.deductPoints(answer.author_id, answer.votes * answerVoted, connection);
    }

    await connection.query(
      "DELETE FROM votes WHERE target_type = 'answer' AND target_id = ?",
      [id]
    );
    await connection.query('DELETE FROM answers WHERE id = ?', [id]);
    await connection.query(
      'UPDATE questions SET answers_count = GREATEST(answers_count - 1, 0) WHERE id = ?',
      [answer.question_id]
    );

    if (answer.is_accepted) {
      await connection.query('UPDATE questions SET is_solved = 0 WHERE id = ?', [
        answer.question_id,
      ]);
    }

    await connection.commit();
    return true;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function getAuthorId(id) {
  const [rows] = await pool.query('SELECT author_id FROM answers WHERE id = ?', [id]);
  return rows[0]?.author_id ?? null;
}

async function update(id, { content }) {
  await pool.query('UPDATE answers SET content = ? WHERE id = ?', [content, id]);
  return findById(id);
}

async function accept({ questionId, answerId, userId }) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [answerRows] = await connection.query(
      'SELECT id, author_id, is_accepted FROM answers WHERE id = ? AND question_id = ?',
      [answerId, questionId]
    );
    const answer = answerRows[0];
    if (!answer) {
      await connection.rollback();
      return null;
    }

    if (answer.is_accepted) {
      await connection.commit();
      return findByIdAndQuestionId(answerId, questionId, userId);
    }

    const [prevAccepted] = await connection.query(
      'SELECT id, author_id FROM answers WHERE question_id = ? AND is_accepted = 1',
      [questionId]
    );

    if (prevAccepted[0]) {
      await connection.query('UPDATE answers SET is_accepted = 0 WHERE id = ?', [
        prevAccepted[0].id,
      ]);
      await User.deductPoints(prevAccepted[0].author_id, acceptAnswerPoints, connection);
    }

    await connection.query('UPDATE answers SET is_accepted = 1 WHERE id = ?', [answerId]);
    await connection.query('UPDATE questions SET is_solved = 1 WHERE id = ?', [questionId]);
    await User.addPoints(answer.author_id, acceptAnswerPoints, connection);

    await connection.commit();
    return findByIdAndQuestionId(answerId, questionId, userId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  findById,
  findByIdAndQuestionId,
  findByQuestionId,
  create,
  update,
  deleteById,
  getAuthorId,
  accept,
};
