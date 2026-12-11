#!/usr/bin/env node
// Downloads banner / character / weapon data from the paimon.moe GitHub repo
// and writes a compact JSON file used by the calculator.
//
// The source files are JavaScript modules. We never execute them: they are
// parsed with acorn and only literal values are extracted from the AST.
//
// Usage: npm run update-data            (download fresh copies)
//        npm run update-data -- --offline (reuse files in .cache/paimon)

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as acorn from 'acorn';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, '.cache', 'paimon');
const OUT = join(ROOT, 'src', 'data', 'generated', 'paimon.json');
const BASE = 'https://raw.githubusercontent.com/MadeBaruna/paimon-moe/main/';

const FILES = {
  banners: 'src/data/banners.js',
  characters: 'src/data/characters.js',
  weapons: 'src/data/weaponList.js',
  ru: 'src/locales/items/ru.json',
};

const offline = process.argv.includes('--offline');

async function download(url) {
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } catch (err) {
    // Node's fetch ignores HTTPS_PROXY; curl respects it. Fall back to curl.
    try {
      return execFileSync('curl', ['-sfL', url], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    } catch {
      throw new Error(`Failed to download ${url}: ${err.message}`);
    }
  }
}

async function fetchFile(rel) {
  const target = join(CACHE, rel.replaceAll('/', '__'));
  if (!offline) {
    const text = await download(BASE + rel);
    await mkdir(CACHE, { recursive: true });
    await writeFile(target, text);
    return text;
  }
  if (!existsSync(target)) throw new Error(`--offline: ${target} is missing, run without --offline first`);
  return readFile(target, 'utf8');
}

/** Converts an AST node into plain JSON. Non-literal nodes become marker strings. */
function toValue(node) {
  switch (node.type) {
    case 'ObjectExpression': {
      const obj = {};
      for (const prop of node.properties) {
        if (prop.type !== 'Property') continue; // spreads are ignored
        const key = prop.key.type === 'Identifier' ? prop.key.name : String(prop.key.value);
        obj[key] = toValue(prop.value);
      }
      return obj;
    }
    case 'ArrayExpression':
      return node.elements.map((el) => (el ? toValue(el) : null));
    case 'Literal':
      return node.value;
    case 'TemplateLiteral':
      return node.expressions.length === 0 ? node.quasis.map((q) => q.value.cooked).join('') : null;
    case 'UnaryExpression':
      if (node.operator === '-' && node.argument.type === 'Literal') return -node.argument.value;
      return null;
    case 'MemberExpression': {
      const obj = node.object.type === 'Identifier' ? node.object.name : '?';
      const prop = node.property.type === 'Identifier' ? node.property.name : String(node.property.value);
      return `${obj}.${prop}`;
    }
    case 'Identifier':
      return `$${node.name}`;
    default:
      return null;
  }
}

/** Finds `export const <name> = {...}` in a module source and returns it as JSON. */
function extractExport(source, name) {
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
  for (const stmt of ast.body) {
    if (stmt.type !== 'ExportNamedDeclaration' || !stmt.declaration) continue;
    for (const decl of stmt.declaration.declarations ?? []) {
      if (decl.id.name === name) return toValue(decl.init);
    }
  }
  throw new Error(`export const ${name} not found`);
}

const tail = (marker) => (typeof marker === 'string' ? marker.split('.').pop() : null);
const day = (s) => s.slice(0, 10);

const ELEMENTS_RU = { Anemo: 'Анемо', Geo: 'Гео', Electro: 'Электро', Dendro: 'Дендро', Hydro: 'Гидро', Pyro: 'Пиро', Cryo: 'Крио' };

/** Russian name from the paimon.moe locale; Traveler elements missing there are named by pattern. */
function russianName(name, ru) {
  if (ru[name] && !ru[name].includes('#{')) return ru[name];
  const traveler = name.match(/^Traveler \((\w+)\)$/);
  return traveler && ELEMENTS_RU[traveler[1]] ? `Путешественник (${ELEMENTS_RU[traveler[1]]})` : undefined;
}

async function main() {
  console.log(offline ? 'Using cached files…' : 'Downloading from paimon.moe repo…');
  const [bannersSrc, charactersSrc, weaponsSrc, ruSrc] = await Promise.all([
    fetchFile(FILES.banners),
    fetchFile(FILES.characters),
    fetchFile(FILES.weapons),
    fetchFile(FILES.ru),
  ]);

  const rawBanners = extractExport(bannersSrc, 'banners');
  const rawCharacters = extractExport(charactersSrc, 'characters');
  const rawWeapons = extractExport(weaponsSrc, 'weaponList');
  const ru = JSON.parse(ruSrc);

  const characters = Object.values(rawCharacters)
    .filter((c) => c && c.id && c.rarity)
    .map((c) => ({
      id: c.id,
      name: c.name,
      nameRu: russianName(c.name, ru),
      rarity: c.rarity,
      element: tail(c.element),
      weapon: tail(c.weapon),
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const weapons = Object.values(rawWeapons)
    .filter((w) => w && w.id && w.rarity)
    .map((w) => ({
      id: w.id,
      name: w.name,
      nameRu: ru[w.name],
      rarity: w.rarity,
      type: tail(w.type),
      source: w.source ?? 'unknown',
    }))
    .sort((a, b) => a.id.localeCompare(b.id));

  const banners = [];
  for (const [kind, type] of [
    ['characters', 'character'],
    ['weapons', 'weapon'],
    ['chronicled', 'chronicled'],
  ]) {
    for (const b of rawBanners[kind] ?? []) {
      if (!b || !b.start || !b.featured) continue;
      banners.push({
        type,
        name: b.name,
        start: day(b.start),
        end: day(b.end),
        version: b.version ?? null,
        featured5: b.featured,
        featured4: b.featuredRare ?? [],
      });
    }
  }
  banners.sort((a, b) => a.start.localeCompare(b.start) || a.type.localeCompare(b.type));

  // Every featured id must resolve to a character or a weapon. The source data
  // occasionally mixes `-` and `_` in ids, so resolve by a normalized key.
  const norm = (id) => id.toLowerCase().replace(/[^a-z0-9]/g, '');
  const byNorm = new Map([...characters, ...weapons].map((x) => [norm(x.id), x.id]));
  const unknown = new Set();
  const resolve = (id) => {
    const found = byNorm.get(norm(id));
    if (!found) unknown.add(id);
    return found ?? id;
  };
  for (const b of banners) {
    b.featured5 = b.featured5.map(resolve);
    b.featured4 = b.featured4.map(resolve);
  }

  const versions = [...new Set(banners.map((b) => b.version).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true }),
  );

  const out = {
    source: 'https://github.com/MadeBaruna/paimon-moe',
    generatedAt: new Date().toISOString().slice(0, 10),
    latestVersion: versions.at(-1),
    characters,
    weapons,
    banners,
  };
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(out, null, 1) + '\n');

  console.log(
    `Wrote ${OUT}\n  characters: ${characters.length}, weapons: ${weapons.length}, banners: ${banners.length}, latest version: ${out.latestVersion}`,
  );
  if (unknown.size) console.warn(`  WARNING: unknown ids in banners: ${[...unknown].join(', ')}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
