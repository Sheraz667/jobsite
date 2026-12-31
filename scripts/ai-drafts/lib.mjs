// Shared helpers for the AI draft scripts. They call the Supabase functions defined in
// supabase/ai_drafts.sql, which only ever create rows with status 'Draft'.
import { readFileSync } from 'node:fs'

const config = JSON.parse(readFileSync(new URL('./config.json', import.meta.url), 'utf8'))

export function requireToken() {
  const token = process.env.AI_DRAFTS_TOKEN?.trim()
  if (!token) {
    console.error('AI_DRAFTS_TOKEN is not set. It must match the Supabase Vault secret "ai_drafts_token".')
    process.exit(1)
  }
  return token
}

export async function rpc(name, body) {
  const response = await fetch(`${config.supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { apikey: config.supabaseAnonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const text = await response.text()
  if (!response.ok) {
    let message = text
    try { message = JSON.parse(text).message ?? text } catch { /* keep raw text */ }
    throw new Error(`${name} failed (${response.status}): ${message}`)
  }
  return text ? JSON.parse(text) : null
}

export function slugify(text) {
  return String(text ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
    .replace(/-+$/g, '')
}
