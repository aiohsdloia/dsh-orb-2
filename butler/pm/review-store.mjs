import { openDb } from '../control-plane/src/db.mjs'

export const REVIEW_WINDOW_MS = 5 * 60 * 1000

export function openReviews() {
  const db = openDb()
  db.exec(`
    CREATE TABLE IF NOT EXISTS review_requests (
      id TEXT PRIMARY KEY,
      repo TEXT NOT NULL,
      commit_hash TEXT NOT NULL,
      question TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued',
      submitted_at INTEGER NOT NULL,
      claimed_at INTEGER,
      started_at INTEGER,
      finished_at INTEGER,
      thread_id TEXT,
      reply TEXT,
      error TEXT
    );
  `)
  return db
}

export function getReview(db, id) {
  const row = db.prepare('SELECT * FROM review_requests WHERE id = ?').get(id)
  if (!row) return null
  // A missing or late receipt must not requeue an attempt that may be running.
  const expired = ['dispatching', 'running'].includes(row.status)
    && row.claimed_at + REVIEW_WINDOW_MS <= Date.now()
  return {
    id: row.id,
    commit: row.commit_hash,
    status: expired ? 'uncertain' : row.status,
    submittedAt: row.submitted_at,
    claimedAt: row.claimed_at,
    startedAt: row.started_at,
    finishedAt: row.finished_at,
    threadId: row.thread_id,
    reply: row.reply,
    error: expired ? 'No terminal receipt within five minutes. Check again without resending.' : row.error,
  }
}

export function enqueueReview(db, { id, repo, commit, question }) {
  db.prepare(`
    INSERT INTO review_requests (id, repo, commit_hash, question, submitted_at)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING
  `).run(id, repo, commit, question, Date.now())
  const saved = db.prepare('SELECT repo, commit_hash, question FROM review_requests WHERE id = ?').get(id)
  if (saved.repo !== repo || saved.commit_hash !== commit || saved.question !== question) {
    throw new Error('Request ID already belongs to another review')
  }
  return getReview(db, id)
}

export function claimReview(db, id) {
  return db.prepare(`
    UPDATE review_requests SET status = 'dispatching', claimed_at = ?
    WHERE id = ? AND status = 'queued'
    RETURNING repo, commit_hash AS "commit", question
  `).get(Date.now(), id)
}

export function startReview(db, id, threadId) {
  db.prepare(`
    UPDATE review_requests SET status = 'running', started_at = ?, thread_id = ?
    WHERE id = ? AND status = 'dispatching'
  `).run(Date.now(), threadId, id)
}

export function finishReview(db, id, { status, reply = null, error = null }) {
  db.prepare(`
    UPDATE review_requests SET status = ?, reply = ?, error = ?, finished_at = ?
    WHERE id = ? AND status IN ('dispatching', 'running')
  `).run(status, reply, error, Date.now(), id)
}
