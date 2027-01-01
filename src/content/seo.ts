import { msg } from '../i18n/core';

export const SITE_URL = 'https://opensourceitdocs.com';

export const HOME_TITLE = 'Free IT Policy Templates for Small Business | Open Source IT Docs';
export const HOME_DESCRIPTION =
  'Answer simple questions and download a plain-English set of IT and security policies for your business, in Word and PDF. Free, open source and no sign-up.';

/** The one pre-built page besides the start page, for people searching for templates. */
export const TEMPLATES_PAGE = {
  slug: 'it-policy-templates',
  title: 'Free IT Policy Templates for Small Businesses',
  description:
    'Free IT and security policy templates for small businesses: acceptable use, passwords, backups, incident response and more, filled in for you in Word and PDF.',
  h1: 'Free IT policy templates for small businesses',
  intro: [
    'Most small businesses get asked for IT policies before they have written any: by a new customer, an insurer, or a security questionnaire. This set covers the basics every business should have, written in plain English and filled in with your own details.',
  ],
  whoNeeds: 'Any business with staff, computers and customer information, especially one being asked to show its security policies for the first time.',
};

/** Plain statements of what the set does not do. Shown on the site and in the download's Read me file. */
export const NOT_COVERED: string[] = [
  msg('It is not a certification, and it is not written for a named framework. If a customer has asked for ISO 27001, SOC 2, HIPAA, Cyber Essentials or similar, you will need more than this set.'),
  msg('It does not set anything up for you. A policy says what you do; the readiness checklist lists what has to be true in practice before you rely on it.'),
];
