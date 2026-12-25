import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  ImageRun,
  LevelFormat,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TabStopType,
  TextRun,
  WidthType,
} from 'docx';
import { sentences, t, ui } from '../i18n/core';
import type { Block, PolicyDoc } from '../content/blocks';
import { type DocMeta, dataUrlToBytes, fmtDate, inkOn, logoBox, spans } from './meta';

const hex = (c: string) => c.replace('#', '').toUpperCase();

export function buildDocx(doc: PolicyDoc, m: DocMeta): Document {
  const primary = hex(m.branding.primaryColor);
  const accent = hex(m.branding.accentColor);
  const accentInk = hex(inkOn(m.branding.accentColor));
  const font = m.branding.docFont;
  // Content width in twips: Letter 8.5in or A4 210mm, minus 1in margins.
  const contentW = m.letter ? 12240 - 2880 : 11906 - 2880;
  let listInstance = 0;

  const runs = (text: string, extra: { color?: string; size?: number; italics?: boolean } = {}) =>
    spans(text).map((s) => new TextRun({ text: s.text, bold: s.bold, ...extra }));

  const rule = { style: BorderStyle.SINGLE, size: 4, color: 'BFBFBF' };
  const cellBorders = { top: rule, bottom: rule, left: rule, right: rule };

  const mkTable = (head: string[], rows: string[][], widths?: number[]) => {
    const w = widths ?? head.map(() => 100 / head.length);
    const cols = w.map((p) => Math.round((p / 100) * contentW));
    const cell = (text: string, i: number, isHead: boolean) =>
      new TableCell({
        width: { size: cols[i], type: WidthType.DXA },
        borders: cellBorders,
        shading: isHead ? { type: ShadingType.CLEAR, color: 'auto', fill: accent } : undefined,
        margins: { top: 60, bottom: 60, left: 100, right: 100 },
        children: [
          new Paragraph({
            spacing: { after: 0 },
            children: isHead ? [new TextRun({ text, bold: true, color: accentInk })] : runs(text || ' '),
          }),
        ],
      });
    return new Table({
      width: { size: contentW, type: WidthType.DXA },
      columnWidths: cols,
      rows: [
        new TableRow({ tableHeader: true, children: head.map((t, i) => cell(t, i, true)) }),
        ...rows.map((r) => new TableRow({ cantSplit: true, children: r.map((t, i) => cell(t, i, false)) })),
      ],
    });
  };

  const spacer = () => new Paragraph({ spacing: { after: 120 }, children: [] });

  const block = (b: Block): (Paragraph | Table)[] => {
    switch (b.t) {
      case 'h':
        return [new Paragraph({ keepNext: true, spacing: { before: 280, after: 100 }, children: [new TextRun({ text: b.text, bold: true, size: 26, color: primary })] })];
      case 'h3':
        return [new Paragraph({ keepNext: true, spacing: { before: 200, after: 80 }, children: [new TextRun({ text: b.text, bold: true, size: 22 })] })];
      case 'p':
        return [new Paragraph({ spacing: { after: 140, line: 288 }, children: runs(b.text) })];
      case 'ul':
        return b.items.map((it) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 80, line: 276 }, children: runs(it) }));
      case 'ol': {
        const inst = ++listInstance;
        return b.items.map(
          (it) => new Paragraph({ numbering: { reference: 'num', level: 0, instance: inst }, spacing: { after: 80, line: 276 }, children: runs(it) }),
        );
      }
      case 'table':
        return [mkTable(b.head, b.rows, b.widths), spacer()];
      case 'note':
        return [
          new Paragraph({
            spacing: { before: 60, after: 160 },
            indent: { left: 200 },
            border: { left: { style: BorderStyle.SINGLE, size: 18, color: primary, space: 8 } },
            children: runs(b.text, { italics: true }),
          }),
        ];
    }
  };

  const logo = logoBox(m.branding, 160, 48);
  const headerChildren: (TextRun | ImageRun)[] = [];
  if (logo && m.branding.logo) {
    headerChildren.push(new ImageRun({ type: 'png', data: dataUrlToBytes(m.branding.logo), transformation: { width: logo.w, height: logo.h } }));
  } else {
    headerChildren.push(new TextRun({ text: m.company, bold: true, color: primary }));
  }
  headerChildren.push(new TextRun({ text: `\t${doc.code}  |  ${ui`Issued ${fmtDate(m.issued)}`}`, size: 16, color: '666666' }));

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

  const children: (Paragraph | Table)[] = [
    new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: m.company, size: 20, color: '666666' })] }),
    new Paragraph({ spacing: { after: 240 }, children: [new TextRun({ text: doc.title, bold: true, size: 40, color: primary })] }),
    mkTable([ui('Document control'), ''], control, [30, 70]),
    spacer(),
    ...doc.blocks.flatMap(block),
    ...(m.history.length
      ? [
          new Paragraph({ keepNext: true, spacing: { before: 360, after: 100 }, children: [new TextRun({ text: ui('Earlier versions'), bold: true, size: 26, color: primary })] }),
          mkTable(
            [ui('Version'), ui('Date'), ui('Description')],
            m.history.map((r) => [r.version, fmtDate(r.date), r.description]),
            [14, 24, 62],
          ),
        ]
      : []),
    new Paragraph({
      spacing: { before: 240 },
      children: [
        new TextRun({
          text: sentences(
            t`Generated with opensourceitdocs.com (templates ${m.templateVersion}).`,
            'This document is a starting point and is not legal advice. Have it reviewed against your own circumstances.',
          ),
          size: 14,
          color: '808080',
        }),
      ],
    }),
  ];

  return new Document({
    creator: m.company,
    title: doc.title,
    description: `${doc.code} issued ${m.issued}`,
    styles: { default: { document: { run: { font, size: 21 } } } },
    numbering: {
      config: [
        {
          reference: 'num',
          levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.START, style: { paragraph: { indent: { left: 400, hanging: 300 } } } }],
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: m.letter ? { width: 12240, height: 15840 } : { width: 11906, height: 16838 },
            margin: { top: 1440, bottom: 1300, left: 1440, right: 1440, header: 600, footer: 600 },
          },
        },
        headers: {
          default: new Header({
            children: [new Paragraph({ tabStops: [{ type: TabStopType.RIGHT, position: contentW - 20 }], children: headerChildren })],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                tabStops: [{ type: TabStopType.RIGHT, position: contentW - 20 }],
                children: [
                  new TextRun({ text: `${m.company}  |  ${doc.title}`, size: 16, color: '666666' }),
                  new TextRun({ children: ['\tPage ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES], size: 16, color: '666666' }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });
}

export async function docxBuffer(doc: PolicyDoc, m: DocMeta): Promise<Uint8Array> {
  return new Uint8Array(await Packer.toArrayBuffer(buildDocx(doc, m)));
}
