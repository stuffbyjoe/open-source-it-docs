/**
 * Build-time rendering. `npm run build` turns these into plain HTML files, so search
 * engines, link previews and browsers without JavaScript see the full text.
 * The start page is replaced by the live app when JavaScript runs; the templates
 * page stays static and links into the app.
 */
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import { Landing } from './components/Landing';
import { assemble } from './content/policySet';
import { HOME_DESCRIPTION, HOME_TITLE, NOT_COVERED, SITE_URL, TEMPLATES_PAGE } from './content/seo';
import { FAQ, STEPS } from './content/siteCopy';
import { defaultAnswers } from './model/questions';
import { config } from './lib/config';

export interface PageOut {
  path: string;
  title: string;
  description: string;
  body: string;
  jsonLd: object[];
  /** Whether the app script should load and take over */
  app: boolean;
  /** Keep out of search results and the sitemap */
  noindex?: boolean;
}

function Header({ home }: { home?: boolean }) {
  return (
    <header className="site">
      <a className="wordmark" data-no-highlight href="/" aria-label="Open Source IT Docs start page">
        <img className="logo-light" src="/brand/logo.svg" alt="Open Source IT Docs" width="281" height="64" />
        <img className="logo-dark" src="/brand/logo-white.svg" alt="Open Source IT Docs" width="281" height="64" />
      </a>
      <nav aria-label="Site">
        {!home && <a className="howlink" href="/">Start page</a>}
        <a className="howlink" href="/#how-it-works">How it works</a>
        <a className="howlink" href="/#security">Security</a>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="site">
      <div className="footer__cols">
        <p>
          Free and open source. The code is MIT licensed and the policy templates are CC BY 4.0.
          {config.repoUrl && (
            <>
              {' '}
              <a href={config.repoUrl} target="_blank" rel="noopener noreferrer">
                View the source
              </a>
              .
            </>
          )}
        </p>
        <p>
          <a href={`/${TEMPLATES_PAGE.slug}/`}>What is in the policy set</a>
        </p>
        <p>
          <a href="/#security">How we keep your information safe</a>
        </p>
        <p>
          <a href="/#privacy">Privacy and terms</a>
        </p>
        <p>These templates are not legal advice. Have your policies reviewed by a qualified adviser before relying on them.</p>
      </div>
    </footer>
  );
}

const html = (node: ReactNode) => renderToStaticMarkup(<>{node}</>);

const org = { '@type': 'Organization', name: 'Open Source IT Docs', url: SITE_URL, logo: `${SITE_URL}/brand/icon-512.png` };

export function renderHome(): PageOut {
  return {
    path: '/',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    app: true,
    body: html(
      <div className="prerendered">
        <Header home />
        <Landing onStart={() => undefined} />
        <Footer />
      </div>,
    ),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebApplication',
        name: 'Open Source IT Docs',
        url: `${SITE_URL}/`,
        description: HOME_DESCRIPTION,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Any (runs in a web browser)',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        publisher: org,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'HowTo',
        name: 'How to create IT policies for your business',
        step: STEPS.map(([name, text], i) => ({ '@type': 'HowToStep', position: i + 1, name, text })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  };
}

export function renderTemplates(): PageOut {
  const page = TEMPLATES_PAGE;
  const docs = assemble(defaultAnswers()).docs;
  const url = `${SITE_URL}/${page.slug}/`;

  return {
    path: `/${page.slug}/`,
    title: page.title,
    description: page.description,
    app: false,
    body: html(
      <>
        <Header />
        <main id="main" className="landing fw">
          <nav className="crumbs" aria-label="Breadcrumb">
            <a href="/">Open Source IT Docs</a> <span aria-hidden="true">/</span> <span>IT policy templates</span>
          </nav>
          <section className="fw__hero">
            <h1>{page.h1}</h1>
            {page.intro.map((t) => (
              <p key={t.slice(0, 30)} className="lede">
                {t}
              </p>
            ))}
            <p className="fw__who">
              <strong>Who needs it:</strong> {page.whoNeeds}
            </p>
            <p>
              <a className="btn btn--primary" data-no-highlight href="/?start=1">
                Start my policies
              </a>
            </p>
            <p className="help">Free, no sign-up, and your answers stay on your computer.</p>
          </section>

          <section className="simple fw__steps" aria-labelledby="fw-steps">
            <h2 id="fw-steps">How it works</h2>
            <ol className="simple__steps">
              {STEPS.slice(0, 3).map(([t, d]) => (
                <li key={t}>
                  <strong>{t}</strong>
                  <span>{d}</span>
                </li>
              ))}
            </ol>
          </section>

          <section className="fw__limits" aria-labelledby="fw-limits">
            <h2 id="fw-limits">What this set won’t do for you</h2>
            <ul>
              {NOT_COVERED.map((t) => (
                <li key={t.slice(0, 40)}>{t}</li>
              ))}
            </ul>
            <p className="help">Policies describe what you do. They only help if they are true, so check every answer, including the ones filled in for you.</p>
          </section>

          <section className="explain">
            <div>
              <h2>What is in the set</h2>
              <ol className="plain">
                {docs.map((d) => (
                  <li key={d.id}>{d.title}</li>
                ))}
              </ol>
              <p className="help">A Physical Security Policy is added if you handle health information, card payments or US government contract information.</p>
            </div>
            <div>
              <h2>What you will be asked</h2>
              <p>Questions about your business, who is responsible, how you work, backups, passwords, devices, updates, incidents, training and record keeping.</p>
            </div>
          </section>
        </main>
        <Footer />
      </>,
    ),
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: page.title,
        url,
        description: page.description,
        isAccessibleForFree: true,
        publisher: org,
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Open Source IT Docs', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: 'IT policy templates', item: url },
        ],
      },
    ],
  };
}

export function renderNotFound(): PageOut {
  return {
    path: '/404',
    title: 'Page not found | Open Source IT Docs',
    description: 'This page does not exist. Start your IT policies from the start page.',
    app: false,
    noindex: true,
    body: html(
      <>
        <Header />
        <main id="main" className="landing fw">
          <section className="fw__hero">
            <h1>Page not found</h1>
            <p className="lede">There is nothing at this address. It may have moved, or the link may have a typo.</p>
            <p>
              <a className="btn btn--primary" data-no-highlight href="/">
                Go to the start page
              </a>
            </p>
          </section>
        </main>
        <Footer />
      </>,
    ),
    jsonLd: [],
  };
}

export function renderAll(): PageOut[] {
  return [renderHome(), renderTemplates(), renderNotFound()];
}
