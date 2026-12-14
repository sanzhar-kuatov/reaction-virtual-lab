// @vitest-environment node
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { hashText, translate } from '@/i18n';
import { RU } from '@/i18n/ru';

const SRC = join(__dirname, '../../src');
const CYR = /[А-Яа-яӘәҒғҚқҢңӨөҰұҮүІіҺһЁё]/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f: string) => {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) return p.endsWith('i18n') ? [] : files(p);
    return /\.tsx?$/.test(f) ? [p] : [];
  });
}

/** Kazakh text that is stored in records as data and translated only at display time. */
const STORED_VALUES = new Set(['түстің өзгеруі', 'газ бөлінуі', 'жарық пен жылу', 'жаңа зат пайда болды', 'бастапқы затты қайтаруға болады']);

function scan() {
  const wrapped: { text: string; where: string }[] = [];
  const unwrapped: string[] = [];
  for (const file of files(SRC)) {
    const src = readFileSync(file, 'utf8');
    if (!CYR.test(src)) continue;
    const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const where = (n: ts.Node) => `${relative(SRC, file)}:${sf.getLineAndCharacterOfPosition(n.getStart()).line + 1}`;
    const visit = (n: ts.Node) => {
      const isTr = ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === 'tr';
      if (isTr) {
        const a = (n as ts.CallExpression).arguments[0];
        if (a && (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a))) wrapped.push({ text: a.text, where: where(n) });
        else unwrapped.push(`${where(n)}: tr() needs a literal first argument`);
        (n as ts.CallExpression).arguments.slice(1).forEach(visit);
        return;
      }
      if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) && CYR.test(n.text) && !STORED_VALUES.has(n.text)) unwrapped.push(`${where(n)}: ${n.text.slice(0, 50)}`);
      if (ts.isTemplateExpression(n) && [n.head.text, ...n.templateSpans.map((x) => x.literal.text)].some((t) => CYR.test(t)))
        unwrapped.push(`${where(n)}: template ${n.getText().slice(0, 50)}`);
      if (n.kind === ts.SyntaxKind.JsxText && CYR.test(n.getText())) unwrapped.push(`${where(n)}: JSX ${n.getText().trim().slice(0, 50)}`);
      n.forEachChild(visit);
    };
    visit(sf);
  }
  return { wrapped, unwrapped };
}

describe('Орыс тіліндегі нұсқа', () => {
  const { wrapped, unwrapped } = scan();

  it('барлық қазақша мәтін tr() арқылы өтеді', () => {
    expect(unwrapped, unwrapped.join('\n')).toEqual([]);
  });

  it('әр tr() мәтінінің орысша аудармасы бар', () => {
    const missing = wrapped.filter((w) => RU[hashText(w.text)] === undefined).map((w) => `${w.where} [${hashText(w.text)}] ${w.text}`);
    expect(missing, missing.join('\n')).toEqual([]);
  });

  it('сақталған мәндердің де аудармасы бар', () => {
    for (const s of STORED_VALUES) expect(RU[hashText(s)], s).toBeDefined();
  });

  it('аудармадағы {0}, {1} орындары түпнұсқамен сәйкес', () => {
    const ph = (s: string) => (s.match(/\{\d+\}/g) ?? []).sort().join(',');
    const bad = wrapped.filter((w) => ph(w.text) !== ph(translate(w.text, 'ru'))).map((w) => `${w.where}: ${w.text}`);
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('пайдаланылмайтын аударма жоқ', () => {
    const used = new Set([...wrapped.map((w) => hashText(w.text)), ...[...STORED_VALUES].map(hashText)]);
    const stale = Object.keys(RU).filter((k) => !used.has(k));
    expect(stale).toEqual([]);
  });

  it('орысша аудармада қазақтың ерекше әріптері жоқ', () => {
    const kk = /[ӘәҒғҚқҢңӨөҰұҮүІіҺһ]/;
    const exceptions = new Set(['tnd0gs']); // author's name
    const bad = Object.entries(RU).filter(([k, v]) => kk.test(v) && !exceptions.has(k)).map(([k, v]) => `${k}: ${v}`);
    expect(bad, bad.join('\n')).toEqual([]);
  });
});
