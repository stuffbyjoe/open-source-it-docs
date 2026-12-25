import type { Content, TDocumentDefinitions, TableCell } from 'pdfmake/interfaces';
import { sentences, t, ui } from '../i18n/core';
import type { Block, PolicyDoc } from '../content/blocks';
import { type DocMeta, fmtDate, inkOn, logoBox, spans } from './meta';

/** Builds a pdfmake document definition. Rendering happens in pdfRender (browser) or the test script (Node). */
export function buildPdf(doc: PolicyDoc, m: DocMeta): TDocumentDefinitions {
  const primary = m.branding.primaryColor;
  const accent = m.branding.accentColor;
  const accentInk = inkOn(accent);
  const inline = (text: string) => spans(text).map((s) => ({ text: s.text, bold: s.bold }));

  const layout = {
    hLineWidth: () => 0.5,
    vLineWidth: () => 0.5,
    hLineColor: () => '#BFBFBF',
    vLineColor: () => '#BFBFBF',
    paddingLeft: () => 5,
    paddingRight: () => 5,
    paddingTop: () => 3,
    paddingBottom: () => 3,
  };

  const mkTable = (head: string[], rows: string[][], widths?: number[]): Content => ({
    table: {
      headerRows: 1,
      dontBreakRows: true,
      widths: (widths ?? head.map(() => 100 / head.length)).map((w) => `${w}%`),
      body: [
        head.map((h): TableCell => ({ text: h, bold: true, color: accentInk, fillColor: accent })),
        ...rows.map((r) => r.map((t): TableCell => ({ text: inline(t || ' ') }))),
      ],
    },
    layout,
    margin: [0, 2, 0, 10],
  });

  const block = (b: Block): Content => {
    switch (b.t) {
      case 'h':
        return { text: b.text, style: 'h', headlineLevel: 1 } as Content;
      case 'h3':
        return { text: b.text, bold: true, margin: [0, 8, 0, 4] };
      case 'p':
        return { text: inline(b.text), margin: [0, 0, 0, 7], lineHeight: 1.2 };
      case 'ul':
        return { ul: b.items.map((i) => ({ text: inline(i), margin: [0, 0, 0, 3], lineHeight: 1.15 })), margin: [0, 0, 0, 7] };
      case 'ol':
        return { ol: b.items.map((i) => ({ text: inline(i), margin: [0, 0, 0, 3], lineHeight: 1.15 })), margin: [0, 0, 0, 7] };
      case 'table':
        return mkTable(b.head, b.rows, b.widths);
      case 'note':
        return {
          table: { widths: [3, '*'], body: [[{ text: '', fillColor: primary }, { text: inline(b.text), italics: true, color: '#404040', margin: [6, 2, 0, 2] }]] },
          layout: 'noBorders',
          margin: [0, 2, 0, 10],
        };
    }
  };

  const control: string[][] = [
    [ui('Document'), `${doc.code}  ${doc.title}`],
    [ui('Issued'), fmtDate(m.issued)],
    [ui('Effective date'), fmtDate(m.effective)],
    [ui('Owner'), m.owner],
    [ui('Approved by'), m.approver],
    [ui('Next review'), fmtDate(m.nextReview)],
    [ui('Applies to'), m.legal],
  ];
  control.push([ui('Classification'), ui('Internal')]);

  const logo = logoBox(m.branding, 130, 36);
  // pdfmake calls the header and footer later, so their text is settled now.
  const docLine = `${doc.code}  |  ${ui`Issued ${fmtDate(m.issued)}`}`;
  const madeWith = sentences(t`Generated with opensourceitdocs.com (templates ${m.templateVersion}).`, 'A starting point, not legal advice.');

  return {
    pageSize: m.letter ? 'LETTER' : 'A4',
    pageMargins: [64, 78, 64, 60],
    info: { title: doc.title, author: m.company, subject: `${doc.code} issued ${m.issued}` },
    defaultStyle: { font: 'Roboto', fontSize: 10, color: '#1A1A1A' },
    styles: { h: { fontSize: 13, bold: true, color: primary, margin: [0, 12, 0, 5] } },
    header: () => ({
      margin: [64, 28, 64, 0],
      columns: [
        logo && m.branding.logo
          ? { image: m.branding.logo, width: logo.w * 0.75, height: logo.h * 0.75 }
          : { text: m.company, bold: true, color: primary },
        { text: docLine, alignment: 'right', fontSize: 8, color: '#666666', margin: [0, 4, 0, 0] },
      ],
    }),
    footer: (page: number, pages: number) => ({
      margin: [64, page === pages ? 12 : 20, 64, 0],
      stack: [
        ...(page === pages
          ? [{ text: madeWith, fontSize: 7, color: '#808080', margin: [0, 0, 0, 3] as [number, number, number, number] }]
          : []),
        {
          columns: [
            { text: `${m.company}  |  ${doc.title}`, fontSize: 8, color: '#666666' },
            { text: `Page ${page} of ${pages}`, alignment: 'right' as const, fontSize: 8, color: '#666666' },
          ],
        },
      ],
    }),
    // Keep headings with the content that follows them.
    pageBreakBefore: (node, q) => {
      const n = node as unknown as { headlineLevel?: number };
      return n.headlineLevel === 1 && q.getFollowingNodesOnPage().length === 0;
    },
    content: [
      { text: m.company, fontSize: 10, color: '#666666' },
      { text: doc.title, fontSize: 20, bold: true, color: primary, margin: [0, 2, 0, 12] },
      mkTable([ui('Document control'), ''], control, [30, 70]),
      { text: '', margin: [0, 4, 0, 0] },
      ...doc.blocks.map(block),
      ...(m.history.length
        ? [
            { text: ui('Earlier versions'), style: 'h', margin: [0, 18, 0, 5] } as Content,
            mkTable([ui('Version'), ui('Date'), ui('Description')], m.history.map((r) => [r.version, fmtDate(r.date), r.description]), [14, 24, 62]),
          ]
        : []),
    ],
  };
}
