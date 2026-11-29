#!/usr/bin/env node
/**
 * Batch headless WebGL2 renderer for Noukin workout illustrations.
 * Serves viewer.html + Three.js (from external NOUKIN_RENDER_DEPS) over localhost,
 * captures 3072x2048 PNGs from headless Chrome, and downsamples via finalize_png.py
 * to 1536x1024 24-bit RGB PNGs under assets/images/workout/.
 */

import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const OUTPUT_DIR = path.join(REPO_ROOT, 'assets', 'images', 'workout');
const FINALIZE_SCRIPT = path.join(__dirname, 'finalize_png.py');

const DEPS_ROOT =
  process.env.NOUKIN_RENDER_DEPS || path.join(os.tmpdir(), 'noukin_render_deps');
const THREE_ROOT = path.join(DEPS_ROOT, 'node_modules', 'three');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
};

function parseArgs(argv) {
  let only = null;
  let all = false;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') all = true;
    else if (a === '--only' && i + 1 < argv.length) only = argv[++i];
    else if (a.startsWith('--only=')) only = a.slice('--only='.length);
  }
  return { only, all };
}

function findPythonWithPillow() {
  const candidates = [];
  if (process.env.PYTHON_BIN) candidates.push(process.env.PYTHON_BIN);

  if (process.platform === 'win32') {
    try {
      const pyenvOut = execFileSync('cmd.exe', ['/c', 'pyenv', 'which', 'python'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
      if (pyenvOut && fs.existsSync(pyenvOut)) candidates.push(pyenvOut);
    } catch {
      // ignore if pyenv not installed
    }
    try {
      const out = execFileSync('where.exe', ['python'], { encoding: 'utf8' });
      for (const line of out.split(/\r?\n/)) {
        const p = line.trim();
        if (p && p.toLowerCase().endsWith('.exe')) candidates.push(p);
      }
    } catch {
      // ignore
    }
  }
  candidates.push('python', 'python3');

  for (const bin of candidates) {
    try {
      execFileSync(bin, ['-c', 'import PIL'], { stdio: 'ignore' });
      return bin;
    } catch {
      // try next
    }
  }
  throw new Error('Could not find a Python executable with Pillow (PIL) installed.');
}

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    path.join(process.env.ProgramFiles || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
    path.join(
      process.env['ProgramFiles(x86)'] || '',
      'Google',
      'Chrome',
      'Application',
      'chrome.exe',
    ),
    path.join(process.env.LocalAppData || '', 'Google', 'Chrome', 'Application', 'chrome.exe'),
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error(`Google Chrome executable not found. Checked: ${candidates.join(', ')}`);
}

function resolveStaticPath(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split('?')[0]);
  if (cleanPath === '/' || cleanPath === '/viewer.html') {
    return path.join(__dirname, 'viewer.html');
  }
  if (cleanPath.startsWith('/vendor/three/')) {
    const rel = cleanPath.slice('/vendor/three/'.length);
    const full = path.resolve(THREE_ROOT, rel);
    if (!full.startsWith(path.resolve(THREE_ROOT))) return null;
    return full;
  }
  if (cleanPath.startsWith('/src/')) {
    const rel = cleanPath.slice('/src/'.length);
    const full = path.resolve(__dirname, 'src', rel);
    if (!full.startsWith(path.resolve(__dirname, 'src'))) return null;
    return full;
  }
  return null;
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function killProcessTree(proc) {
  if (!proc || proc.exitCode !== null) return;
  if (process.platform === 'win32') {
    try {
      execFileSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } catch {
      // Process may have already exited
    }
  } else {
    proc.kill('SIGKILL');
  }
}

async function main() {
  const { only, all } = parseArgs(process.argv.slice(2));
  if (!only && !all) {
    console.error('Usage: node render_batch.mjs --only mac01,mac11 | --all');
    process.exit(1);
  }
  if (!fs.existsSync(path.join(THREE_ROOT, 'build', 'three.module.js'))) {
    throw new Error(
      `Three.js not found at ${THREE_ROOT}. Install with:\n  npm install --prefix "${DEPS_ROOT}" three@0.187.0`,
    );
  }

  const pythonBin = findPythonWithPillow();
  const chromeBin = findChromeBinary();
  const tmpBase = process.env.NOUKIN_RENDER_TMP || path.join(DEPS_ROOT, 'render_tmp');
  fs.mkdirSync(tmpBase, { recursive: true });
  const scratchDir = fs.mkdtempSync(path.join(tmpBase, 'run_'));
  const userDataDir = path.join(scratchDir, 'chrome_profile');
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const results = [];
  let finishedResolve;
  let finishedReject;
  const finishedPromise = new Promise((resolve, reject) => {
    finishedResolve = resolve;
    finishedReject = reject;
  });

  const perSceneTimeoutMs = 60000;
  let timeout = null;
  const resetTimeout = () => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => {
      finishedReject(
        new Error(
          `Render timed out after ${perSceneTimeoutMs}ms without scene progress.\nChrome stderr:\n${chromeStderr}`,
        ),
      );
    }, perSceneTimeoutMs);
  };

  const server = http.createServer(async (req, res) => {
    try {
      if (req.method === 'POST' && req.url === '/save') {
        resetTimeout();
        const body = await readJsonBody(req);
        const prefix = 'data:image/png;base64,';
        if (!body.dataUrl || !body.dataUrl.startsWith(prefix)) {
          res.writeHead(400);
          res.end('Invalid PNG data URL');
          return;
        }
        const rawPath = path.join(scratchDir, `${body.slug}_raw.png`);
        const outPath = path.join(OUTPUT_DIR, body.outputFilename);
        fs.writeFileSync(rawPath, Buffer.from(body.dataUrl.slice(prefix.length), 'base64'));

        const stdout = execFileSync(pythonBin, [FINALIZE_SCRIPT, rawPath, outPath], {
          encoding: 'utf8',
        });
        const meta = JSON.parse(stdout.trim());
        results.push(meta);
        console.log(
          `[OK] ${body.outputFilename} -> ${meta.size.join('x')} ${meta.mode}, bbox=${meta.bbox.width_pct}%x${meta.bbox.height_pct}%`,
        );

        resetTimeout();
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
      }

      if (req.method === 'POST' && req.url === '/done') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        finishedResolve();
        return;
      }

      if (req.method === 'POST' && req.url === '/error') {
        const body = await readJsonBody(req);
        res.writeHead(200);
        res.end('ok');
        finishedReject(new Error(`Browser render error:\n${body.error}`));
        return;
      }

      const filePath = resolveStaticPath(req.url || '/');
      if (!filePath || !fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      res.writeHead(500);
      res.end(String(err));
      finishedReject(err);
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const query = new URLSearchParams({ batch: '1' });
  if (only) query.set('only', only);
  const targetUrl = `http://127.0.0.1:${port}/viewer.html?${query.toString()}`;

  const chromeArgs = [
    '--headless=new',
    '--disable-gpu-sandbox',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-first-run',
    '--no-default-browser-check',
    `--user-data-dir=${userDataDir}`,
    '--window-size=1536,1024',
    targetUrl,
  ];

  const chromeProc = spawn(chromeBin, chromeArgs, {
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let chromeStderr = '';
  chromeProc.stderr.on('data', (d) => {
    chromeStderr += d.toString();
  });

  resetTimeout();

  try {
    await finishedPromise;
    clearTimeout(timeout);
  } finally {
    clearTimeout(timeout);
    server.close();
    await killProcessTree(chromeProc);
    // Small delay for Windows file handles before removing temp profile
    await new Promise((r) => setTimeout(r, 300));
    fs.rmSync(scratchDir, { recursive: true, force: true });
  }

  if (results.length === 0) {
    throw new Error('No scenes were rendered.');
  }
  console.log(`\nRendered ${results.length} illustration(s) successfully.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
