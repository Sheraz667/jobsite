-- AI draft intake: lets the daily Claude task add DRAFT jobs and articles, nothing else.
--
-- Run this once in the Supabase SQL editor, AFTER creating the Vault secret:
--   select vault.create_secret('<a long random token>', 'ai_drafts_token');
-- The same token goes into the scheduled task's environment as AI_DRAFTS_TOKEN.
-- Without the secret every call below is refused.
--
-- The functions run as the table owner (security definer) but only after the token matches,
-- and they can only INSERT rows with status 'Draft'. They cannot publish, edit or delete.

-- 1. Columns -----------------------------------------------------------------------------
alter table public.jobs add column if not exists ai_generated boolean not null default false;
alter table public.blogs add column if not exists ai_generated boolean not null default false;
alter table public.blogs add column if not exists seo_title text;
alter table public.blogs add column if not exists seo_description text;
alter table public.blogs add column if not exists seo_keywords text[] not null default '{}';

-- 2. Token check -------------------------------------------------------------------------
create or replace function public.ai_drafts_token_ok(token text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  expected text;
begin
  select decrypted_secret into expected
  from vault.decrypted_secrets
  where name = 'ai_drafts_token'
  limit 1;
  return expected is not null and length(expected) >= 32 and token is not null and token = expected;
end;
$$;

revoke all on function public.ai_drafts_token_ok(text) from public, anon, authenticated;

-- 3. What already exists (for de-duplication), including drafts -------------------------
create or replace function public.ai_existing_content(token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.ai_drafts_token_ok(token) then
    raise exception 'invalid token' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'jobs', coalesce((
      select jsonb_agg(jsonb_build_object('slug', slug, 'title', title, 'department', department, 'source', official_source_url, 'deadline', deadline, 'status', status))
      from (select * from public.jobs where created_at > now() - interval '120 days' order by created_at desc limit 400) recent_jobs
    ), '[]'::jsonb),
    'blogs', coalesce((
      select jsonb_agg(jsonb_build_object('slug', slug, 'title', title, 'status', status))
      from (select * from public.blogs order by created_at desc limit 300) recent_blogs
    ), '[]'::jsonb),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('slug', slug, 'name', name)) from public.categories), '[]'::jsonb)
  );
end;
$$;

revoke all on function public.ai_existing_content(text) from public;
grant execute on function public.ai_existing_content(text) to anon, authenticated;

