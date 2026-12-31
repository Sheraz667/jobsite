// Prints recent jobs (drafts included), articles and categories as JSON, so the daily task can
// skip anything already on the site.  Usage: node scripts/ai-drafts/existing.mjs
import { requireToken, rpc } from './lib.mjs'

const content = await rpc('ai_existing_content', { token: requireToken() })
console.log(JSON.stringify(content, null, 2))
