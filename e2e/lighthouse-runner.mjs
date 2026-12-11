import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoDir = path.resolve(__dirname, '..');
const distDir = path.join(repoDir, 'dist', 'browser');
const require = createRequire(path.join(repoDir, 'package.json'));
const lighthouse = require('lighthouse').default || require('lighthouse');

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon'
};

const compressible = new Set(['.html', '.js', '.css', '.json', '.svg', '.webmanifest', '.txt']);

function startServer(port = 4204) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        if (path.extname(urlPath)) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not found');
          return;
        }
        filePath = path.join(distDir, 'index.html');
      }
      const ext = path.extname(filePath).toLowerCase();
      const headers = {
        'Content-Type': mimeTypes[ext] || 'application/octet-stream',
        'Cache-Control': /-[A-Z0-9]{8}\.(js|css)$/i.test(urlPath)
          ? 'public, max-age=31536000, immutable'
          : 'no-cache'
      };
      const acceptEncoding = req.headers['accept-encoding'] || '';
      if (compressible.has(ext) && acceptEncoding.includes('gzip')) {
        headers['Content-Encoding'] = 'gzip';
        res.writeHead(200, headers);
        fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
      } else {
        res.writeHead(200, headers);
        fs.createReadStream(filePath).pipe(res);
      }
    });
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

async function waitForChrome(port, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const ok = await new Promise((resolve) => {
      const req = http.get(`http://127.0.0.1:${port}/json/version`, (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      });
      req.on('error', () => resolve(false));
      req.setTimeout(500, () => {
        req.destroy();
        resolve(false);
      });
    });
    if (ok) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Chrome CDP not ready on port ${port} within ${timeoutMs}ms`);
}

async function runSingle(url, formFactor, idx) {
  const userDataDir = path.join(os.tmpdir(), `jira-lh-${Date.now()}-${idx}`);
  fs.mkdirSync(userDataDir, { recursive: true });
  const port = 9400 + Math.floor(Math.random() * 400) + idx * 10;

  const chromeProc = spawn(
    chromePath,
    [
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu'
    ],
    { stdio: 'ignore' }
  );

  await waitForChrome(port);

  try {
    const flags = {
      port,
      output: 'json',
      logLevel: 'error',
      maxWaitForLoad: 25000,
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
      formFactor,
      screenEmulation:
        formFactor === 'desktop'
          ? { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false }
          : { mobile: true, width: 375, height: 812, deviceScaleFactor: 2, disabled: false },
      throttlingMethod: 'simulate',
      ...(formFactor === 'desktop'
        ? {
            throttling: {
              rttMs: 40,
              throughputKbps: 10240,
              cpuSlowdownMultiplier: 1,
              requestLatencyMs: 0,
              downloadThroughputKbps: 0,
              uploadThroughputKbps: 0
            }
          }
        : {})
    };
    const res = await lighthouse(url, flags);
    const lhr = res.lhr;
    const scores = Object.fromEntries(
      Object.entries(lhr.categories).map(([k, v]) => [k, Math.round((v.score || 0) * 100)])
    );
    const metrics = {
      fcp: lhr.audits['first-contentful-paint']?.displayValue,
      lcp: lhr.audits['largest-contentful-paint']?.displayValue,
      tbt: lhr.audits['total-blocking-time']?.displayValue,
      cls: lhr.audits['cumulative-layout-shift']?.displayValue,
      si: lhr.audits['speed-index']?.displayValue
    };
    return { scores, metrics };
  } finally {
    chromeProc.kill();
    setTimeout(() => {
      try {
        fs.rmSync(userDataDir, { recursive: true, force: true });
      } catch {
        // Ignore Windows Crashpad lock cleanup
      }
    }, 500);
  }
}

const server = await startServer(4204);
const baseUrl = 'http://127.0.0.1:4204';
const reports = {};

try {
  const runs = [
    ['board-mobile', `${baseUrl}/project/board`, 'mobile'],
    ['board-desktop', `${baseUrl}/project/board`, 'desktop'],
    ['issue-mobile', `${baseUrl}/project/issue/2021`, 'mobile'],
    ['issue-desktop', `${baseUrl}/project/issue/2021`, 'desktop']
  ];
  for (let i = 0; i < runs.length; i++) {
    const [key, url, ff] = runs[i];
    console.error(`Running Lighthouse: ${key}...`);
    reports[key] = await runSingle(url, ff, i);
  }
  console.log(JSON.stringify(reports, null, 2));
} finally {
  server.close();
}
