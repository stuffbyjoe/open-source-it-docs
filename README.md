<p align="center"><img src="public/brand/logo.svg" alt="Open Source IT Docs" height="64"></p>

# Open Source IT Docs

Free, open-source IT policies for very small businesses. Answer the questions and download a plain-English set of General IT policies in Word and PDF, with your company's name and answers written in. Your answers are saved, so you can come back, change one and download a new set.

Live at **[opensourceitdocs.com](https://opensourceitdocs.com)**. Want to see the output before answering anything? [Download an example set](https://opensourceitdocs.com/samples/example-general-it-policies.zip) (General IT policies for a made-up dental practice, Word and PDF).

![The start page of Open Source IT Docs](docs/screenshot.png)

## Why this exists

Small businesses get asked for written IT policies long before they can justify a consultant or a compliance platform: by a customer's supplier questionnaire, a cyber insurer, or an auditor. The usual options are an expensive consultant, a paid template pack full of `[COMPANY NAME]` placeholders, or a policy copied from somewhere else that describes a company that does not exist. This project writes a plain-English set from the business's own answers.

It is aimed at the businesses MSPs and one-person IT departments look after: under 50 staff, mostly Microsoft 365 or Google Workspace, often with an outside IT provider.

## What it writes

One General policy set, in English, in a plain design.

Files saved with an earlier version still open. A logo, colors and General version history already in the file still appear in the documents, and everything else in it is kept when the file is saved again (`npm run test:progress` checks this).

## How your data is handled

- **No backend for documents.** Policies are built in the browser (`src/generate/`). The text and the finished files are never uploaded.
- **No accounts and no database.** Answers stay in the browser, and every download includes a progress file to carry on next year.
- **No ads, no analytics, no third-party scripts.** The Content Security Policy in `public/_headers` only allows the site's own code.

## What it is not

- **Not legal advice**, and not a certification. The set is not written for a named framework. The site and every download list what it does not cover.
- **Not a substitute for doing the work.** Policies state your answers as fact. Pre-filled answers are marked "Suggested" until the user changes or confirms them, and every download includes a readiness checklist of what has to be true in practice.

## Who writes the content

The policy text is written and maintained by Joe Collins. It is based on the frameworks' own published requirements and guidance (NIST, HHS, NCSC, the EU texts and so on), not copied from licensed standards or commercial template packs. Corrections are welcome as issues: see [CONTRIBUTING.md](CONTRIBUTING.md).

## What a download contains

- 13 to 16 policies, depending on the answers: information security, acceptable use, access control, devices, remote work, data handling, backup, incident response, continuity, patching, suppliers, training, assets, retention, privacy, physical security
- A readiness checklist, partly generated from the user's own answers
- A staff acknowledgment log
- A progress file with the saved answers

Each download is a complete, dated set that replaces the one before.

## Working on it locally

Requires Node 22.

```sh
npm install
npm run dev            # http://localhost:5173
npm run build          # type-check and build to dist/
npm run test:refs      # check every cross-reference between documents (also run by test:generate)
npm run test:progress  # check that files saved by earlier versions still open and lose nothing
npm run test:i18n      # check that the site can be translated and that documents stay in English
npm run test:generate  # generate the set with sample answers into out/
npm run sample         # same, and refresh the example zip in public/samples/
```

No `.env` is needed. Copy `.env.example` to `.env` to try the optional features.

## Deploying (Netlify)

The repo deploys as-is: `netlify.toml` sets the build command, publish folder, Node version and redirects, and `public/_headers` sets the Content Security Policy and other security headers.

1. In Netlify, **Add new site → Import an existing project → GitHub →** your fork or copy of this repo. The build settings are read from `netlify.toml`.
2. Under **Site configuration → Environment variables**, add any of these (all optional):

   | Variable | What it does |
   | --- | --- |
   | `VITE_OPERATOR_NAME` | Who runs the site, named in the privacy notice, for example `Joe Collins, Bucharest, Romania`. |
   | `VITE_AFFILIATE_1PASSWORD_URL`, `VITE_AFFILIATE_BITDEFENDER_URL` | Your affiliate links. Each is shown only beside the question it helps with, while that answer is blank, and in a labeled side-panel card. Leave empty to hide. |
   | `VITE_DONATE_URL` | Shows the donate links. |
   | `VITE_REPO_URL` | Links to this repo from the footer. |
   | `DEEPL_API_KEY` | Translates the site during the production build. Mark it secret and do not add a `VITE_` prefix, which would publish it. See [Languages](#languages). |

   These are read at build time, so trigger a new deploy after changing them.
3. Under **Domain management**, add `opensourceitdocs.com` and `www.opensourceitdocs.com`, then either point the domain's nameservers to Netlify DNS or add the records Netlify shows at your registrar. HTTPS is issued automatically once DNS resolves.

### Turning on yearly review reminders

The workspace can offer an optional email reminder 335 days after a policy set is downloaded, about a month before its yearly review. It is off until you switch it on.

1. In [UniOne](https://unione.io), add and verify `opensourceitdocs.com` (SPF, DKIM and DMARC records) and create an API key.
2. Ask UniOne support to allow turning off open and click tracking for the account. The functions send `track_links: 0` and `track_read: 0`, because the site promises no tracking. They also set UniOne's unsubscribe link to the site's own stop link, so unsubscribing deletes the address.
3. In Netlify, add `UNIONE_API_KEY` (mark it secret, scope it to Functions) and `REMINDER_FROM`, for example `Open Source IT Docs <reminders@opensourceitdocs.com>`. If your UniOne account is on a regional host, also set `UNIONE_API_URL` (for example `https://eu1.unione.io/en/transactional/api/v1`).
4. Add `VITE_REMINDERS=on` and redeploy. The form, the privacy notice and the security page all switch on together.

How it works: `netlify/functions/reminder-signup.mts` (`POST /api/reminders`) stores the address in Netlify Blobs and sends a confirmation email. Nothing else is sent until the person confirms. `reminder-link.mts` handles the confirm and stop links; both show a page with a button, so mail scanners that open links cannot confirm or cancel. `reminder-send.mts` runs daily, sends reminders that are due and moves each one forward a year. Unconfirmed addresses are deleted after 7 days, the stop link deletes the address at once, and an address UniOne reports as unsubscribed, complained or invalid is deleted the next time we try to send. Only the email address, policy set name and dates are stored; answers and policies are never sent. To use a different email provider, change `sendMail()` in `netlify/lib/reminders.mts`.

Check the function code with `npx tsc -p netlify`.

### Trying a version on staging

Switch on branch deploys for a branch called `staging` (in Netlify under **Project configuration → Developer settings → Continuous deployment → Branches and deploy contexts**). Pushing to `staging` then builds a separate copy at `https://staging--<your site name>.netlify.app` and leaves the live site alone. Merge `staging` into `main` to go live.

Search engines are asked not to list the copy. Yearly reminders are off there, because Netlify shares stored data between all copies of a site.

### Languages

English is the source. The site can be shown in other languages; the policies are in English only. [site-translation](https://github.com/stuffbyjoe/site-translation) sends the site's own wording to DeepL while the live site or the `staging` branch is being built, and saves the result with the site. What people type never goes to DeepL. While another language is chosen, a notice at the top of every page says the documents will be in English (`src/components/EnglishDocsNotice.tsx`).

- **Settings** are in `translation.config.json`. The DeepL key is only ever in this site's own Netlify settings.
- **Choosing languages.** Edit `src/i18n/languages.json`. `on` shows a language to everyone, `preview` translates it but shows it only to people who open the site with `/?languages=preview`, and `off` skips it. A `from` date holds a language back until the first production build on or after that day. `/?languages=live` ends the preview.
- **Adding a language.** Put finished translations in a folder as `<code>.json` and run `npm run import-languages -- <folder>`. It copies only the text this site uses and lists what is still missing. Then set the language to `on`. DeepL fills any gaps during the build.
- **Cost.** A whole language takes roughly 22,000 characters if DeepL translates all of it, and DeepL's free plan allows 500,000 a month. Later builds reuse what the live site and staging have published and send only new or changed sentences, so going live does not pay for staging's translations again. Other branches and deploy previews never call DeepL. Don't put a password on staging: the build could not read its translations.
- **If DeepL is unavailable** or the allowance runs out, the build still succeeds. A language is offered once at least 98% of it is translated, and anything missing appears in English.
- **Correcting a translation.** Add `src/i18n/locales/<code>.json` with the English sentence as the key and your wording as the value. Keep markers such as `{0}`. These always win over DeepL.
The policy documents, the templates page and the example download are in English only.

### Affiliate links (no ads)

Affiliate links live in `src/lib/affiliates.ts`. Each one is tied to a question and shown only while the user's answer shows they need that kind of tool; generated documents never name a product. Every link carries `rel="sponsored"` and a visible disclosure, and the privacy notice explains them automatically when any link is configured.

The site shows no ads and loads no third-party scripts. The Content Security Policy in `public/_headers` only allows the site's own code, so adding any ad network or analytics script means changing the CSP, the Privacy and Security pages, and (for anything that sets cookies) adding a consent banner for EU and UK visitors.

## How the code is organized

| Piece | Where |
| --- | --- |
| Pages and form | `src/components/` |
| Questions, defaults, which framework each belongs to | `src/model/questions.ts` |
| Policy text, written as functions of the answers | `src/content/policies/` |
| Which documents are in the set | `src/content/policySet.ts` |
| Readiness checklist, acknowledgment log | `src/content/extras/` |
| Word, PDF and zip output | `src/generate/` |
| Translation | [site-translation](https://github.com/stuffbyjoe/site-translation), set up in `translation.config.json` and `src/i18n/` |
| Accessibility settings | [accessibility-menu](https://github.com/stuffbyjoe/accessibility-menu) |
| The two menus in the header | `src/components/HeaderMenus.tsx` |
| Saved answers (browser storage and progress files) | `src/lib/store.ts`, `src/lib/progressFile.ts` |
| Version history from files saved with an earlier version | `src/lib/earlierVersions.ts` |
| Yearly reminder emails (Netlify Functions) | `netlify/functions/`, `netlify/lib/reminders.mts` |
| Logo and icons | `public/brand/` |
| Security page, privacy notice and terms (wording follows the real setup; update them if you change how data is stored) | `src/components/SecurityInfo.tsx`, `src/components/PrivacyInfo.tsx` |

Documents are built entirely in the browser. The server stores nothing, except the email address and reminder date of people who ask for a yearly reminder.

### Search engines and the pre-built pages

`npm run build` also writes finished HTML so search engines, link previews and browsers without JavaScript see real content:

- `/` gets the start page built in, plus structured data (web application, how-to steps and FAQ). The app replaces it when JavaScript runs; returning visitors skip it without a flash.
- `/it-policy-templates/` lists what is in the set, for people searching for templates. It is plain HTML with no app script, and its button opens the app (`/?start=1`).
- The framework pages that used to be here redirect to it (see `netlify.toml`).
- `sitemap.xml` is generated with every page.
- `404.html` is a real "page not found" page. There is no catch-all redirect, since the app only uses `/` and `#hash` views, so unknown addresses return a proper 404 status.

Page titles, descriptions and copy live in `src/content/seo.ts`; the page layouts are in `src/prerender.tsx`; `scripts/prerender.mjs` writes the files. Keep titles under about 60 characters and descriptions under 160 so search results show them in full.

### Changing policy text

Edit the files in `src/content/policies/`. Every number and yes/no in the text should come from an answer (`c.a.<field>`); the `num`, `count`, `every` and `span` helpers in `src/content/blocks.ts` turn numbers into wording such as “five working days” or “every three months”. Bump `TEMPLATE_VERSION` in `src/content/policySet.ts` whenever wording changes, so each document shows which template text it was built from. Text shown on the site itself goes through the `t`, `ui` or `msg` helpers so it can be translated; check it with `npm run test:i18n`. Run `npm run test:generate` and read the output before opening a pull request.

Documents refer to each other by name, and the readiness checklist by code (`POL-03`). Codes are fixed, so a set may skip numbers. `npm run test:refs` fails if a document points to one that is not in the set.

What the set does not do lives in `NOT_COVERED` in `src/content/seo.ts`. It appears on the site and in the download's Read me file.

### Adding a question

1. Add the field to `Answers` in `src/model/types.ts`.
2. Give it a default and a form entry in `src/model/questions.ts`.
3. Use it in the policy text.

## Contributing and security

See [CONTRIBUTING.md](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Report security problems privately as described in [SECURITY.md](SECURITY.md); the same contact is published at `/.well-known/security.txt` (renew its `Expires` date before December 2027).

CI builds the site and generates the documents on each push and pull request, and Dependabot proposes dependency updates weekly.

## Known gaps

- Have a lawyer review the policy text, particularly breach-notification wording in `ops.ts`, and the site's own privacy notice and terms (`src/components/PrivacyInfo.tsx`).
- Open a few generated Word files in Microsoft Word.

## Licenses

Code: MIT, see `LICENSE`. Policy templates: CC BY 4.0, see `LICENSE-CONTENT`. The optional reading font is OpenDyslexic, under the SIL Open Font License. The templates are not legal advice.
