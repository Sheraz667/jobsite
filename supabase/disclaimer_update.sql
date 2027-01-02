-- Updates only the Disclaimer page text (public awareness, independent website, official sources).
-- Run once in the Supabase SQL editor. Other pages are not touched.
update public.static_pages
set intro = $pg$<p>PakJobInfo is an independent job information and updates website. <strong>We are not a government website</strong>, and we are not affiliated with, endorsed by, or acting on behalf of any government department, public service commission, testing service, university, recruitment agency or employer.</p>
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
<p>If you believe any information on this website is incorrect, please let us know through our <a href="/contact">Contact page</a> so we can review and correct it.</p>$pg$,
    updated_at = now()
where slug = 'disclaimer';
