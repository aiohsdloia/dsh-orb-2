import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { claimReview, enqueueReview, finishReview, getReview, openReviews, REVIEW_WINDOW_MS, startReview } from '../../pm/review-store.mjs'

const dataDir = fileURLToPath(new URL('../data/', import.meta.url))
mkdirSync(dataDir, { recursive: true })
const testDir = mkdtempSync(join(dataDir, 'review-test-'))
process.env.BUTLER_DB = join(testDir, 'control.db')
const sender = openReviews()
const worker = openReviews()
try {
  const req = { id: 'one', repo: 'steward', commit: 'abcdef1', question: 'check docs' }
  assert.equal(enqueueReview(sender, req).status, 'queued')
  assert.deepEqual({ ...claimReview(worker, req.id) }, { repo: req.repo, commit: req.commit, question: req.question })
  assert.equal(enqueueReview(sender, req).status, 'dispatching')
  assert.equal(claimReview(sender, req.id), undefined)
  assert.throws(() => enqueueReview(sender, { ...req, question: 'different task' }), /already belongs/)
  assert.equal(getReview(sender, req.id).startedAt, null)

  startReview(worker, req.id, 'test-thread')
  assert.equal(getReview(sender, req.id).status, 'running')
  worker.prepare('UPDATE review_requests SET claimed_at = ? WHERE id = ?').run(Date.now() - REVIEW_WINDOW_MS, req.id)
  assert.equal(getReview(sender, req.id).status, 'uncertain')
  assert.equal(claimReview(sender, req.id), undefined)

  finishReview(worker, req.id, { status: 'replied', reply: 'Verified' })
  assert.equal(getReview(sender, req.id).reply, 'Verified')
  assert.equal(getReview(sender, req.id).status, 'replied')
  assert.equal(getReview(sender, req.id).threadId, 'test-thread')
  assert.equal(claimReview(worker, req.id), undefined)
  console.log('PASS review inbox: claim, replay, status, late reply')
} finally {
  worker.close()
  sender.close()
  for (const file of ['control.db', 'control.db-shm', 'control.db-wal']) rmSync(join(testDir, file), { force: true })
  rmdirSync(testDir)
}
