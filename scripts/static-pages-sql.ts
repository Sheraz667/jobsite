// Regenerates supabase/static_pages_content.sql from src/content/staticPages.ts.
// Run with Node 22.18+ (native TypeScript): node scripts/static-pages-sql.ts
import { writeFile } from 'node:fs/promises'
import { staticPages } from '../src/content/staticPages.ts'

const quote = (value: string | undefined) => {
  if (value === undefined || value === '') return 'null'
  if (value.includes('$pg$')) throw new Error('Content must not contain $pg$')
  return `$pg$${value}$pg$`
}

const rows = staticPages.map((page) => `  (${quote(page.slug)}, ${quote(page.title)}, ${quote(page.intro)}, ${quote(JSON.stringify(page.list))}::jsonb, ${quote(page.actionHref)}, ${quote(page.actionLabel)}, now())`)

const sql = `-- Full content for About, Contact, Privacy Policy, Terms, Disclaimer and Editorial Policy.
-- Generated from src/content/staticPages.ts by scripts/static-pages-sql.ts. Run it once in the
-- Supabase SQL editor. It overwrites the current text of these six pages.

insert into public.static_pages (slug, title, intro, content_list, action_href, action_label, updated_at) values
${rows.join(',\n')}
on conflict (slug) do update set
  title = excluded.title,
  intro = excluded.intro,
  content_list = excluded.content_list,
  action_href = excluded.action_href,
  action_label = excluded.action_label,
  updated_at = excluded.updated_at;

-- Rebuild the site (pre-rendered pages + sitemap) when pages, admissions/results or categories change.
-- Uses the same Vault secret (render_deploy_hook_url) as supabase/sitemap_deploy_hook.sql.
create or replace function public.trigger_static_rebuild()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  deploy_hook_url text;
begin
  select decrypted_secret into deploy_hook_url
  from vault.decrypted_secrets
  where name = 'render_deploy_hook_url'
  limit 1;

  if deploy_hook_url is not null and length(trim(deploy_hook_url)) > 0 then
    perform net.http_get(url := deploy_hook_url, timeout_milliseconds := 5000);
  else
    raise warning 'Render deploy hook is not configured in Supabase Vault.';
  end if;
  return null;
end;
$$;

revoke all on function public.trigger_static_rebuild() from public, anon, authenticated;

drop trigger if exists rebuild_site_after_static_page_change on public.static_pages;
create trigger rebuild_site_after_static_page_change
after insert or update or delete on public.static_pages
for each statement execute function public.trigger_static_rebuild();

drop trigger if exists rebuild_site_after_update_change on public.academic_updates;
create trigger rebuild_site_after_update_change
after insert or update or delete on public.academic_updates
for each statement execute function public.trigger_static_rebuild();

drop trigger if exists rebuild_site_after_category_change on public.categories;
create trigger rebuild_site_after_category_change
after insert or update or delete on public.categories
for each statement execute function public.trigger_static_rebuild();
`

await writeFile(new URL('../supabase/static_pages_content.sql', import.meta.url), sql)
console.log(`Wrote ${staticPages.length} pages to supabase/static_pages_content.sql`)
