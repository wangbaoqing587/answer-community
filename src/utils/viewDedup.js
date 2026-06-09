const recentViews = new Map();
const TTL_MS = 5000;

function getViewKey(req, questionId) {
  const viewer = req.user?.id ?? req.ip ?? 'anonymous';
  return `${questionId}:${viewer}`;
}

function shouldRecordView(req, questionId) {
  const key = getViewKey(req, questionId);
  const now = Date.now();
  const expiresAt = recentViews.get(key);

  if (expiresAt && expiresAt > now) {
    return false;
  }

  recentViews.set(key, now + TTL_MS);
  return true;
}

module.exports = { shouldRecordView };
