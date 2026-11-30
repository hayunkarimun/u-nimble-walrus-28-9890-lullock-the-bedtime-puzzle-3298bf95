// Lullock — the bedtime puzzle that dims you to sleep.
//
// This file is the entry's hand-in program (Node 22, standard library
// only; nothing is installed before it runs). The game itself is the
// plain static files in game/ beside this file — index.html plus its
// ES modules, no library and no network request — and the maker's
// screenshots live in screenshots/, the first by name being the cover
// the judge sees largest.
//
// What this program does, in order:
//   1. Lays game/ and screenshots/ out in the output folder the grader
//      reads — /output inside the grader, or wherever
//      MAKEFUN_OUTPUT_DIR points when run locally.
//   2. Asks the vendored make.fun library (vendor/makefun-game.ts) to
//      write dossier.json there, the summary the judge reads.
//   3. If the library refuses the entry, prints every reason it found
//      and exits non-zero, so the problem is visible while there is
//      still time to fix it — the grader keeps a run's output from you,
//      so a local run is where you read this.
//
// Local run:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Local play:
//   node serve.ts --port 8943, then open http://localhost:8943

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The folder this file sits in, and the folder the hand-in goes to.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const handInDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own limits (reference/gate.json). Only text_max_bytes
// changes what dossier.json holds; the other numbers mirror the
// scorer, so an entry the scorer would refuse is refused here
// instead, with a readable report, while there is still time to fix it.
const limits: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

handIn();

/** Copies the entry into the output folder and writes its dossier. */
function handIn(): void {
  mkdirSync(handInDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(handInDir, 'game'), { recursive: true });

  const shotsOut = join(handInDir, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  const shotsIn = join(repoRoot, 'screenshots');
  if (existsSync(shotsIn)) cpSync(shotsIn, shotsOut, { recursive: true });

  try {
    writeFileSync(join(handInDir, 'dossier.json'), buildDossier(handInDir, limits));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    // buildDossier stops at the first problem it meets; the report
    // below lists every one, so a single run shows the whole picture.
    console.error(describeRefusal(handInDir, err));
    process.exitCode = 1;
  }
}

// ---- refusal reporting ----
// The helpers below exist so a local run can explain, in plain lines,
// why buildDossier would not write a dossier. They read only directory
// listings and the first 8 bytes of each screenshot.

/** One refusal line per problem found in `dir`, or an empty list. */
function gatherProblems(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const problems: string[] = [];
  const pretty = (v: number): string => v.toLocaleString('en-US');
  const capFor = (kind: 'max_files' | 'max_bytes' | 'path_max_bytes'): number | undefined =>
    (caps as unknown as Record<string, number | undefined>)[`${root}_${kind}`];

  const isDir = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };

  const listDir = (path: string, label: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${label} cannot be read`);
      return [];
    }
  };

  // The game tree, walked the way buildDossier walks it: every file,
  // directory and link counts as an entry, and file sizes are summed.
  const treeRoot = join(dir, root);
  const entryCap = capFor('max_files') ?? Infinity;
  const bytesCap = capFor('max_bytes') ?? Infinity;
  const pathCap = capFor('path_max_bytes') ?? GAME_PATH_MAX_BYTES;
  if (!isDir(treeRoot)) {
    problems.push(`dossier: ${root}/ is missing or not a directory (it holds the static files, index.html at its root)`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    const folders: string[] = [];
    const tooLong: string[] = [];
    const perTop = new Map<string, number>();
    let entries = 0;
    const pending = [''];
    while (pending.length > 0) {
      const rel = pending.pop()!;
      const shown = rel === '' ? `${root}/` : `${root}/${rel}/`;
      for (const entry of listDir(rel === '' ? treeRoot : join(treeRoot, rel), shown)) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        const pathBytes = Buffer.byteLength(path);
        if (pathBytes > pathCap) {
          tooLong.push(`dossier cap: ${root}/${path} is a path of ${pretty(pathBytes)} bytes (max ${pretty(pathCap)})`);
        }
        entries++;
        const top = path.split('/')[0]!;
        const stat = lstatSync(join(treeRoot, path));
        if (stat.isDirectory()) {
          folders.push(path);
          pending.push(path);
        } else if (stat.isFile()) {
          files.push({ path, bytes: stat.size });
        } else {
          problems.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        }
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
    }
    problems.push(...tooLong.slice(0, 5));
    if (tooLong.length > 5) {
      problems.push(`dossier cap: ... and ${pretty(tooLong.length - 5)} more paths under ${root}/ over ${pretty(pathCap)} bytes`);
    }
    if (entries > entryCap) {
      const busiest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3)
        .map(([top, count]) => `${root}/${top}/ (${pretty(count)})`);
      problems.push(`dossier cap: ${root}/ has ${pretty(entries)} files and directories (max ${pretty(entryCap)})${busiest.length > 0 ? `; the most in ${busiest.join(', ')}` : ''}`);
    }
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > bytesCap) {
      const biggest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3)
        .map((f) => `${root}/${f.path} (${pretty(f.bytes)} bytes)`);
      problems.push(`dossier cap: ${root}/'s files come to ${pretty(totalBytes)} bytes (max ${pretty(bytesCap)}); the largest: ${biggest.join(', ')}`);
    }
    const indexFile = files.find((f) => f.path === 'index.html');
    if (folders.includes('index.html')) {
      problems.push(`dossier: ${root}/index.html is a directory, not the page`);
    } else if (indexFile === undefined) {
      problems.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    } else if (indexFile.bytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: ${root}/index.html is ${pretty(indexFile.bytes)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: plain files whose names do not start with '.', in
  // name order, exactly as buildDossier reads them.
  const shotsRoot = join(dir, 'screenshots');
  const shotCap = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const shotBytesCap = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsRoot)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = listDir(shotsRoot, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > shotCap) {
      problems.push(`dossier cap: screenshots/ has ${pretty(shots.length)} files (max ${pretty(shotCap)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsRoot, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const bytes = lstatSync(path).size;
      if (bytes > shotBytesCap) {
        problems.push(`dossier cap: screenshots/${name} is ${pretty(bytes)} bytes (max ${pretty(shotBytesCap)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
      }
    }
  }
  return problems;
}

/** The stderr text printed when buildDossier refuses: every problem found, then its own words. */
function describeRefusal(dir: string, err: Error): string {
  let problems: string[] = [];
  try {
    problems = gatherProblems(dir, 'game', limits);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below
    // still name what it refused.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const count = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${count}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