-- 4. Add a draft job -----------------------------------------------------------------------
create or replace function public.ai_submit_job_draft(token text, draft jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_slug text := lower(trim(draft->>'slug'));
  source_url text := nullif(trim(draft->>'official_source_url'), '');
begin
  if not public.ai_drafts_token_ok(token) then
    raise exception 'invalid token' using errcode = '42501';
  end if;
  if new_slug is null or new_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(new_slug) > 120 then
    raise exception 'invalid slug';
  end if;
  if coalesce(trim(draft->>'title'), '') = '' or coalesce(trim(draft->>'department'), '') = '' or coalesce(trim(draft->>'description'), '') = '' then
    raise exception 'title, department and description are required';
  end if;
  if source_url is null or source_url !~* '^https://' then
    raise exception 'official_source_url must be an https link';
  end if;
  if exists (select 1 from public.jobs where slug = new_slug or (official_source_url = source_url and lower(title) = lower(trim(draft->>'title')))) then
    return 'duplicate';
  end if;

  insert into public.jobs (
    external_id, title, slug, department, category_slug, description, qualification, domicile, bps_grade,
    employment_type, age_limit, experience, salary, location, province, city, vacancies, start_date, deadline,
    status, thumbnail_url, advertisement_url, official_apply_url, official_source_url, seo_title, seo_description,
    seo_keywords, additional_links, ai_generated
  ) values (
    'job-ai-' || (extract(epoch from clock_timestamp()) * 1000)::bigint || '-' || substr(md5(new_slug), 1, 6),
    left(trim(draft->>'title'), 200),
    new_slug,
    left(trim(draft->>'department'), 200),
    nullif(trim(draft->>'category_slug'), ''),
    draft->>'description',
    nullif(trim(draft->>'qualification'), ''),
    nullif(trim(draft->>'domicile'), ''),
    nullif(trim(draft->>'bps_grade'), ''),
    case when draft->>'employment_type' in ('Contract', 'Regular') then draft->>'employment_type' end,
    nullif(trim(draft->>'age_limit'), ''),
    nullif(trim(draft->>'experience'), ''),
    nullif(trim(draft->>'salary'), ''),
    nullif(trim(draft->>'location'), ''),
    nullif(trim(draft->>'province'), ''),
    nullif(trim(draft->>'city'), ''),
    case when (draft->>'vacancies') ~ '^[0-9]{1,5}$' then (draft->>'vacancies')::integer end,
    case when (draft->>'start_date') ~ '^\d{4}-\d{2}-\d{2}$' then (draft->>'start_date')::date end,
    case when (draft->>'deadline') ~ '^\d{4}-\d{2}-\d{2}$' then (draft->>'deadline')::date end,
    'Draft',
    nullif(trim(draft->>'thumbnail_url'), ''),
    nullif(trim(draft->>'advertisement_url'), ''),
    nullif(trim(draft->>'official_apply_url'), ''),
    source_url,
    left(nullif(trim(draft->>'seo_title'), ''), 70),
    left(nullif(trim(draft->>'seo_description'), ''), 170),
    coalesce((select array_agg(left(value, 60)) from jsonb_array_elements_text(coalesce(draft->'seo_keywords', '[]'::jsonb)) as keywords(value)), '{}'),
    coalesce(draft->'additional_links', '[]'::jsonb),
    true
  );
  return 'created';
end;
$$;

revoke all on function public.ai_submit_job_draft(text, jsonb) from public;
grant execute on function public.ai_submit_job_draft(text, jsonb) to anon, authenticated;

-- 5. Add a draft article -------------------------------------------------------------------
create or replace function public.ai_submit_blog_draft(token text, draft jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_slug text := lower(trim(draft->>'slug'));
begin
  if not public.ai_drafts_token_ok(token) then
    raise exception 'invalid token' using errcode = '42501';
  end if;
  if new_slug is null or new_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(new_slug) > 120 then
    raise exception 'invalid slug';
  end if;
  if coalesce(trim(draft->>'title'), '') = '' or coalesce(trim(draft->>'excerpt'), '') = '' or length(coalesce(draft->>'content', '')) < 1500 then
    raise exception 'title, excerpt and a full article are required';
  end if;
  if exists (select 1 from public.blogs where slug = new_slug or lower(title) = lower(trim(draft->>'title'))) then
    return 'duplicate';
  end if;

  insert into public.blogs (
    external_id, title, slug, excerpt, content, thumbnail_url, additional_links, related_article_ids, social_links,
    status, seo_title, seo_description, seo_keywords, ai_generated
  ) values (
    'blog-ai-' || (extract(epoch from clock_timestamp()) * 1000)::bigint || '-' || substr(md5(new_slug), 1, 6),
    left(trim(draft->>'title'), 200),
    new_slug,
    draft->>'excerpt',
    draft->>'content',
    nullif(trim(draft->>'thumbnail_url'), ''),
    coalesce(draft->'additional_links', '[]'::jsonb),
    '[]'::jsonb,
    '{}'::jsonb,
    'Draft',
    left(nullif(trim(draft->>'seo_title'), ''), 70),
    left(nullif(trim(draft->>'seo_description'), ''), 170),
    coalesce((select array_agg(left(value, 60)) from jsonb_array_elements_text(coalesce(draft->'seo_keywords', '[]'::jsonb)) as keywords(value)), '{}'),
    true
  );
  return 'created';
end;
$$;

revoke all on function public.ai_submit_blog_draft(text, jsonb) from public;
grant execute on function public.ai_submit_blog_draft(text, jsonb) to anon, authenticated;
