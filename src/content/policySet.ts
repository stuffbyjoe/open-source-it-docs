import type { Answers } from '../model/types';
import { type Ctx, type PolicyDoc, makeCtx } from './blocks';
import { tr } from '../i18n/core';
import { infosec, aup, access, devices, remote } from './policies/core';
import { data, backup, incident, continuity, patching } from './policies/ops';
import { vendors, training, assets, retention, privacy, physical } from './policies/governance';
import { gapReport } from './extras/gaps';
import { acknowledgementLog } from './extras/acknowledgement';

/** Bump when policy wording changes, so each document shows which template text it was built from. */
export const TEMPLATE_VERSION = '2026.12.3';

export interface GeneratedSet {
  ctx: Ctx;
  docs: PolicyDoc[];
}

/** Build the list of documents (content only) for a set of answers. */
export function assemble(answers: Answers): GeneratedSet {
  const c = makeCtx(answers);
  const fns: ((c: Ctx) => PolicyDoc)[] = [aup, access, devices];
  if (c.remote) fns.push(remote);
  fns.push(data, backup, incident, continuity, patching, vendors, training, assets, retention);
  if (c.personal) fns.push(privacy);
  if (c.cards || c.health || c.fci) fns.push(physical);

  // First pass to learn titles, then render the umbrella policy with the real list.
  const body = fns.map((f) => f(c)).sort((x, y) => x.code.localeCompare(y.code));
  c.docTitles = ['Information Security Policy', ...body.map((d) => d.title)];
  const docs = [infosec(c), ...body];
  docs.push(acknowledgementLog(c, docs), gapReport(c));
  for (const d of docs) d.title = tr(d.title);
  return { ctx: c, docs };
}
