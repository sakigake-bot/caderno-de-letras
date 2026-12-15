const { spawn } = require('child_process');
const fs = require('fs');
const URL0 = process.argv[2] || 'http://127.0.0.1:8781/';
const OUT = __dirname + '/out'; fs.mkdirSync(OUT, { recursive: true });
const chrome = spawn('google-chrome', ['--headless=new','--no-sandbox','--disable-gpu','--remote-debugging-port=9341','--user-data-dir=/tmp/cl-chrome-'+Date.now(),'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  let ver; for (let i=0;i<60;i++){ try { ver = await (await fetch('http://127.0.0.1:9341/json/list')).json(); if (ver.length) break; } catch(e){} await sleep(200); }
  const page = ver.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errors = []; const reqs = [];
  ws.onmessage = ev => { const m = JSON.parse(ev.data);
    if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + JSON.stringify(m.params.exceptionDetails).slice(0,600));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('CONSOLE: ' + JSON.stringify(m.params.args).slice(0,400));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG: ' + m.params.entry.text + ' ' + (m.params.entry.url||''));
    if (m.method === 'Network.requestWillBeSent') reqs.push(m.params.request.url);
  };
  const send = (method, params={}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0,500)); return r.result.result.value; };
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + name + '.png', Buffer.from(r.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  const res = {};
  await send('Page.navigate', { url: URL0 }); await sleep(2000);
  await shot('0-help');
  await ev("document.querySelector('[data-act=close]') && document.querySelector('[data-act=close]').click()");
  await sleep(300); await shot('1-letra');
  res.sw = await ev("navigator.serviceWorker.ready.then(r=>!!r.active)");
  res.titulo = await ev("document.querySelector('#songName').textContent");
  res.linhas = await ev("document.querySelectorAll('.ln').length");
  // exemplo 2: mismatch
  await ev("(function(){var st=window.__CL.st();st.cur=st.songs[1].id;document.querySelector('[data-act=tab][data-v=letra]').click();})()"); await sleep(300);
  res.bad = await ev("Array.from(document.querySelectorAll('.mt.bad')).map(e=>e.closest('.ln').querySelector('.tx').value)");
  res.esquemas = await ev("window.__CL.analisar().secs.map(s=>s.esquema)");
  await ev("window.scrollTo(0, 900)"); await sleep(200); await shot('2-ex2-mismatch'); await ev("window.scrollTo(0,0)");
  // detail sheet
  await ev("document.querySelector('.mt').click()"); await sleep(300); await shot('3-detalhe');
  await ev("document.querySelector('[data-act=hook]').click()"); await sleep(300);
  // edit + persist
  await ev("(function(){var i=document.querySelector('.tx');i.value='Minha terra tem palmeiras';i.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await sleep(500);
  res.badge = await ev("document.querySelector('.mt b').textContent");
  await send('Page.reload'); await sleep(1500);
  res.persist = await ev("document.querySelector('.tx').value");
  res.persistHook = await ev("window.__CL.st().songs[1].sections[0].lines[0].h");
  // método e números
  await ev("document.querySelector('[data-act=tab][data-v=metodo]').click()"); await sleep(300); await shot('4-metodo');
  await ev("(function(){var st=window.__CL.st();st.cur=st.songs[2].id;document.querySelector('[data-act=tab][data-v=metodo]').click();})()"); await sleep(300);
  res.dataFlag = await ev("document.querySelector('#view').innerText.includes('referências de data')");
  await shot('4b-metodo-data');
  await ev("(function(){var st=window.__CL.st();st.cur=st.songs[0].id;document.querySelector('[data-act=tab][data-v=numeros]').click();})()"); await sleep(300); await shot('5-numeros');
  res.dur = await ev("document.querySelector('.stat .v') && document.querySelectorAll('.stat .v')[6].textContent");
  // rimas
  await ev("document.querySelector('[data-act=tab][data-v=rimas]').click()"); await sleep(200);
  let t0 = Date.now();
  await ev("(function(){document.querySelector('#rq').value='coração';document.querySelector('[data-act=rimabusca]').click();})()");
  for (let i=0;i<50;i++){ await sleep(200); if (await ev("document.querySelectorAll('#rres [data-act=copiar]').length>0")) break; }
  res.dicMs = Date.now()-t0;
  res.rimasCoracao = await ev("Array.from(document.querySelectorAll('#rres [data-act=copiar]')).slice(0,12).map(e=>e.textContent)");
  await shot('6-rimas');
  // offline
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send('Page.reload'); await sleep(2000);
  res.offlineRender = await ev("document.querySelectorAll('.ln').length + ' linhas, título ' + document.querySelector('#songName').textContent");
  await ev("document.querySelector('[data-act=tab][data-v=rimas]').click()"); await sleep(200);
  await ev("(function(){document.querySelector('#rq').value='amor';document.querySelector('[data-act=rimabusca]').click();})()");
  for (let i=0;i<50;i++){ await sleep(200); if (await ev("document.querySelectorAll('#rres [data-act=copiar]').length>0")) break; }
  res.offlineRimasAmor = await ev("Array.from(document.querySelectorAll('#rres [data-act=copiar]')).slice(0,10).map(e=>e.textContent)");
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  // desktop
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 860, deviceScaleFactor: 1, mobile: false });
  await ev("document.querySelector('[data-act=tab][data-v=letra]').click()"); await sleep(300); await shot('7-desktop');
  const origins = [...new Set(reqs.map(u => { try { return new URL(u).origin; } catch(e) { return u.slice(0,20); } }))];
  res.origins = origins;
  console.log(JSON.stringify(res, null, 1));
  console.log('ERRORS', errors.length, errors.join('\n'));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { console.error(e); chrome.kill(); process.exit(1); });
