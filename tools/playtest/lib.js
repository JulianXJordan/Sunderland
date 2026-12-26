const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
module.exports = async function open() {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 915, height: 412 }, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push('PAGEERR ' + e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ')));
  p.on('console', (m) => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver|ERR_TUNNEL|fonts.g/.test(t)) errs.push(m.type() + ' ' + t.slice(0, 300)); });
  await p.route('https://cdnjs.cloudflare.com/**', (r) => r.fulfill({ body: fs.readFileSync('/home/claude/vendor/package/build/three.min.js'), contentType: 'application/javascript' }));
  await p.route(/fonts\.googleapis|accounts\.google/, (r) => r.abort());
  await p.goto('http://127.0.0.1:8765/' + (process.env.PAGE || 'index.html') + '', { waitUntil: 'load', timeout: 120000 });
  await p.waitForTimeout(4000);
  let n = 0;
  const shot = async (name) => { await p.screenshot({ path: '/tmp/pt/' + String(++n).padStart(2, '0') + '_' + name + '.png' }); };
  return { b, p, errs, shot };
};
