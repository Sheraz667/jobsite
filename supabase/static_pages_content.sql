-- Full content for About, Contact, Privacy Policy, Terms, Disclaimer and Editorial Policy.
-- Generated from src/content/staticPages.ts by scripts/static-pages-sql.ts. Run it once in the
-- Supabase SQL editor. It overwrites the current text of these six pages.

insert into public.static_pages (slug, title, intro, content_list, action_href, action_label, updated_at) values
  ($pg$about$pg$, $pg$About Us$pg$, $pg$<p>PakJobInfo is an independent Pakistani website that publishes job advertisements, university and college admissions, exam results and practical career guides in one place. Our goal is simple: help job seekers and students find genuine opportunities quickly, understand what each one requires, and reach the official source to apply.</p>
<h2>What we publish</h2>
<ul>
<li><strong>Government jobs</strong> announced by federal and provincial departments, public service commissions (FPSC, PPSC, SPSC, KPPSC, BPSC), autonomous bodies and testing services such as NTS, PTS and OTS.</li>
<li><strong>Private sector jobs</strong> from companies, banks, hospitals, schools and NGOs operating in Pakistan.</li>
<li><strong>Admissions</strong> for universities, medical and engineering colleges and other institutes.</li>
<li><strong>Results</strong> of recruitment tests and academic examinations, with links to the official result pages.</li>
<li><strong>Career guides</strong> that explain processes such as registering on job portals, preparing documents like domicile and PRC, and applying for youth and skills programmes.</li>
</ul>
<h2>How each listing is prepared</h2>
<p>We read the original advertisement or notice and write a clear summary of the posts, number of vacancies, qualification, age limit, domicile, location and closing date. Every listing links to the official advertisement or application page so you can confirm the details yourself. When a deadline passes, the listing is marked as closed. Our full process is described in our <a href="/editorial-policy">Editorial Policy</a>.</p>
<h2>What we are not</h2>
<p>PakJobInfo is not a recruitment agency and is not affiliated with any government department or employer. We never ask job seekers for money and we cannot influence any selection process. If anyone contacts you claiming to offer a job through PakJobInfo in exchange for a fee, it is a scam. Please read our <a href="/disclaimer">Disclaimer</a> for details.</p>
<h2>Get in touch</h2>
<p>If you notice a mistake, want to suggest an opportunity, or have a question about the website, please reach us through our <a href="/contact">Contact page</a>. We read every message and correct errors as soon as they are confirmed.</p>$pg$, $pg$[]$pg$::jsonb, null, null, now()),
  ($pg$contact$pg$, $pg$Contact Us$pg$, $pg$<p>We are happy to hear from job seekers, students, employers and readers. Please use the contact form below and choose the topic that best matches your message so it reaches the right place quickly.</p>
<h2>You can contact us about</h2>
<ul>
<li><strong>Corrections:</strong> a wrong deadline, qualification, link or any other detail in a job, admission or result listing. Please include the page link and the correct information with its official source.</li>
<li><strong>Suggestions:</strong> a job advertisement, admission notice or result you would like us to cover.</li>
<li><strong>Employers and institutions:</strong> requests to update or remove a listing about your organisation.</li>
<li><strong>Advertising and partnerships:</strong> sponsored placements and other business enquiries.</li>
<li><strong>Privacy requests:</strong> questions about the information described in our <a href="/privacy-policy">Privacy Policy</a>.</li>
</ul>
<h2>Response time</h2>
<p>We usually reply within two working days (Monday to Friday). Corrections that can be confirmed from an official source are normally applied the same day.</p>
<h2>Please note</h2>
<p>PakJobInfo does not recruit candidates and cannot check the status of your application, test or interview. For those questions please contact the department or organisation named in the official advertisement.</p>$pg$, $pg$[]$pg$::jsonb, $pg$https://docs.google.com/forms/d/e/1FAIpQLSdWBN6fBO-RPoO77wrMtMYrpBb6OtYwVG8oQQd91CsMYxLEZg/viewform?usp=header$pg$, $pg$Open contact form$pg$, now()),
  ($pg$privacy-policy$pg$, $pg$Privacy Policy$pg$, $pg$<p>This Privacy Policy explains what information PakJobInfo ("we", "us") collects when you visit pakjobinfo.com, how that information is used, and the choices you have. By using this website you agree to the practices described here.</p>
<h2>Information we collect</h2>
<ul>
<li><strong>Information you send us:</strong> if you use our contact form (provided through Google Forms), we receive the details you choose to enter, such as your name, email address and message. We use them only to reply to you and to improve the website.</li>
<li><strong>Usage information:</strong> like most websites, we and our service providers automatically receive technical information such as your IP address, browser type, device type, pages visited, referring page and the time of your visit.</li>
</ul>
<p>We do not ask visitors to create an account, and we do not collect CNIC numbers, bank details or other sensitive personal information.</p>
<h2>Cookies</h2>
<p>Cookies are small text files stored by your browser. We and our partners use cookies and similar technologies to keep the website working, measure traffic, understand which content is useful, and show advertising.</p>
<h2>Advertising and Google AdSense</h2>
<p>This website may show advertisements served by Google AdSense and other third-party advertising partners.</p>
<ul>
<li>Third-party vendors, including Google, use cookies to serve ads based on a user's prior visits to this website or other websites.</li>
<li>Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to this site and/or other sites on the Internet. This includes the DoubleClick cookie.</li>
<li>You may opt out of personalised advertising by visiting <a href="https://adssettings.google.com">Google Ads Settings</a>. You can also opt out of some third-party vendors' use of cookies for personalised advertising by visiting <a href="https://www.aboutads.info/choices/">www.aboutads.info</a>.</li>
<li>To learn more about how Google uses information from sites that use its services, see <a href="https://policies.google.com/technologies/partner-sites">How Google uses information from sites or apps that use our services</a>.</li>
</ul>
<p>Where required by law (for example for visitors from the European Economic Area or the United Kingdom), you will be asked for consent before personalised ads are shown.</p>
<h2>Analytics</h2>
<p>We use Google Tag Manager and Google Analytics to understand how visitors use the website, such as which pages are viewed most. These tools use cookies and collect information in aggregated form. You can prevent Google Analytics from using your data by installing the <a href="https://tools.google.com/dlpage/gaoptout">Google Analytics opt-out browser add-on</a>.</p>
<h2>How we use information</h2>
<ul>
<li>To operate, maintain and improve the website and its content.</li>
<li>To reply to messages and correction requests.</li>
<li>To measure traffic and show relevant advertising.</li>
<li>To protect the website against abuse, spam and security threats.</li>
</ul>
<p>We do not sell your personal information.</p>
<h2>Third-party links</h2>
<p>Listings link to official websites of departments, universities and employers. Those websites have their own privacy policies, and we are not responsible for their content or practices.</p>
<h2>Managing cookies</h2>
<p>You can block or delete cookies through your browser settings. Blocking cookies may affect some features of the website, but you can still read all listings and articles.</p>
<h2>Children's privacy</h2>
<p>This website is intended for a general audience and is not directed at children under 13. We do not knowingly collect personal information from children.</p>
<h2>Your rights</h2>
<p>You may ask us what personal information we hold about you from your messages, and ask us to correct or delete it, by contacting us through our <a href="/contact">Contact page</a>.</p>
<h2>Changes to this policy</h2>
<p>We may update this Privacy Policy from time to time. The date at the bottom of this page shows when it was last revised.</p>$pg$, $pg$[]$pg$::jsonb, null, null, now()),
  ($pg$terms$pg$, $pg$Terms & Conditions$pg$, $pg$<p>These Terms and Conditions govern your use of pakjobinfo.com. By accessing or using the website you agree to these terms. If you do not agree, please do not use the website.</p>
<h2>Use of the website</h2>
<ul>
<li>The website is provided for general information about jobs, admissions, results and careers in Pakistan.</li>
<li>You may read, share and link to our pages for personal, non-commercial use.</li>
<li>You must not copy or republish our content in bulk, scrape the website with automated tools, attempt to gain unauthorised access to any part of the website, or use it for any unlawful purpose.</li>
</ul>
<h2>Accuracy of information</h2>
<p>We prepare listings carefully from official and public sources, but advertisements can change, be corrected or be withdrawn by the issuing organisation. Information on this website is provided "as is" without any guarantee of completeness or accuracy. Always confirm the details with the official advertisement or the hiring organisation before applying or making any payment.</p>
<h2>No recruitment or guarantee</h2>
<p>PakJobInfo does not recruit candidates, conduct tests or make hiring decisions, and does not guarantee employment, admission or any result. Applications are submitted directly to the relevant organisation and are subject to its own rules.</p>
<h2>External links</h2>
<p>Our pages contain links to third-party websites, including official portals and advertisers. We do not control those websites and are not responsible for their content, availability or privacy practices.</p>
<h2>Advertising</h2>
<p>The website may display advertisements and clearly labelled sponsored content. An advertisement does not mean that we endorse the product, service or organisation shown.</p>
<h2>Intellectual property</h2>
<p>The design, logo, written summaries and guides on this website belong to PakJobInfo. Official advertisements, logos and trademarks of other organisations remain the property of their respective owners and are referenced for information purposes only.</p>
<h2>Limitation of liability</h2>
<p>To the fullest extent permitted by law, PakJobInfo is not liable for any loss or damage arising from the use of, or reliance on, information on this website, including missed deadlines, rejected applications or payments made to third parties.</p>
<h2>Changes</h2>
<p>We may update these terms at any time. Continued use of the website after changes are published means you accept the updated terms.</p>
<h2>Governing law</h2>
<p>These terms are governed by the laws of Pakistan.</p>
<h2>Contact</h2>
<p>Questions about these terms can be sent through our <a href="/contact">Contact page</a>.</p>$pg$, $pg$[]$pg$::jsonb, null, null, now()),
  ($pg$disclaimer$pg$, $pg$Disclaimer$pg$, $pg$<p>PakJobInfo is an independent job information and updates website. <strong>We are not a government website</strong>, and we are not affiliated with, endorsed by, or acting on behalf of any government department, public service commission, testing service, university, recruitment agency or employer.</p>
<h2>Public awareness only</h2>
<p>We publish job, admission and result information <strong>for public awareness only</strong>, so that job seekers and students can find opportunities in one place. Every listing points to the official source, and the official notice is always the final authority.</p>
<h2>Source of information</h2>
<p>Job, admission and result information on this website is collected from publicly available advertisements and the official websites of the organisations concerned, such as the National Jobs Portal (njp.gov.pk), public service commissions and universities. Some listings are gathered automatically from these official sources and are then reviewed and written up by our editors before they are published. We summarise the facts in our own words and link to the original source.</p>
<h2>Verify before you apply</h2>
<p>Deadlines, eligibility criteria, fees and other details can change after publication. Before applying, paying any fee or travelling for a test or interview, always confirm the details in the official advertisement or on the organisation's official website. The official notice always takes priority over any summary on this website.</p>
<h2>No fees, no recruitment</h2>
<ul>
<li>We do not recruit candidates or guarantee employment, admission or results.</li>
<li>We never charge job seekers any fee, and nobody is authorised to collect money on our behalf.</li>
<li>If someone asks you for money to secure a job, it is fraud. Report it to the organisation concerned and, where appropriate, to the FIA Cyber Crime Wing.</li>
</ul>
<h2>Logos and trademarks</h2>
<p>Names, logos and advertisements of organisations shown on this website belong to their owners and are used only to identify the source of an opportunity.</p>
<h2>Advertisements and external links</h2>
<p>This website displays third-party advertisements and links to external websites. We are not responsible for the content of those advertisements or websites.</p>
<p>If you believe any information on this website is incorrect, please let us know through our <a href="/contact">Contact page</a> so we can review and correct it.</p>$pg$, $pg$[]$pg$::jsonb, null, null, now()),
  ($pg$editorial-policy$pg$, $pg$Editorial Policy$pg$, $pg$<p>This policy explains how PakJobInfo selects, writes, checks and updates the information we publish. Our aim is to give readers accurate, useful and honest information they can rely on.</p>
<h2>What we publish</h2>
<p>We publish opportunities that have been announced publicly by the organisation offering them: government and private job advertisements, admission notices, test schedules and results. We do not publish listings that ask candidates to pay an agent, listings without an identifiable employer, or opportunities we cannot trace to an official or reputable source.</p>
<h2>Sources</h2>
<ul>
<li>Official websites of federal and provincial departments, public service commissions and testing services.</li>
<li>Official websites and social media accounts of universities, colleges and employers.</li>
<li>Advertisements published in national newspapers.</li>
</ul>
<p>Each listing links to its source so readers can check it themselves.</p>
<h2>How we write listings</h2>
<p>We write our own summary of each advertisement instead of copying it word for word. A listing normally covers the organisation, posts and number of vacancies, required qualification and experience, age limit, domicile or quota, job location, how to apply and the last date. Where a detail is not mentioned in the official notice, we leave it out rather than guess.</p>
<h2>Guides and articles</h2>
<p>Our career guides explain processes that job seekers and students commonly ask about, such as registering on job portals, preparing documents and applying for public programmes. Guides are based on official instructions and are updated when the process changes.</p>
<h2>Updates and corrections</h2>
<ul>
<li>When an organisation extends a deadline, issues a corrigendum or cancels an advertisement, we update the listing.</li>
<li>Listings whose deadline has passed are marked as closed and removed from active job lists.</li>
<li>If a reader reports an error, we check it against the official source and correct it promptly. Report errors through our <a href="/contact">Contact page</a>.</li>
</ul>
<h2>Independence and advertising</h2>
<p>Editorial decisions are not influenced by advertisers. Sponsored content is always labelled as "Sponsored", and advertisements are kept separate from listings and guides.</p>$pg$, $pg$[]$pg$::jsonb, null, null, now())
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
