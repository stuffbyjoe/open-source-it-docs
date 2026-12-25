import { getLang } from '../i18n/core';
import type { SavedBranding } from '../model/types';

export interface HistoryRow {
  version: string;
  date: string;
  description: string;
}

/** The plain look of every free document. A logo and colours from an older saved file replace it. */
export const PLAIN: SavedBranding = { logo: null, logoWidth: 0, logoHeight: 0, primaryColor: '#1F4E79', accentColor: '#DCE6F0', docFont: 'Arial' };

export interface DocMeta {
  company: string;
  legal: string;
  /** The day this set was made. It stands in for a version number. */
  issued: string;
  effective: string;
  owner: string;
  approver: string;
  nextReview: string;
  /** Versions recorded in an older saved file, if any */
  history: HistoryRow[];
  branding: SavedBranding;
  letter: boolean;
  templateVersion: string;
}

export function fmtDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(getLang() === 'en' ? 'en-GB' : getLang(), { day: 'numeric', month: 'long', year: 'numeric' });
}

export function addMonths(iso: string, months: number): string {
  const d = new Date((iso || new Date().toISOString().slice(0, 10)) + 'T12:00:00');
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

/** Split "**bold** text" into runs. */
export function spans(text: string): { text: string; bold: boolean }[] {
  return text
    .split('**')
    .map((t, i) => ({ text: t, bold: i % 2 === 1 }))
    .filter((s) => s.text.length > 0);
}

/** Pick dark or light text for a background colour. */
export function inkOn(hex: string): string {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.55 ? '#1A1A1A' : '#FFFFFF';
}

export function safeFileName(s: string): string {
  return s.replace(/[/:]/g, '-').replace(/[^\p{L}\p{N} ._-]+/gu, '').replace(/\s+/g, ' ').trim() || 'file';
}

export function dataUrlToBytes(url: string): Uint8Array {
  const b64 = url.split(',')[1] ?? '';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function logoBox(b: SavedBranding, maxW: number, maxH: number): { w: number; h: number } | null {
  if (!b.logo || !b.logoWidth || !b.logoHeight) return null;
  const s = Math.min(maxW / b.logoWidth, maxH / b.logoHeight, 1);
  return { w: Math.round(b.logoWidth * s), h: Math.round(b.logoHeight * s) };
}
