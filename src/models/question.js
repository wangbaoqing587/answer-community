const pool = require('../config/database');
const {
  publishQuestion,
  createAnswer: createAnswerPoints,
  acceptAnswer: acceptAnswerPoints,
  questionVoted,
  answerVoted,
} = require('../config/points');
const Favorite = require('./favorite');
const User = require('./user');
const Vote = require('./vote');

const AUTHOR_FIELDS = 'u.id AS author_id, u.username AS author_username, u.avatar AS author_avatar';
const FAVORITES_COUNT =
  '(SELECT COUNT(*) FROM favorites f WHERE f.question_id = q.id) AS favorites_count';

const SORT_OPTIONS = {
  latest: 'q.created_at DESC',
  hot: 'q.votes DESC, q.created_at DESC',
  unsolved: 'q.created_at DESC',
};

function formatFeaturedAnswer(row) {
  if (!row?.fa_id) return null;
  return {
    id: row.fa_id,
    content: row.fa_content,
    question_id: row.id,
    author: {
      id: row.fa_author_id,
      username: row.fa_author_username,
      avatar: row.fa_author_avatar,
    },
    votes: row.fa_votes,
    is_accepted: Boolean(row.fa_is_accepted),
    is_voted: false,
    created_at: row.fa_created_at,
    updated_at: row.fa_updated_at,
  };
}

