/**
 * Finds every piece of English that needs translating by reading the source code.
 * Nothing a customer types is ever here: values appear only as {0}, {1} and so on.
 *
 * A sentence with choices inside it is listed once per choice ("every month", "once a year"),
 * so each version is translated as a whole sentence.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseSync } from 'vite';

/** Files where every prose string is shown to people, with no marker needed. */
const CONTENT = [/^src\/content\//, /^src\/model\/questions\.ts$/];
/** Search-engine text for the pre-built pages, which are English only. */
const SEO = 'src/content/seo.ts';
const SKIP_PROPS = new Set(['id', 'key', 'value', 'type', 'code', 'ref', 'framework', 'slug', 'pack', 'primaryColor', 'accentColor', 'docFont', 'effectiveDate']);
/** What goes into the documents, which are in English only, so it is not sent for translation. */
const DOCUMENTS = [/^src\/content\/(policies|extras)\//, /^src\/content\/(blocks|policySet)\.ts$/, /^src\/generate\//, /^src\/lib\/earlierVersions\.ts$/];
const MARKERS = new Set(['t', 'ui', 'msg', 'tr', 'standIn']);

/** Product names, which are the same in every language. */
const NAMES = new Set(['Microsoft 365', 'Google Workspace', 'PDF']);
/** Leaves out codes such as "PR.AA", "Art. 28" and "UK", which must stay exactly as they are. */
const translatable = (s) => /\p{Ll}{3}/u.test(s) || / (to|at) /.test(s) || /^(Any|Yes|No|Low|Who|How)\b/.test(s);

const SENTENCE = Symbol('sentence');
const counted = (unit) => [`{} ${unit}`, `{} ${unit.replace(/s$/, '')}`];

export function collectStrings(root = '.') {
  const files = readdirSync(join(root, 'src'), { recursive: true })
    .map((f) => `src/${String(f).replaceAll('\\', '/')}`)
    .filter((f) => /\.tsx?$/.test(f) && !f.startsWith('src/i18n/core') && f !== 'src/prerender.tsx' && !DOCUMENTS.some((r) => r.test(f)))
    .sort();
  const found = new Map(); // key -> where
  const big = [];
  /** `marked` text was marked for translation by hand, so it is always kept. */
  const add = (key, where, marked = false) => {
    if (NAMES.has(key) || !(marked ? /\p{L}{2}/u : /./).test(key) || (!marked && !translatable(key.replace(/\{\d*\}/g, '')))) return;
    let n = 0;
    key = key.replace(/\{\}/g, () => `{${n++}}`);
    if (!found.has(key)) found.set(key, where);
  };

  for (const file of files) {
    const src = readFileSync(join(root, file), 'utf8');
    const { program, errors } = parseSync(file, src);
    if (errors.length) throw new Error(`${file}: ${errors[0].message}`);
    const consts = new Map();
    const collectConsts = (n) => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach(collectConsts);
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init) consts.set(n.id.name, consts.has(n.id.name) ? null : n.init);
      for (const k in n) collectConsts(n[k]);
    };
    collectConsts(program);

    /** Every form a hole can take. '{}' is a plain value. */
    const forms = (n, depth = 0) => {
      if (depth > 8) return ['{}'];
      switch (n.type) {
        case 'ParenthesizedExpression':
        case 'TSNonNullExpression':
          return forms(n.expression, depth + 1);
        case 'ConditionalExpression':
          return [...new Set([...forms(n.consequent, depth + 1), ...forms(n.alternate, depth + 1)])];
        case 'LogicalExpression':
          return n.operator === '||' ? [...new Set(['{}', ...forms(n.right, depth + 1)])] : ['{}'];
        case 'Literal':
          return n.value === '' ? [''] : ['{}'];
        case 'TaggedTemplateExpression':
          return n.tag.name === 't' ? template(n.quasi, depth + 1) : ['{}'];
        case 'CallExpression': {
          const a = n.arguments;
          if (n.callee.name === 't') return [a[0].value];
          if (n.callee.name === 'count') return counted(a[1].value);
          if (n.callee.name === 'every') return ['every month', 'once a year', 'every two years', 'every {} months'];
          if (n.callee.name === 'span') return [...counted('years'), ...counted('months')];
          return ['{}'];
        }
        case 'Identifier':
          return consts.get(n.name) ? forms(consts.get(n.name), depth + 1) : ['{}'];
        default:
          return ['{}'];
      }
    };
    const template = (quasi, depth = 0) => {
      let out = [quasi.quasis[0].value.cooked];
      quasi.expressions.forEach((e, i) => {
        const next = quasi.quasis[i + 1].value.cooked;
        out = out.flatMap((s) => forms(e, depth).map((f) => s + f + next));
      });
      return out;
    };

    const everything = CONTENT.some((r) => r.test(file));
    const where = (n) => `${file}:${src.slice(0, n.start).split('\n').length}`;
    const walk = (n, inHole = false, prop = '') => {
      if (!n || typeof n !== 'object') return;
      if (Array.isArray(n)) return n.forEach((x) => walk(x, inHole, prop));
      if (/^(ImportDeclaration|Export(All|Named)Declaration)$/.test(n.type) && n.source) return;
      if (/^TS(TypeAlias|Interface)Declaration$|^TSTypeAnnotation$|^TSTypeParameterInstantiation$/.test(n.type)) return;
      if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator)) return;
      if (n.type === 'TaggedTemplateExpression' && MARKERS.has(n.tag.name)) {
        if (!inHole) {
          const all = template(n.quasi);
          if (all.length > 12) big.push(`${where(n)} ${all.length} forms`);
          all.forEach((s) => add(s, where(n), !everything));
        }
        n.quasi.expressions.forEach((e) => walk(e, true));
        return;
      }
      if (n.type === 'CallExpression' && MARKERS.has(n.callee.name) && n.arguments[0]?.type === 'Literal') {
        // Inside a hole, t('…') is part of the sentence and already covered; the others stand alone.
        if (!(inHole && n.callee.name === 't')) add(n.arguments[0].value, where(n), !everything);
        return;
      }
      if (n.type === 'CallExpression' && !inHole && ['count', 'every', 'span'].includes(n.callee.name)) {
        forms(n).forEach((s) => add(s, where(n)));
        return;
      }
      // Whole sentences passed to sentences(…) are looked up one by one.
      if (n.type === 'CallExpression' && n.callee.name === 'sentences') return walk(n.arguments, false, SENTENCE);
      if (n.type === 'Property') {
        const name = n.key.name ?? n.key.value;
        if ((everything && SKIP_PROPS.has(name)) || (file === SEO && ['title', 'description', 'h1', 'intro', 'whoNeeds'].includes(name))) return;
        return walk(n.value, inHole, name);
      }
      const plain = n.type === 'Literal' ? n.value : n.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null;
      if ((everything || prop === SENTENCE) && !inHole && typeof plain === 'string' && prose(plain, file)) add(plain, where(n));
      for (const k in n) if (k !== 'type') walk(n[k], inHole, prop);
    };
    walk(program);
  }
  return { strings: [...found.keys()], where: found, big };
}

const CODE = /^(?:(?:POL|ADD|MAP)-[A-Z0-9]+(?:, )?)+$/;
function prose(s, file) {
  const x = s.trim();
  if (!x || CODE.test(x) || /^https?:|^[\d.,%+ -]+$|^#/.test(x)) return false;
  if (file === SEO) return /\s/.test(x) && /^It |^You |[.]$/.test(x);
  return /^[\p{Lu}“(*%\d]/u.test(x) || /\s/.test(x) || UNITS.has(x);
}
/** Units beside the number boxes in the form. */
const UNITS = new Set(['days', 'months', 'hours', 'years', 'minutes', 'characters']);

if (process.argv[1]?.endsWith('i18n-strings.mjs')) {
  const { strings, where, big } = collectStrings();
  if (process.argv.includes('--list')) for (const s of strings) console.log(`${where.get(s)}\t${s}`);
  console.log(`${strings.length} strings, ${strings.join('').length} characters`);
  for (const b of big) console.log(`many forms: ${b}`);
  for (const s of strings) if (s !== s.trim()) console.log(`leading or trailing space: ${where.get(s)} "${s}"`);
}
