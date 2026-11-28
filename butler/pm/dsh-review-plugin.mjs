import { reviewStatus, submitReview } from './codex-review.mjs'

export const name = 'tianshu-codex-review'
export const inject = ['tools']

const output = {
  schema: {
    type: 'object',
    additionalProperties: true,
    properties: { id: { type: 'string' }, status: { type: 'string' } },
    required: ['id', 'status'],
  },
  render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
}
const id = { type: 'string', description: 'Stable ID for one review request. Keep it for status and replay.' }

export function apply(ctx) {
  ctx.tools.register({
    name: 'tianshu_review_submit',
    description: 'Queue a read-only Codex review of one commit in the Tianshu repository. Only use when the user requests this review. Send a short question and the commit hash. If queued, use tianshu_review_status with the same ID to collect the review. Do not submit a new ID when a request is running or uncertain.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['id', 'commit', 'question'],
      properties: {
        id,
        commit: { type: 'string', description: 'Git commit hash in the Tianshu repository' },
        question: { type: 'string', description: 'The question Codex should answer, up to 2,000 characters' },
      },
    },
    output,
    execute: args => submitReview(args),
  })
  ctx.tools.register({
    name: 'tianshu_review_status',
    description: 'Get the status and final reply of a Tianshu Codex review. Wait up to 30 seconds per call. Keep the same task ID. Report a failed or uncertain status to the user rather than dispatching again.',
    parameters: {
      type: 'object', additionalProperties: false, required: ['id'],
      properties: { id, waitSeconds: { type: 'integer', minimum: 0, maximum: 30 } },
    },
    timeoutMs: 35000,
    output,
    execute: (args, context) => reviewStatus(args.id, args.waitSeconds, context.signal),
  })
}
