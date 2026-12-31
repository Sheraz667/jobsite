# Daily drafts for PakJobInfo

You are preparing **draft** job listings and career guides for pakjobinfo.com, a Pakistani site
for government and private jobs, admissions and results. Everything you submit is saved as a
**Draft** that the site owner reviews before publishing. You cannot publish, edit or delete.

Accuracy matters more than volume: a wrong last date makes people miss real jobs. When you are
not sure of a fact, leave the job out.

## 0. Setup

```bash
npm ci                     # only if node_modules is missing
test -n "$AI_DRAFTS_TOKEN" || echo "AI_DRAFTS_TOKEN is not set"
export NODE_EXTRA_CA_CERTS="$PWD/automation/certs/official-sites-intermediates.pem"
```

If `AI_DRAFTS_TOKEN` is not set, stop and report that it must be added to the cloud environment's
environment variables (it is not something you can fix).

## 1. See what already exists

```bash
node scripts/ai-drafts/existing.mjs > existing.json
```

It lists recent jobs (drafts included), all articles and the job categories. Skip any job whose
official link or title + department is already there, and any article topic already covered.

## 2. Find new jobs (official sources only)

Check these, newest announcements first:

| Source | Where |
|---|---|
| National Job Portal (federal) | https://njp.gov.pk |
| FPSC | https://www.fpsc.gov.pk |
| PPSC (Punjab) | https://www.ppsc.gop.pk |
| SPSC (Sindh) | https://www.spsc.gov.pk |
| NTS | https://www.nts.org.pk |

How to read them: use the page reader, which prints the readable text and every link (advertisement
PDFs and images listed first), and saves PDFs or images with `--save`:

```bash
node scripts/ai-drafts/fetch-page.mjs https://njp.gov.pk/jobs/live
node scripts/ai-drafts/fetch-page.mjs "<pdf or image link>" --save ad-1.pdf
```

NJP and FPSC send an incomplete certificate chain; `NODE_EXTRA_CA_CERTS` from step 0 supplies the
missing official intermediates, so certificate checks stay fully on. **Never disable certificate
verification** (no `-k`, `--insecure` or `NODE_TLS_REJECT_UNAUTHORIZED=0`). If a site still cannot be
reached (PPSC may refuse connections from outside Pakistan), skip it, use the others, and name it
in the report. PPSC jobs are often also listed on NJP.

Rules:
- Use **only** the organisation's own website or its official advertisement (PDF or image on the
  official site). Never copy from other job websites, blogs or social media pages.
- Take **every date exactly from the official notice**. If the last date is missing, unclear or
  already passed, skip the job.
- Pick up to **8 new jobs** a day, preferring ones with the latest closing dates and most posts.
- Do not include jobs that ask candidates to pay an agent, or with no identifiable employer.

## 3. Write each job

Write in clear, simple English for Pakistani job seekers, **in your own words** — never paste the
advertisement text. Fields (JSON):

| Field | Rule |
|---|---|
| `title` | Post name as in the notice, e.g. `Lecturer (Chemistry) BS-17` |
| `slug` | lowercase-with-hyphens, include organisation, post, city and year, e.g. `ppsc-lecturer-chemistry-jobs-2027-lahore` |
| `department` | Organisation, e.g. `Punjab Public Service Commission` |
| `category_slug` | One of the category slugs from `existing.json` (`government` for public sector, the private one otherwise) |
| `description` | **150–350 words of HTML** using only `<p>`, `<h2>`, `<h3>`, `<ul>`, `<ol>`, `<li>`, `<strong>`, `<em>`, `<a>`. Cover: who is hiring and why it matters, posts and vacancies, eligibility, how to apply step by step, test/interview if stated, and one line telling readers to confirm details on the official notice. Add one internal link to a related guide from `existing.json` when one fits, as `<a href="/blogs/<slug>/">…</a>`. |
| `qualification`, `age_limit`, `experience`, `domicile`, `bps_grade`, `salary` | Only when the notice states them. Otherwise leave out. |
| `employment_type` | `Regular` or `Contract`, only if stated |
| `vacancies` | Number, only if stated |
| `province`, `city`, `location` | From the notice |
| `start_date`, `deadline` | `YYYY-MM-DD`, exactly from the notice (`deadline` is required) |
| `official_source_url` | **Required**, https link to the official notice/page you read |
| `official_apply_url` | https link where candidates apply, if different |
| `advertisement_url` | https link to the official advertisement PDF/image, if any |
| `seo_title` | Up to 60 characters: post + organisation + year + city, e.g. `PPSC Lecturer Chemistry Jobs 2027 Lahore – Apply` |
| `seo_description` | 140–155 characters: posts, key eligibility and the last date, ending with a reason to click |
| `seo_keywords` | 4–8 phrases people actually search, e.g. `["ppsc jobs 2027", "lecturer jobs punjab", "chemistry lecturer jobs"]` |

## 4. Career guide drafts (Mondays and Thursdays only)

On Mondays and Thursdays also write **one** guide on a topic job seekers in Pakistan search for
and that `existing.json` does not cover yet, for example: preparing for a PPSC/FPSC/NTS test,
writing a CV for government jobs, getting a domicile or police character certificate, common
interview questions, applying on NJP, eligibility rules such as age relaxation.

| Field | Rule |
|---|---|
| `title`, `slug` | Clear, search-friendly; slug lowercase-with-hyphens |
| `excerpt` | 1–2 plain sentences (no links) |
| `content` | **900–1500 words of HTML** (same tags as above): an intro, `<h2>` sections that match what people search, numbered steps where a process is described, official links for every procedure, and 2–3 internal links to related guides or `/jobs/`, `/admissions/`, `/results/`. Practical, specific to Pakistan, no filler. |
| `seo_title`, `seo_description`, `seo_keywords` | Same rules as jobs |

Only state procedures, fees and documents you confirmed on an official website, and link to it.

## 5. Submit

Save everything to `drafts.json` in this shape and submit:

```json
{ "jobs": [ { "title": "...", "slug": "...", "...": "..." } ], "articles": [ { "title": "...", "...": "..." } ] }
```

```bash
node scripts/ai-drafts/submit.mjs drafts.json
```

The script checks each draft and reports CREATED, DUPLICATE and REJECTED. Fix rejected drafts if
the reason is fixable (for example a missing field you can find on the official page) and submit
again; otherwise leave them out. Do not commit `existing.json` or `drafts.json`, and do not change
any other file in the repository.

## 6. Finish with a short report

List the drafts created (title and official link), anything skipped and why, and any source that
could not be reached.