function formatQuestion(row, isVoted = false, isFavorited = false) {
  const question = {
    id: row.id,
    title: row.title,
    content: row.content,
    tags: row.tags || [],
    author: {
      id: row.author_id,
      username: row.author_username,
      avatar: row.author_avatar,
    },
    views: row.views,
    answers_count: row.answers_count,
    votes: row.votes,
    favorites_count: Number(row.favorites_count ?? 0),
    is_solved: Boolean(row.is_solved),
    is_voted: isVoted,
    is_favorited: isFavorited,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
  if (row.fa_id !== undefined) {
    question.featured_answer = formatFeaturedAnswer(row);
  }
  return question;
}

async function create({ title, content, tags, authorId }) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.query(
      'INSERT INTO questions (title, content, tags, author_id) VALUES (?, ?, ?, ?)',
      [title, content, JSON.stringify(tags), authorId]
    );

    await User.deductPoints(authorId, publishQuestion, connection);

    await connection.commit();
    return findById(result.insertId);
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function findById(id, userId) {
  const [rows] = await pool.query(
    `SELECT q.*, ${AUTHOR_FIELDS}, ${FAVORITES_COUNT}
     FROM questions q
     JOIN users u ON q.author_id = u.id
     WHERE q.id = ?`,
    [id]
  );
  if (!rows[0]) return null;

  const isVoted = await Vote.hasVoted(userId, 'question', id);
  const isFavorited = userId ? await Favorite.exists(userId, id) : false;
  return formatQuestion(rows[0], isVoted, isFavorited);
}

async function findAll({ page = 1, pageSize = 10, search, tag, sort = 'latest', userId }) {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push('(q.title LIKE ? OR q.content LIKE ?)');
    const keyword = `%${search}%`;
    params.push(keyword, keyword);
  }

  if (tag) {
    conditions.push('JSON_CONTAINS(q.tags, JSON_QUOTE(?))');
    params.push(tag);
  }

  if (sort === 'unsolved') {
    conditions.push('q.is_solved = 0');
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderBy = SORT_OPTIONS[sort] || SORT_OPTIONS.latest;

  const [countRows] = await pool.query(
    `SELECT COUNT(*) AS total FROM questions q ${whereClause}`,
    params
  );
  const total = countRows[0].total;

  const offset = (page - 1) * pageSize;
  const [rows] = await pool.query(
    `SELECT q.*, ${AUTHOR_FIELDS}, ${FAVORITES_COUNT}
     FROM questions q
     JOIN users u ON q.author_id = u.id
     ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );

  const questionIds = rows.map((row) => row.id);
  const [featuredRows] = questionIds.length
    ? await pool.query(
        `SELECT a.id AS fa_id, a.content AS fa_content, a.question_id,
                a.votes AS fa_votes, a.is_accepted AS fa_is_accepted,
                a.created_at AS fa_created_at, a.updated_at AS fa_updated_at,
                u.id AS fa_author_id, u.username AS fa_author_username, u.avatar AS fa_author_avatar
         FROM answers a
         JOIN users u ON a.author_id = u.id
         JOIN (
           SELECT question_id,
             CAST(SUBSTRING_INDEX(GROUP_CONCAT(id ORDER BY is_accepted DESC, votes DESC, created_at ASC), ',', 1) AS UNSIGNED) AS top_id
           FROM answers
           WHERE question_id IN (?)
           GROUP BY question_id
         ) top ON a.id = top.top_id`,
        [questionIds]
      )
    : [[]];

  const featuredMap = new Map(featuredRows.map((r) => [r.question_id, r]));
  const votedIds = await Vote.getVotedTargetIds(userId, 'question', questionIds);
  const favoritedIds = await Favorite.getFavoritedQuestionIds(userId, questionIds);

  return {
    data: rows.map((row) => {
      const merged = { ...row, ...featuredMap.get(row.id) };
      return formatQuestion(merged, votedIds.has(row.id), favoritedIds.has(row.id));
    }),
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize) || 0,
    },
  };
}

async function findByIds(ids, userId) {
  if (!ids.length) return [];
  const [rows] = await pool.query(
    `SELECT q.*, ${AUTHOR_FIELDS}, ${FAVORITES_COUNT}
     FROM questions q
     JOIN users u ON q.author_id = u.id
     WHERE q.id IN (?)
     ORDER BY FIELD(q.id, ${ids.map(() => '?').join(',')})`,
    [ids, ...ids]
  );

  const votedIds = await Vote.getVotedTargetIds(userId, 'question', ids);
  const favoritedIds = await Favorite.getFavoritedQuestionIds(userId, ids);
  return rows.map((row) => formatQuestion(row, votedIds.has(row.id), favoritedIds.has(row.id)));
}

async function update(id, { title, content, tags }) {
  const fields = [];
  const values = [];
  if (title !== undefined) {
    fields.push('title = ?');
    values.push(title);
  }
  if (content !== undefined) {
    fields.push('content = ?');
    values.push(content);
  }
  if (tags !== undefined) {
    fields.push('tags = ?');
    values.push(JSON.stringify(tags));
  }
  if (!fields.length) return findById(id);

  await pool.query(`UPDATE questions SET ${fields.join(', ')} WHERE id = ?`, [...values, id]);
  return findById(id);
}

async function getPopularTags(limit = 20) {
  const [rows] = await pool.query(
    `SELECT tag, COUNT(*) AS count FROM (
       SELECT JSON_UNQUOTE(JSON_EXTRACT(q.tags, CONCAT('$[', n.n, ']'))) AS tag
       FROM questions q
       JOIN (SELECT 0 AS n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 UNION SELECT 4) n
       WHERE JSON_EXTRACT(q.tags, CONCAT('$[', n.n, ']')) IS NOT NULL
     ) tags_extracted
     WHERE tag IS NOT NULL AND tag != ''
     GROUP BY tag
     ORDER BY count DESC
     LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({ tag: r.tag, count: r.count }));
}

async function incrementViews(id) {
  await pool.query('UPDATE questions SET views = views + 1 WHERE id = ?', [id]);
}

async function deleteById(id) {
  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [qRows] = await connection.query(
      'SELECT author_id, votes FROM questions WHERE id = ?',
      [id]
    );
    const question = qRows[0];
    if (!question) {
      await connection.rollback();
      return false;
    }

    const [answerRows] = await connection.query(
      'SELECT author_id, votes, is_accepted FROM answers WHERE question_id = ?',
      [id]
    );

    await User.addPoints(question.author_id, publishQuestion, connection);
    if (question.votes > 0) {
      await User.deductPoints(
        question.author_id,
        question.votes * questionVoted,
        connection
      );
    }

    for (const answer of answerRows) {
      await User.deductPoints(answer.author_id, createAnswerPoints, connection);
      if (answer.is_accepted) {
        await User.deductPoints(answer.author_id, acceptAnswerPoints, connection);
      }
      if (answer.votes > 0) {
        await User.deductPoints(answer.author_id, answer.votes * answerVoted, connection);
      }
    }

    await connection.query(
      `DELETE v FROM votes v
       INNER JOIN answers a ON v.target_type = 'answer' AND v.target_id = a.id
       WHERE a.question_id = ?`,
      [id]
    );
    await connection.query(
      "DELETE FROM votes WHERE target_type = 'question' AND target_id = ?",
      [id]
    );
    await connection.query('DELETE FROM favorites WHERE question_id = ?', [id]);

    const [result] = await connection.query('DELETE FROM questions WHERE id = ?', [id]);

    await connection.commit();
    return result.affectedRows > 0;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

async function getAuthorId(id) {
  const [rows] = await pool.query('SELECT author_id FROM questions WHERE id = ?', [id]);
  return rows[0]?.author_id ?? null;
}

module.exports = {
  create,
  findById,
  findByIds,
  findAll,
  update,
  incrementViews,
  deleteById,
  getAuthorId,
  getPopularTags,
};
