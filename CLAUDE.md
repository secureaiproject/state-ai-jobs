# State AI Safety Jobs (stateaisafetyjobs.org)

A public job board for California and New York state roles working on frontier AI safety law (SB 53 and the RAISE Act). Maintained by Secure AI Project (SAIP). This repo is public, and GitHub Pages serves every file in it at https://stateaisafetyjobs.org/. A change pushed to `main` goes live in about a minute.

## How it works

- The role list isn't stored in this repo. `app.js` fetches a CSV published from the "Website feed | PUBLIC" tab of SAIP's tracker sheet (`FEED_URL` at the top of `app.js`) on every page load.
- Feed columns: State, Agency, Unit, Title, Relevance, Closes, Salary, Posting link, Public summary, Requirements. "Direct" rows go under "AI safety relevant roles in state government" and "Adjacent" rows under "AI safety adjacent roles in state government". `app.js` hides roles whose closing date has passed.
- Scheduled Claude tasks run by the tracker owner fill in the sheet, including the "Public summary" text. Hiding a role is done in the sheet: tick "Hide from website" (column Q). To change a role's wording, edit the sheet, not this repo.

## Files

- `index.html`: markup, styles and the Content-Security-Policy `<meta>` tag.
- `app.js`: CSV loading, parsing, filters and rendering. After editing it, bump the `?v=` number on its `<script>` tag in `index.html`, or visitors may keep the old copy for up to 10 minutes.
- `analytics.js`: loads PostHog for anonymous visit and click counts. Bump its `?v=` number too after editing it.
- `CNAME`: holds `stateaisafetyjobs.org`. Never delete or rename it: that takes the custom domain offline. The old domain, stateaijobs.org, redirects here through Porkbun's URL forwarding, not through this repo. Both domains are verified for the secureaiproject GitHub organization: keep their `_github-pages-challenge-secureaiproject` TXT records.
- `README.md`: a short public explanation for anyone browsing the repo.

## Rules

1. **Never show private tracker data.** The page may use only the ten feed columns above. Never link to, fetch or publish any other tab or column of the tracker, such as Why / evidence, Notes, alert or screened dates, or Classification. Never add the private spreadsheet ID, editor names or personal email addresses to this repo.
2. **Treat all feed text as untrusted.** Postings are screened by AI and go live without a human check. Insert feed values only through `esc()`, and links only through `safeUrl()`. Never use `innerHTML` with raw feed text.
3. **Keep the security policy working.** `index.html` sets a strict CSP: scripts only from this site (no inline `<script>` and no `onclick=` attributes), styles from this site or Google Fonts, the feed from docs.google.com and *.googleusercontent.com (the CSV redirects there), frames only from airtable.com, and analytics only from PostHog (us.i.posthog.com, us-assets.i.posthog.com). If a change needs a new outside host, add only that host to the CSP and say so in the commit message. Don't add other analytics or tracking tools without SAIP's sign-off.
4. **Keep drafts out of the repo.** Anything committed here is public on the website, including screenshots, notes and review files. Work on drafts in a branch or outside the repo.
5. **Keep analytics anonymous.** PostHog runs in cookieless mode with session recording and surveys off, and the PostHog project discards IP addresses. Never send names, emails, form answers or other personal data in events, and don't turn on session recording, identify() or cookies. Custom events are sent from `app.js` through `track()`: `posting_clicked`, `signup_opened`, `filter_changed`, `filters_reset`. If you add tracking, keep the footer line saying visits are counted anonymously accurate.
6. **Don't touch the tracker sheet, the scheduled tasks, the Airtable form or PostHog's settings** from website work unless the person you're working with owns them and asks.

## Wording

- SAIP doesn't hire for these agencies or place people. Say "talent database" (not "candidate list"), "Get updates" (not "Get matched"), and say we'll reach out about opportunities that could be a fit (not "we'll match you" or "we'll tell you about every role"). Keep the page neutral about individual roles: no explainers on why a team or role matters.
- People with questions before applying can email implementation@secureaiproject.org (linked in "Before you apply").
- Keep "Not affiliated with or endorsed by any state agency" in the footer.
- Keep the About note that role summaries are written with AI from each official posting.
- Who does what: the California and New York attorneys general enforce the laws. Cal OES receives California's critical safety incident reports. A new office at New York's Department of Financial Services administers the RAISE Act, which takes effect January 1, 2027. Don't call DFS or Cal OES "enforcers", and don't call these "the first" or "the only" state AI safety laws.
- Keep sentences short and plain. Use American spelling.

## Before publishing

Before editing, get the latest version of `main` from GitHub, since more than one person edits this site. Before publishing, show the person you're working with what changed and wait for their go-ahead.

Serve the folder locally (`python3 -m http.server 8000`, then open http://localhost:8000/) and check:

- The roles load from the live feed, the header figures fill in, and the browser console shows no errors, especially no Content-Security-Policy errors.
- If you changed tracking: the events show up in PostHog's Activity view. Local test visits are counted too, so keep testing light.
- The State and Field filters, the "Show all roles" reset and the "Requirements and how to apply" toggles work.
- "Sign up here" loads the Airtable form.
- The page works at 375px wide with no sideways scrolling, and in both light and dark mode.
- Keyboard: Tab reaches every control, and the focus ring is visible.

Then commit straight to `main`, with a message that says what changed. No pull request or second reviewer is needed. The change goes live in about a minute, so open https://stateaisafetyjobs.org/ afterward and check it. If something is wrong, revert the commit.
