/* Caderno de Letras — app. Tudo roda no aparelho: nada é enviado para servidor nem IA. */
(function () {
'use strict';
var S = window.Silabas;
var KEY = 'caderno-letras-v1';
var TIPOS = [['intro', 'Intro'], ['verso', 'Verso'], ['pre', 'Pré-refrão'], ['refrao', 'Refrão'], ['ponte', 'Ponte'], ['tag', 'Gancho/Tag'], ['final', 'Final']];
var TIPO_NOME = {}; TIPOS.forEach(function (t) { TIPO_NOME[t[0]] = t[1]; });
var SENT = ['fé', 'paixão', 'saudade', 'rejeição', 'traição', 'perdão', 'gratidão', 'esperança', 'superação', 'alegria', 'luto', 'outro'];
var EN = ['', 'a', 'b', 'c'];
var EN_TXT = { '': '·', a: '▲', b: '▼', c: '◐' };
var EN_NOME = { '': 'sem marcação', a: 'alta', b: 'baixa', c: 'contraste (alta e baixa na mesma linha)' };
var STOP = {};
('eu tu ele ela nós vós eles elas você vocês meu minha meus minhas teu tua teus tuas seu sua seus suas nosso nossa um uma uns umas é era sou és foi vai vou tem ter tá está estou não só mais pra pro já tão quando onde como porque pois quem isso esse essa este esta aqui lá sim ser estar se me te lhe o a os as e ou de da do das dos em no na nos nas que mas nem por com sem ao aos à às pelo pela até então assim também muito bem mim ti si nada tudo todo toda sempre nunca ainda quer vem faz').split(' ').forEach(function (w) { STOP[w] = 1; });

function uid() { return Math.random().toString(36).slice(2, 10); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(s, el) { return (el || document).querySelector(s); }
function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }

// ---------- dados ----------
function L(t, e, h) { return { t: t, e: e || '', h: !!h }; }
function sec(tipo, lines, nome) { return { id: uid(), tipo: tipo, nome: nome || '', lines: lines }; }
function exemplos() {
  return [
    { id: uid(), exemplo: true, title: 'Exemplo — Porta Aberta', sentimento: 'fé', publico: 'geral', bpm: 72, spb: 2,
      historia: 'Alguém que se afastou volta pra casa sem jeito e encontra a porta aberta. (Letra de exemplo, escrita só para mostrar o app.)',
      sections: [
        sec('verso', [L('Saí sem olhar pra trás', 'a'), L('Levei a chave e a razão', 'b'), L('Gastei o que era de paz', 'a'), L('No frio da solidão', 'b')]),
        sec('verso', [L('Voltei de roupa rasgada', 'b'), L('Ensaiando o meu perdão', 'b'), L('A porta tava encostada', 'a'), L('E a luz acesa no chão', 'c')]),
        sec('refrao', [L('A porta aberta, a mesa posta', 'a', true), L('Ninguém pediu explicação', 'b'), L('O Pai correu pra minha volta', 'a'), L('E me abraçou sem condição', 'c')])
      ] },
    { id: uid(), exemplo: true, title: 'Exemplo — Mensagem Lida', sentimento: 'rejeição', publico: 'geral', bpm: 92, spb: 2,
      historia: 'Ela leu a mensagem e não respondeu; ele finge que superou, mas o dedo entrega. (Exemplo: a 3ª linha do Verso 2 tem uma sílaba a mais de propósito, pra você ver o aviso vermelho.)',
      sections: [
        sec('verso', [L('Você leu e não falou', 'b'), L('E o visto ficou azul', 'b'), L('Meu coração já notou', 'a'), L('Num céu que perdeu a luz', 'b')]),
        sec('pre', [L('E eu fico olhando a tela', 'b'), L('Esperando a luz dela', 'a')]),
        sec('refrao', [L('Mensagem lida, sem resposta', 'a', true), L('Eu sigo aqui do mesmo lado', 'b'), L('Meu coração batendo à porta', 'a'), L('Esperando só um recado', 'c')]),
        sec('verso', [L('Apaguei a foto, enfim', 'a'), L('Mas o teu nome ficou', 'b'), L('Prometi pensar só em mim', 'a'), L('Mas meu dedo me entregou', 'c')]),
        sec('refrao', [L('Mensagem lida, sem resposta', 'a', true), L('Eu sigo aqui do mesmo lado', 'b'), L('Meu coração batendo à porta', 'a'), L('Esperando só um recado', 'c')])
      ] },
    { id: uid(), exemplo: true, title: 'Exemplo — Cuidado com a data', sentimento: 'esperança', publico: 'geral', bpm: 100, spb: 2,
      historia: 'Exemplo do aviso de data: em música para o público geral, falar de Natal, Réveillon ou de um ano envelhece a letra. Veja as checagens aqui na aba Método.',
      sections: [
        sec('verso', [L('Nesse Natal eu vou mudar'), L('Em 2026 vou recomeçar'), L('Deixo o passado em seu lugar'), L('A fé me ensina a esperar')])
      ] }
  ];
}
function novaLetra() {
  return { id: uid(), title: 'Nova letra', sentimento: '', publico: 'geral', historia: '', bpm: 80, spb: 2,
    sections: [sec('verso', [L(''), L(''), L(''), L('')]), sec('refrao', [L(''), L(''), L(''), L('')])] };
}
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.songs && s.songs.length) return s; } catch (e) {} return null; }
var st = load();
if (!st) { var ex = exemplos(); st = { songs: ex, cur: ex[0].id, opts: { sy: true, gram: false, seenHelp: false } }; }
var tab = 'letra', rimaQ = '';
var saveT = null;
function save(now) {
  var song = cur(); if (song) song.upd = Date.now();
  clearTimeout(saveT);
  var go = function () { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { toast('Não consegui salvar: memória cheia?'); } };
  if (now) go(); else saveT = setTimeout(go, 250);
}
function cur() { for (var i = 0; i < st.songs.length; i++) if (st.songs[i].id === st.cur) return st.songs[i]; st.cur = st.songs[0].id; return st.songs[0]; }
document.addEventListener('visibilitychange', function () { if (document.hidden) save(true); });
window.addEventListener('pagehide', function () { save(true); });
if (navigator.storage && navigator.storage.persist) { try { navigator.storage.persist(); } catch (e) {} }

// ---------- análise ----------
var cache = new Map();
function an(t) { var k = t || ''; var r = cache.get(k); if (!r) { r = S.analisarVerso(k); cache.set(k, r); if (cache.size > 3000) cache.clear(); } return r; }
function secNome(song, i) {
  var s = song.sections[i]; if (s.nome) return s.nome;
  var n = 0, tot = 0; song.sections.forEach(function (x, j) { if (x.tipo === s.tipo) { tot++; if (j <= i) n++; } });
  return TIPO_NOME[s.tipo] + (tot > 1 && s.tipo !== 'refrao' ? ' ' + n : '');
}
var DATADAS = /\b(r[ée]veillon|natal|natalina?o?|ano[\s-]novo|virada do ano|ano que vem|este ano|esse ano|neste ano|nesse ano|ano passado|carnaval|s[ãa]o jo[ãa]o|festa junina|dia das m[ãa]es|dia dos pais|dia dos namorados|p[áa]scoa|black friday|copa do mundo|(19|20)\d\d)\b/i;
function analisar(song) {
  var A = { secs: [], lines: 0, words: 0, sylP: 0, sylG: 0, rimadas: 0, comRima: 0, flags: [] };
  var refByTipo = {};
  song.sections.forEach(function (s, si) {
    var R = s.lines.map(function (l) { return an(l.t); });
    var info = R.map(function () { return { letra: '', tipo: '', cor: -1, par: null, bal: false, data: false }; });
    // esquema de rima por seção
    var perf = {}, toa = {};
    R.forEach(function (r, i) { if (r.vazio || !r.rima) return; (perf[r.rima.perfeita] = perf[r.rima.perfeita] || []).push(i); });
    R.forEach(function (r, i) { if (r.vazio || !r.rima || perf[r.rima.perfeita].length > 1) return; (toa[r.rima.toante] = toa[r.rima.toante] || []).push(i); });
    var letters = {}, nl = 0, ABC = 'ABCDEFGHIJKLMNOP';
    R.forEach(function (r, i) {
      if (r.vazio || !r.rima) return;
      var kp = 'p' + r.rima.perfeita, kt = 't' + r.rima.toante;
      if (perf[r.rima.perfeita].length > 1) { if (!(kp in letters)) letters[kp] = nl++; info[i].letra = ABC[letters[kp] % 16]; info[i].cor = letters[kp] % 7; info[i].tipo = 'perfeita'; }
      else if (toa[r.rima.toante] && toa[r.rima.toante].length > 1) { if (!(kt in letters)) letters[kt] = nl++; info[i].letra = ABC[letters[kt] % 16]; info[i].cor = letters[kt] % 7; info[i].tipo = 'toante'; }
      else { info[i].letra = 'x'; info[i].tipo = 'sem'; }
    });
    // paralelo
    var ref = refByTipo[s.tipo];
    if (ref === undefined) { if (R.some(function (r) { return !r.vazio; })) refByTipo[s.tipo] = si; }
    else {
      var RR = song.sections[ref].lines.map(function (l) { return an(l.t); });
      R.forEach(function (r, i) { if (!r.vazio && RR[i] && !RR[i].vazio && RR[i].poet !== r.poet) info[i].par = { nome: secNome(song, ref), n: RR[i].poet }; });
    }
    // equilíbrio
    var cs = R.filter(function (r) { return !r.vazio; }).map(function (r) { return r.poet; }).sort(function (a, b) { return a - b; });
    var med = cs.length ? cs[Math.floor((cs.length - 1) / 2)] : 0;
    R.forEach(function (r, i) {
      if (r.vazio) return;
      if (cs.length >= 3 && Math.abs(r.poet - med) >= 3) info[i].bal = r.poet > med ? 'longa' : 'curta';
      if (DATADAS.test(s.lines[i].t)) info[i].data = true;
      A.lines++; A.sylP += r.poet; A.sylG += r.gram; A.words += S.tokens(s.lines[i].t).length;
      A.comRima++; if (info[i].tipo === 'perfeita' || info[i].tipo === 'toante') A.rimadas++;
    });
    var esquema = info.filter(function (x, i) { return !R[i].vazio; }).map(function (x) { return x.letra; }).join('');
    A.secs.push({ R: R, info: info, esquema: esquema, med: med, sylP: R.reduce(function (a, r) { return a + r.poet; }, 0), sylG: R.reduce(function (a, r) { return a + r.gram; }, 0), n: R.filter(function (r) { return !r.vazio; }).length });
  });
  return A;
}

// ---------- render ----------
var view = $('#view');
function render() {
  var song = cur();
  $('#songName').textContent = song.title || 'Sem título';
  document.body.classList.toggle('nosy', !st.opts.sy);
  $('#tabs').innerHTML = [['letra', '✎', 'Letra'], ['rimas', '♪', 'Rimas'], ['metodo', '◐', 'Método'], ['numeros', '#', 'Números']].map(function (t) {
    return '<button class="tab' + (tab === t[0] ? ' on' : '') + '" data-act="tab" data-v="' + t[0] + '"><span class="ic">' + t[1] + '</span>' + t[2] + '</button>';
  }).join('');
  if (tab === 'letra') renderLetra(song);
  else if (tab === 'rimas') renderRimas();
  else if (tab === 'metodo') renderMetodo(song);
  else renderNumeros(song);
}
function sylHtml(r) {
  if (!r || r.vazio) return '';
  return r.silabas.map(function (x) { var t = esc(x.t); return x.pos ? '<s>' + t + '</s>' : (x.ton ? '<b>' + t + '</b>' : t); }).join('<span class="d">·</span>');
}
function renderLetra(song) {
  var h = '';
  song.sections.forEach(function (s, si) {
    h += '<div class="sec" data-s="' + si + '"><div class="sh"><button class="sname" data-act="secmenu">' + esc(secNome(song, si)) + '</button><span class="ssum"></span>' +
      '<button class="mini" data-act="secup" aria-label="Subir seção">↑</button><button class="mini" data-act="secdown" aria-label="Descer seção">↓</button></div>';
    s.lines.forEach(function (l, li) {
      h += '<div class="ln' + (l.h ? ' hook' : '') + '" data-l="' + li + '"><button class="en" data-act="energy" aria-label="Energia"></button><div class="lb">' +
        '<input class="tx" value="' + esc(l.t) + '" placeholder="' + (li === 0 ? 'Escreva uma linha…' : '') + '" autocomplete="off" autocorrect="on" spellcheck="true" enterkeyhint="next">' +
        '<div class="sy"></div><div class="warnline"></div></div><button class="mt" data-act="detail" aria-label="Detalhes da linha"></button></div>';
    });
    h += '<button class="addln" data-act="addline">+ linha</button></div>';
  });
  h += '<button class="addsec" data-act="addsec">+ Seção (verso, refrão, ponte…)</button>';
  h += '<div class="card"><div class="row"><span class="muted small" style="flex:1">Mostrar sílabas embaixo de cada linha</span><div class="seg"><button data-act="optsy" data-v="1" class="' + (st.opts.sy ? 'on' : '') + '">Sim</button><button data-act="optsy" data-v="0" class="' + (!st.opts.sy ? 'on' : '') + '">Não</button></div></div>' +
    '<div class="row" style="margin-top:8px"><span class="muted small" style="flex:1">Contagem no quadradinho</span><div class="seg"><button data-act="optgram" data-v="0" class="' + (!st.opts.gram ? 'on' : '') + '">Poética</button><button data-act="optgram" data-v="1" class="' + (st.opts.gram ? 'on' : '') + '">As duas</button></div></div>' +
    '<p class="small">Poética: conta até a última sílaba forte e junta vogais entre palavras (“canta o” vira “can-tao”). Gramatical: todas as sílabas, sem juntar.</p><div class="lock">🔒 Suas letras ficam só neste aparelho. Nada vai pra internet nem pra IA.</div></div>';
  view.innerHTML = h;
  refresh();
}
function refresh() {
  if (tab !== 'letra') return;
  var song = cur(), A = analisar(song);
  $$('.sec', view).forEach(function (el) {
    var si = +el.dataset.s, s = song.sections[si], a = A.secs[si]; if (!s || !a) return;
    var counts = a.R.filter(function (r) { return !r.vazio; }).map(function (r) { return r.poet; });
    $('.ssum', el).textContent = counts.length ? counts.join('·') + (a.esquema ? '  ' + a.esquema : '') : 'vazia';
    $$('.ln', el).forEach(function (ln) {
      var li = +ln.dataset.l, l = s.lines[li], r = a.R[li], inf = a.info[li]; if (!l) return;
      var en = $('.en', ln); en.className = 'en' + (l.e ? ' e-' + l.e : ''); en.textContent = EN_TXT[l.e || ''];
      ln.classList.toggle('hook', !!l.h);
      $('.sy', ln).innerHTML = sylHtml(r);
      var mt = $('.mt', ln);
      if (r.vazio) { mt.innerHTML = '<b style="opacity:.3">–</b>'; mt.className = 'mt'; $('.warnline', ln).textContent = ''; return; }
      var lt = inf.letra ? '<i class="' + (inf.tipo === 'sem' ? 'x' : 'r' + inf.cor) + (inf.tipo === 'toante' ? ' toante' : '') + '">' + inf.letra + '</i>' : '';
      mt.innerHTML = '<b>' + r.poet + '</b>' + (st.opts.gram ? '<span class="g">/' + r.gram + '</span>' : '') + lt;
      mt.className = 'mt' + (inf.par ? ' bad' : '');
      var w = [];
      if (inf.par) w.push(inf.par.nome + ' tem ' + inf.par.n + ' aqui');
      if (inf.data && song.publico !== 'ocasiao') w.push('data na letra');
      $('.warnline', ln).textContent = w.join(' · ');
    });
  });
}
function focusLine(si, li, pos) {
  var el = $('.sec[data-s="' + si + '"] .ln[data-l="' + li + '"] .tx', view);
  if (el) { el.focus(); try { var p = pos == null ? el.value.length : pos; el.setSelectionRange(p, p); } catch (e) {} }
}

// ---------- rimas ----------
var DIC = null, DICIDX = null, dicLoading = null;
function loadDic() {
  if (DICIDX) return Promise.resolve();
  if (dicLoading) return dicLoading;
  dicLoading = fetch('data/palavras.txt').then(function (r) { return r.text(); }).then(function (txt) {
    DIC = txt.split('\n').filter(Boolean);
    var P = new Map(), T = new Map();
    DIC.forEach(function (w, i) {
      var a = S.analisarPalavra(w); if (!a.syl.length) return;
      var rm = S.rimaPalavra(w); if (!rm) return;
      var e = { w: w, n: a.syl.length, f: i, t: rm.toante };
      if (!P.has(rm.perfeita)) P.set(rm.perfeita, []); P.get(rm.perfeita).push(e);
      var kt = rm.toante + '|' + (a.syl.length - a.stress);
      if (!T.has(kt)) T.set(kt, []); T.get(kt).push(e);
    });
    DICIDX = { P: P, T: T };
  });
  return dicLoading;
}
function renderRimas() {
  var h = '<div class="card"><h3>Rimas offline</h3><div class="row"><input id="rq" class="field" style="flex:1;margin:0" placeholder="Digite uma palavra (ex.: coração)" value="' + esc(rimaQ) + '" autocapitalize="none" enterkeyhint="search"><button class="btn gold" data-act="rimabusca">Buscar</button></div>' +
    '<p class="small">As palavras mais comuns aparecem primeiro. Toque numa palavra para copiar. Dicionário embutido no app: funciona sem internet.</p></div><div id="rres"></div>';
  // últimas palavras da letra atual
  var song = cur(), ult = [];
  song.sections.forEach(function (s) { s.lines.forEach(function (l) { var r = an(l.t); if (!r.vazio && ult.indexOf(r.ultima) < 0) ult.push(r.ultima); }); });
  if (ult.length) h += '<div class="card"><h3>Finais de linha desta letra</h3><div class="chips">' + ult.slice(0, 40).map(function (w) { return '<button class="chipw" data-act="rimade" data-v="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') + '</div></div>';
  view.innerHTML = h;
  if (rimaQ) buscaRima(rimaQ);
}
function buscaRima(q) {
  rimaQ = q = (q || '').trim().split(/\s+/).pop() || '';
  var box = $('#rres'); if (!box || !q) return;
  box.innerHTML = '<div class="card"><p>Carregando dicionário…</p></div>';
  loadDic().then(function () {
    var a = S.analisarPalavra(q), rm = S.rimaPalavra(q);
    if (!rm) { box.innerHTML = '<div class="card"><p>Não entendi essa palavra.</p></div>'; return; }
    var qw = S.strip(a.word);
    var perf = (DICIDX.P.get(rm.perfeita) || []).filter(function (e) { return S.strip(e.w) !== qw; });
    var seen = {}; perf.forEach(function (e) { seen[e.w] = 1; });
    var toa = (DICIDX.T.get(rm.toante + '|' + (a.syl.length - a.stress)) || []).filter(function (e) { return !seen[e.w] && S.strip(e.w) !== qw; });
    var sil = a.syl.map(function (s, i) { return i === a.stress ? '<b style="color:var(--gold)">' + esc(s) + '</b>' : esc(s); }).join('·');
    var h = '<div class="card"><h3>' + esc(q) + '</h3><p>Sílabas: ' + sil + ' (' + a.syl.length + ') · terminação da rima: <b style="color:var(--tx)">-' + esc(rm.fim) + '</b></p></div>';
    function grupo(lista, titulo, dica, max) {
      if (!lista.length) return '<div class="card"><h3>' + titulo + '</h3><p>Nenhuma encontrada no dicionário.</p></div>';
      var by = {}; lista.slice(0, max).forEach(function (e) { var k = e.n >= 4 ? 4 : e.n; (by[k] = by[k] || []).push(e); });
      var o = '<div class="card"><h3>' + titulo + ' <span class="muted small">(' + lista.length + ')</span></h3><p class="small">' + dica + '</p>';
      [1, 2, 3, 4].forEach(function (k) { if (!by[k]) return; o += '<div class="small muted" style="margin-top:8px">' + (k === 4 ? '4 sílabas ou mais' : k + (k === 1 ? ' sílaba' : ' sílabas')) + '</div><div class="chips">' + by[k].map(function (e) { return '<button class="chipw" data-act="copiar" data-v="' + esc(e.w) + '">' + esc(e.w) + '</button>'; }).join('') + '</div>'; });
      return o + '</div>';
    }
    h += grupo(perf, 'Rima perfeita', 'Mesmo som da vogal forte até o fim.', 90);
    h += grupo(toa, 'Rima toante', 'Só as vogais batem (mais solta, muito usada em música popular).', 60);
    box.innerHTML = h;
  }).catch(function () { box.innerHTML = '<div class="card"><p>Não consegui abrir o dicionário. Abra o app uma vez com internet para ele ficar guardado.</p></div>'; });
}

// ---------- método ----------
function renderMetodo(song) {
  var A = analisar(song), h = '';
  h += '<div class="card"><h3>A história</h3><p class="small">Uma história simples e clara, movida por um sentimento forte. Escreva em uma ou duas frases.</p>' +
    '<textarea class="field" id="hist" placeholder="Ex.: Ele promete esquecer, mas toda noite volta a olhar a foto.">' + esc(song.historia) + '</textarea>' +
    '<div class="small muted">Sentimento principal</div><div class="chips">' + SENT.map(function (s) { return '<button class="chipw' + (song.sentimento === s ? ' on' : '') + '" data-act="sent" data-v="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
    '<div class="small muted" style="margin-top:8px">Pra quem é</div><div class="seg" style="margin-top:6px"><button data-act="pub" data-v="geral" class="' + (song.publico !== 'ocasiao' ? 'on' : '') + '">Público geral</button><button data-act="pub" data-v="ocasiao" class="' + (song.publico === 'ocasiao' ? 'on' : '') + '">Data especial</button></div></div>';
  // energia
  var seq = [];
  song.sections.forEach(function (s, si) { s.lines.forEach(function (l, li) { if (!an(l.t).vazio) seq.push({ e: l.e || '', si: si, t: l.t }); }); });
  var marc = seq.filter(function (x) { return x.e; }).length, alt = 0, pares = 0;
  for (var i = 1; i < seq.length; i++) { var a = seq[i - 1].e, b = seq[i].e; if (a && b) { pares++; if (a !== b || a === 'c') alt++; } }
  var contr = seq.filter(function (x) { return x.e === 'c'; }).length;
  h += '<div class="card"><h3>Energia linha a linha</h3>' + chartEnergia(seq, song) +
    '<div class="legend"><span style="--c:var(--gold)">alta</span><span style="--c:var(--blue)">baixa</span><span style="--c:linear-gradient(90deg,var(--gold),var(--blue))">contraste na linha</span></div>';
  if (!marc) h += '<p>Toque no botão à esquerda de cada linha para marcar ▲ alta, ▼ baixa ou ◐ contraste.</p>';
  else h += '<div class="chk"><span class="i ' + (pares && alt / pares >= .6 ? 'ok' : 'warn') + '">' + (pares && alt / pares >= .6 ? '✓' : '•') + '</span><div>' + (pares ? Math.round(100 * alt / pares) + '% das linhas vizinhas trocam de energia' : 'Marque linhas vizinhas para medir a alternância') + '<div class="q">Linhas que alternam energia, como batidas de uma história, prendem mais. Sequências longas no mesmo nível podem cansar.</div></div></div>' +
    '<div class="chk"><span class="i ' + (contr ? 'ok' : 'warn') + '">' + (contr ? '✓' : '•') + '</span><div>' + contr + ' linha' + (contr === 1 ? '' : 's') + ' com contraste dentro dela<div class="q">Energias opostas na mesma linha (alegria e dor, perto e longe) deixam cada ouvinte colocar a própria história.</div></div></div>' +
    '<p class="small">' + marc + ' de ' + seq.length + ' linhas marcadas.</p>';
  h += '</div>';
  // checagens
  var c = '';
  var hooks = []; song.sections.forEach(function (s, si) { s.lines.forEach(function (l) { if (l.h && l.t.trim()) hooks.push({ t: l.t, tipo: s.tipo }); }); });
  var temRefrao = song.sections.some(function (s) { return s.tipo === 'refrao'; });
  c += chk(hooks.length ? 'ok' : 'warn', hooks.length ? 'Gancho: “' + esc(hooks[0].t) + '”' + (hooks.length > 1 ? ' (+' + (hooks.length - 1) + ')' : '') : 'Nenhuma linha marcada como gancho',
    hooks.length ? (hooks.some(function (x) { return x.tipo === 'refrao'; }) || !temRefrao ? 'É a frase que o povo vai cantar junto.' : 'O gancho costuma morar no refrão.') : 'Toque no número de uma linha e marque ★ Gancho na frase principal do refrão.');
  var datas = [];
  song.sections.forEach(function (s, si) { s.lines.forEach(function (l) { var m = l.t.match(DATADAS); if (m) datas.push({ t: l.t, m: m[0], n: secNome(song, si) }); }); });
  if (song.publico === 'ocasiao') c += chk('ok', 'Música de data especial', 'Aqui citar data, ano ou ocasião é bem-vindo.');
  else c += chk(datas.length ? 'bad' : 'ok', datas.length ? datas.length + ' referência' + (datas.length > 1 ? 's' : '') + ' de data' : 'Sem referências de data', datas.length ? datas.map(function (d) { return d.n + ': “' + esc(d.t) + '” (' + esc(d.m) + ')'; }).join('<br>') + '<br>Em música para o público geral, a data envelhece a letra quando a época passa.' : 'A letra não envelhece depois de uma época do ano.');
  // repetidas
  var cnt = {}, nosRef = {};
  song.sections.forEach(function (s) { s.lines.forEach(function (l) { S.tokens(l.t).forEach(function (tk) { var w = tk.w; if (STOP[w] || w.length < 3) return; cnt[w] = (cnt[w] || 0) + 1; if (s.tipo === 'refrao' || s.tipo === 'tag') nosRef[w] = (nosRef[w] || 0) + 1; }); }); });
  var rep = Object.keys(cnt).filter(function (w) { return cnt[w] >= 3; }).sort(function (a, b) { return cnt[b] - cnt[a]; });
  var repFora = rep.filter(function (w) { return cnt[w] - (nosRef[w] || 0) >= 3; });
  c += chk(repFora.length ? 'warn' : 'ok', rep.length ? 'Palavras repetidas: ' + rep.slice(0, 8).map(function (w) { return esc(w) + ' ×' + cnt[w]; }).join(', ') : 'Nenhuma palavra repetida demais',
    repFora.length ? 'Fora do refrão, “' + esc(repFora[0]) + '” aparece ' + (cnt[repFora[0]] - (nosRef[repFora[0]] || 0)) + ' vezes. Vale ver se é de propósito.' : 'Repetir no refrão é normal: é o que gruda.');
  // paralelo + equilíbrio
  var par = [], bal = [], sem = [];
  A.secs.forEach(function (a, si) { a.info.forEach(function (inf, li) { var t = song.sections[si].lines[li].t; if (inf.par) par.push(secNome(song, si) + ', linha ' + (li + 1) + ': ' + a.R[li].poet + ' sílabas (' + inf.par.nome + ' tem ' + inf.par.n + ')'); if (inf.bal) bal.push(secNome(song, si) + ', linha ' + (li + 1) + ' está ' + inf.bal + ' (' + a.R[li].poet + ' vs. ' + a.med + ')'); if (inf.tipo === 'sem') sem.push(secNome(song, si) + ': “' + esc(t) + '”'); }); });
  c += chk(par.length ? 'bad' : 'ok', par.length ? par.length + ' linha' + (par.length > 1 ? 's' : '') + ' fora da medida da estrofe irmã' : 'Estrofes irmãs com a mesma medida', par.length ? par.join('<br>') + '<br>Pra caber na mesma melodia, versos e refrões repetidos costumam ter a mesma contagem.' : 'Verso 2 cabe na melodia do Verso 1.');
  c += chk(bal.length ? 'warn' : 'ok', bal.length ? 'Tamanho das linhas' : 'Linhas equilibradas', bal.length ? bal.join('<br>') : 'Nenhuma linha muito maior ou menor que as vizinhas.');
  c += chk(sem.length ? 'warn' : 'ok', 'Rima: ' + (A.comRima ? Math.round(100 * A.rimadas / A.comRima) : 0) + '% das linhas têm par', sem.length ? 'Sem par na seção (x): ' + sem.slice(0, 6).join('<br>') + (sem.length > 6 ? '<br>…' : '') + '<br>Rima ajuda a decorar. Toque no número da linha para ver sugestões.' : 'Toda linha tem uma rima na sua seção.');
  h += '<div class="card"><h3>Checagens gentis</h3><p class="small">São lembretes do seu método, não regras. Você decide.</p>' + c + '</div>';
  view.innerHTML = h;
}
function chk(cls, t, q) { return '<div class="chk"><span class="i ' + cls + '">' + (cls === 'ok' ? '✓' : cls === 'bad' ? '!' : '•') + '</span><div>' + t + '<div class="q">' + q + '</div></div></div>'; }
function chartEnergia(seq, song) {
  if (!seq.length) return '<p>Escreva algumas linhas primeiro.</p>';
  var W = Math.max(300, seq.length * 18), H = 120, bw = W / seq.length;
  var o = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none"><defs><linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4B946"/><stop offset="1" stop-color="#7fb2ff"/></linearGradient></defs>';
  var lastSi = -1, pts = [];
  seq.forEach(function (x, i) {
    var xx = i * bw;
    if (x.si !== lastSi) { if (i) o += '<line x1="' + xx + '" y1="4" x2="' + xx + '" y2="' + (H - 4) + '" stroke="#2c2838" stroke-width="1.5" stroke-dasharray="3 3"/>'; lastSi = x.si; }
    var y = x.e === 'a' ? 18 : x.e === 'b' ? 84 : x.e === 'c' ? 51 : null;
    var col = x.e === 'a' ? '#F4B946' : x.e === 'b' ? '#7fb2ff' : x.e === 'c' ? 'url(#gc)' : '#2c2838';
    if (y === null) o += '<rect x="' + (xx + bw * .2) + '" y="56" width="' + bw * .6 + '" height="8" rx="3" fill="#2c2838"/>';
    else { o += '<rect x="' + (xx + bw * .2) + '" y="' + y + '" width="' + bw * .6 + '" height="' + (x.e === 'c' ? 54 : 18) + '" rx="4" fill="' + col + '"/>'; pts.push((xx + bw / 2) + ',' + (y + 9)); }
  });
  if (pts.length > 1) o += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="#FFE9B0" stroke-opacity=".5" stroke-width="1.5"/>';
  return o + '</svg>';
}

// ---------- números ----------
function fmtT(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
function renderNumeros(song) {
  var A = analisar(song);
  var bpm = +song.bpm || 80, spb = +song.spb || 2;
  var dur = A.sylG / spb * 60 / bpm;
  var h = '<div class="grid">' +
    stat(A.lines, 'linhas') + stat(song.sections.length, 'seções') + stat(A.words, 'palavras') + stat(A.comRima ? Math.round(100 * A.rimadas / A.comRima) + '%' : '–', 'linhas com rima') +
    stat(A.sylP, 'sílabas poéticas') + stat(A.sylG, 'sílabas gramaticais') + '</div>';
  h += '<div class="card" style="margin-top:12px"><h3>Por seção</h3><table><tr><th>Seção</th><th class="n">Linhas</th><th class="n">Sílabas</th><th class="n">Média</th><th>Rima</th></tr>' +
    A.secs.map(function (a, si) { return '<tr><td>' + esc(secNome(song, si)) + '</td><td class="n">' + a.n + '</td><td class="n">' + a.sylP + '</td><td class="n">' + (a.n ? (a.sylP / a.n).toFixed(1).replace('.', ',') : '–') + '</td><td>' + esc(a.esquema) + '</td></tr>'; }).join('') + '</table></div>';
  h += '<div class="card"><h3>Duração cantada (estimativa)</h3><div class="row"><label class="small muted">BPM</label><input id="bpm" class="field" type="number" inputmode="numeric" min="40" max="220" value="' + bpm + '" style="width:90px;margin:0">' +
    '<label class="small muted" style="margin-left:8px">Sílabas por tempo</label><div class="seg">' + [1, 2, 3, 4].map(function (k) { return '<button data-act="spb" data-v="' + k + '" class="' + (spb === k ? 'on' : '') + '">' + k + '</button>'; }).join('') + '</div></div>' +
    '<div class="stat" style="margin-top:10px"><div class="v">' + fmtT(dur) + '</div><div class="k">só a parte cantada, uma vez cada seção (' + A.sylG + ' sílabas ÷ ' + spb + ' por tempo a ' + bpm + ' BPM). Intro, solos e repetições somam por fora.</div></div></div>';
  view.innerHTML = h;
}
function stat(v, k) { return '<div class="stat"><div class="v">' + v + '</div><div class="k">' + k + '</div></div>'; }

// ---------- folhas (sheets) ----------
var sheet = $('#sheet');
function openSheet(html) { sheet.innerHTML = '<div class="panel"><div class="grab"></div>' + html + '</div>'; sheet.classList.remove('hidden'); }
function closeSheet() { sheet.classList.add('hidden'); sheet.innerHTML = ''; }
sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
var detailRef = null;
function openDetail(si, li) {
  var song = cur(), l = song.sections[si].lines[li], r = an(l.t), A = analisar(song), inf = A.secs[si].info[li];
  detailRef = { si: si, li: li };
  if (r.vazio) { openSheet('<h2>Linha vazia</h2><button class="btn red" data-act="delline">Apagar linha</button>'); return; }
  var big = r.silabas.map(function (x, i) { return '<span class="' + (x.pos ? 'p' : x.ton ? 't' : '') + '">' + esc(x.t) + '<sup>' + (x.pos ? '' : i + 1) + '</sup></span>'; }).join('');
  var h = '<h2>' + esc(secNome(song, si)) + ' · linha ' + (li + 1) + '</h2><div class="syl-big">' + big + '</div>' +
    '<div class="grid">' + stat(r.poet, 'sílabas poéticas') + stat(r.gram, 'sílabas gramaticais') + '</div>' +
    '<p class="small" style="margin-top:10px">Sílabas fortes nas posições <b style="color:var(--tx)">' + r.tonicas.join(', ') + '</b>. A conta poética para na última sílaba forte; o que vem depois (apagado) não conta.</p>';
  if (inf.par) h += '<p class="bad small">' + esc(inf.par.nome) + ' tem ' + inf.par.n + ' sílabas nesta linha. Esta tem ' + r.poet + '.</p>';
  var parceiros = [];
  A.secs[si].info.forEach(function (x, j) { if (j !== li && x.letra === inf.letra && inf.tipo !== 'sem') parceiros.push(song.sections[si].lines[j].t); });
  h += '<p class="small">Rima: <b style="color:var(--tx)">-' + esc(r.rima.fim) + '</b> · ' + (inf.tipo === 'perfeita' ? 'rima perfeita' : inf.tipo === 'toante' ? 'rima toante' : 'sem par nesta seção') + (parceiros.length ? ' com “' + esc(parceiros[0]) + '”' : '') + '</p>';
  h += '<div class="small muted" style="margin-top:10px">Energia</div><div class="seg" style="margin:6px 0">' + EN.map(function (k) { return '<button data-act="setenergy" data-v="' + k + '" class="' + ((l.e || '') === k ? 'on' : '') + '">' + EN_TXT[k] + ' ' + (k === '' ? 'nenhuma' : k === 'a' ? 'alta' : k === 'b' ? 'baixa' : 'contraste') + '</button>'; }).join('') + '</div>';
  h += '<div class="row" style="margin-top:8px"><button class="btn' + (l.h ? ' on' : '') + '" data-act="hook">★ Gancho</button><button class="btn" data-act="rimade" data-v="' + esc(r.ultima) + '">♪ Rimas para “' + esc(r.ultima) + '”</button><button class="btn" data-act="lineup">↑</button><button class="btn" data-act="linedown">↓</button><button class="btn red" data-act="delline">Apagar</button></div>';
  openSheet(h);
}
function openSecMenu(si) {
  var song = cur(), s = song.sections[si];
  openSheet('<h2>' + esc(secNome(song, si)) + '</h2><div class="small muted">Tipo</div><div class="chips">' + TIPOS.map(function (t) { return '<button class="chipw' + (s.tipo === t[0] ? ' on' : '') + '" data-act="sectipo" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div class="small muted" style="margin-top:8px">Nome próprio (opcional)</div><input class="field" id="secnome" value="' + esc(s.nome) + '" placeholder="' + esc(TIPO_NOME[s.tipo]) + '">' +
    '<div class="row"><button class="btn gold" data-act="secsalva" data-v="' + si + '">Salvar nome</button><button class="btn" data-act="secdup" data-v="' + si + '">Duplicar</button><button class="btn red" data-act="secdel" data-v="' + si + '">Apagar seção</button></div>');
  detailRef = { si: si };
}
function openSongs() {
  var song = cur();
  var list = st.songs.slice().sort(function (a, b) { return (b.upd || 0) - (a.upd || 0); });
  openSheet('<h2>Suas letras</h2><div class="small muted">Título desta letra</div><input class="field" id="titulo" value="' + esc(song.title) + '">' +
    '<div class="row"><button class="btn gold" data-act="novalet">+ Nova letra</button><button class="btn" data-act="colar">Colar letra pronta</button><button class="btn" data-act="duplet">Duplicar</button><button class="btn red" data-act="dellet">Apagar</button></div><div style="height:8px"></div>' +
    list.map(function (s) { return '<button class="songrow' + (s.id === st.cur ? ' on' : '') + '" data-act="abrir" data-v="' + s.id + '"><span class="t">' + esc(s.title || 'Sem título') + '</span>' + (s.exemplo ? '<span class="tag">exemplo</span>' : '') + '<span class="d">' + (s.upd ? new Date(s.upd).toLocaleDateString('pt-BR') : '') + '</span></button>'; }).join('') +
    '<div class="card" style="margin-top:12px"><h3>Cópia de segurança</h3><p class="small">As letras ficam só neste aparelho. Salve um arquivo de vez em quando (no iPhone, vai para o app Arquivos) e abra-o em outro aparelho se quiser.</p><div class="row"><button class="btn" data-act="backup">Salvar arquivo</button><button class="btn" data-act="restaurar">Abrir arquivo</button></div><input type="file" id="fileIn" accept=".json,application/json" hidden></div>');
}
function textoSimples(song) {
  return (song.title ? song.title + '\n\n' : '') + song.sections.map(function (s) { return s.lines.map(function (l) { return l.t.trim(); }).filter(Boolean).join('\n'); }).filter(Boolean).join('\n\n') + '\n';
}
function textoFormatado(song) {
  var A = analisar(song), o = (song.title || 'Sem título') + '\n';
  if (song.historia) o += 'História: ' + song.historia + '\n';
  if (song.sentimento) o += 'Sentimento: ' + song.sentimento + '\n';
  song.sections.forEach(function (s, si) {
    var a = A.secs[si];
    o += '\n[' + secNome(song, si) + ']' + (a.esquema ? '  rima ' + a.esquema : '') + '\n';
    s.lines.forEach(function (l, li) { var r = a.R[li]; if (r.vazio) return; o += l.t.trim() + '  (' + r.poet + (r.gram !== r.poet ? '/' + r.gram : '') + (a.info[li].letra ? ' · ' + a.info[li].letra : '') + (l.e ? ' · ' + EN_NOME[l.e].split(' ')[0] : '') + (l.h ? ' · ★' : '') + ')\n'; });
  });
  return o + '\n(sílabas poéticas/gramaticais · letra da rima · energia)\n';
}
function openExport() {
  openSheet('<h2>Exportar “' + esc(cur().title) + '”</h2><div class="row" style="flex-direction:column;align-items:stretch">' +
    '<button class="btn" data-act="copiartxt">Copiar letra (texto simples)</button><button class="btn" data-act="copiarfmt">Copiar com seções e sílabas</button>' +
    (navigator.share ? '<button class="btn" data-act="share">Compartilhar…</button>' : '') + '<button class="btn" data-act="baixartxt">Baixar arquivo .txt</button></div>' +
    '<p class="small muted">Compartilhar e copiar só acontecem quando você toca. O app não envia nada sozinho.</p>');
}
function openHelp() {
  openSheet('<div class="help"><h2>Como usar</h2><ol>' +
    '<li><b>Escreva</b> uma linha por caixinha. Enter cria a próxima linha; apagar uma linha vazia junta com a de cima.</li>' +
    '<li>O <b>número</b> à direita é a contagem poética de sílabas (até a última sílaba forte, juntando vogais entre palavras). Embaixo da linha aparecem as sílabas, com as fortes em dourado.</li>' +
    '<li>A <b>letra</b> ao lado do número é o esquema de rima (A, B…). Sublinhada = rima toante. <b>x</b> = linha sem par.</li>' +
    '<li>Número <b>vermelho</b>: essa linha tem contagem diferente da mesma linha na estrofe irmã (ex.: Verso 2 contra Verso 1). Assim os dois cabem na mesma melodia.</li>' +
    '<li>Botão à esquerda: <b>energia</b> da linha (▲ alta, ▼ baixa, ◐ contraste). Veja o gráfico na aba Método.</li>' +
    '<li>Toque no número para ver detalhes, marcar ★ <b>gancho</b> e buscar <b>rimas</b>.</li>' +
    '<li>Toque no nome da seção para mudar o tipo (verso, refrão, ponte…). Use ↑ ↓ para reordenar.</li>' +
    '<li><b>⇪</b> no topo copia, compartilha ou baixa a letra.</li></ol>' +
    '<h2 style="margin-top:14px">Instalar no iPhone</h2><p class="muted">Abra no <b>Safari</b> → toque em <b>Compartilhar</b> (quadrado com seta) → <b>Adicionar à Tela de Início</b>. Depois funciona até sem internet.</p>' +
    '<div class="lock">🔒 Privado: suas letras ficam só neste aparelho. Nada é enviado para servidor nem para IA. Faça uma cópia de segurança em Suas letras → Salvar arquivo.</div>' +
    '<div class="row" style="margin-top:12px"><button class="btn gold" data-act="close">Entendi</button></div></div>');
  st.opts.seenHelp = true; save();
}
function parseColado(txt) {
  var secs = [], cur0 = null, blocks = [];
  var head = /^\s*[\[(]?\s*(intro|introdução|verso|estrofe|pr[ée][\s-]?refr[ãa]o|refr[ãa]o|coro|ponte|bridge|final|outro|tag|gancho)(\s*\d+)?(\s*x\s*\d+)?\s*[\])]?\s*:?\s*$/i;
  txt.replace(/\r/g, '').split('\n').forEach(function (raw) {
    var t = raw.trim(), m = t.match(head);
    if (m) { var k = m[1].toLowerCase(); var tipo = /intro/.test(k) ? 'intro' : /pr/.test(k) && /refr/.test(k) ? 'pre' : /refr|coro/.test(k) ? 'refrao' : /ponte|bridge/.test(k) ? 'ponte' : /final|outro/.test(k) ? 'final' : /tag|gancho/.test(k) ? 'tag' : 'verso'; cur0 = sec(tipo, []); secs.push(cur0); return; }
    if (!t) { if (cur0 && cur0.lines.length) cur0 = null; return; }
    if (!cur0) { cur0 = sec('verso', []); secs.push(cur0); }
    cur0.lines.push(L(t));
  });
  // bloco repetido idêntico = refrão
  var seen = {};
  secs.forEach(function (s) { var k = s.lines.map(function (l) { return l.t.toLowerCase(); }).join('|'); if (seen[k] && s.tipo === 'verso') { s.tipo = 'refrao'; seen[k].tipo = 'refrao'; } else seen[k] = s; });
  return secs.filter(function (s) { return s.lines.length; });
}
function download(name, text, type) {
  var b = new Blob([text], { type: type || 'text/plain;charset=utf-8' }), u = URL.createObjectURL(b), a = document.createElement('a');
  a.href = u; a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(u); a.remove(); }, 1500);
}
function copiar(t, msg) {
  var done = function () { toast(msg || 'Copiado'); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, function () { fallbackCopy(t); done(); });
  else { fallbackCopy(t); done(); }
}
function fallbackCopy(t) { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} ta.remove(); }
var toastT;
function toast(m) { var t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 1800); }
function slug(s) { return (S.strip(s || 'letra').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'letra'); }

// ---------- eventos ----------
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-act]'); if (!b) return;
  var act = b.dataset.act, v = b.dataset.v, song = cur();
  var secEl = b.closest('.sec'), lnEl = b.closest('.ln');
  var si = secEl ? +secEl.dataset.s : null, li = lnEl ? +lnEl.dataset.l : null;
  switch (act) {
    case 'tab': tab = v; window.scrollTo(0, 0); render(); break;
    case 'songs': openSongs(); break;
    case 'help': openHelp(); break;
    case 'export': openExport(); break;
    case 'close': closeSheet(); break;
    case 'energy': var l = song.sections[si].lines[li]; l.e = EN[(EN.indexOf(l.e || '') + 1) % 4]; save(); refresh(); break;
    case 'detail': openDetail(si, li); break;
    case 'setenergy': song.sections[detailRef.si].lines[detailRef.li].e = v; save(); closeSheet(); render(); toast('Energia: ' + EN_NOME[v]); break;
    case 'hook': var hl = song.sections[detailRef.si].lines[detailRef.li]; hl.h = !hl.h; save(); closeSheet(); render(); toast(hl.h ? '★ Marcada como gancho' : 'Gancho removido'); break;
    case 'delline': var ls = song.sections[detailRef.si].lines; ls.splice(detailRef.li, 1); if (!ls.length) ls.push(L('')); save(); closeSheet(); render(); break;
    case 'lineup': case 'linedown': var ls2 = song.sections[detailRef.si].lines, i2 = detailRef.li, j2 = act === 'lineup' ? i2 - 1 : i2 + 1; if (j2 >= 0 && j2 < ls2.length) { var t2 = ls2[i2]; ls2[i2] = ls2[j2]; ls2[j2] = t2; save(); } closeSheet(); render(); break;
    case 'addline': song.sections[si].lines.push(L('')); save(); render(); focusLine(si, song.sections[si].lines.length - 1); break;
    case 'secup': case 'secdown': var j = act === 'secup' ? si - 1 : si + 1; if (j >= 0 && j < song.sections.length) { var t = song.sections[si]; song.sections[si] = song.sections[j]; song.sections[j] = t; save(); render(); } break;
    case 'secmenu': openSecMenu(si); break;
    case 'sectipo': song.sections[detailRef.si].tipo = v; save(); render(); openSecMenu(detailRef.si); break;
    case 'secsalva': song.sections[+v].nome = $('#secnome').value.trim(); save(); closeSheet(); render(); break;
    case 'secdup': var c = JSON.parse(JSON.stringify(song.sections[+v])); c.id = uid(); c.nome = ''; song.sections.splice(+v + 1, 0, c); save(); closeSheet(); render(); toast('Seção duplicada'); break;
    case 'secdel': if (confirm('Apagar esta seção?')) { song.sections.splice(+v, 1); if (!song.sections.length) song.sections.push(sec('verso', [L('')])); save(); closeSheet(); render(); } break;
    case 'addsec': openSheet('<h2>Nova seção</h2><div class="chips">' + TIPOS.map(function (t) { return '<button class="chipw" data-act="novasec" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><p class="small">Dica: um segundo Verso é comparado com o primeiro, linha por linha.</p>'); break;
    case 'novasec': var nl = v === 'refrao' || v === 'verso' ? 4 : 2; var ns = []; for (var k = 0; k < nl; k++) ns.push(L('')); song.sections.push(sec(v, ns)); save(); closeSheet(); render(); focusLine(song.sections.length - 1, 0); break;
    case 'optsy': st.opts.sy = v === '1'; save(); render(); break;
    case 'optgram': st.opts.gram = v === '1'; save(); render(); break;
    case 'rimabusca': buscaRima($('#rq').value); break;
    case 'rimade': rimaQ = v; tab = 'rimas'; closeSheet(); window.scrollTo(0, 0); render(); break;
    case 'copiar': copiar(v, '“' + v + '” copiado'); break;
    case 'sent': song.sentimento = song.sentimento === v ? '' : v; save(); render(); break;
    case 'pub': song.publico = v; save(); render(); break;
    case 'spb': song.spb = +v; save(); render(); break;
    case 'abrir': st.cur = v; save(); closeSheet(); tab = 'letra'; render(); break;
    case 'novalet': var n = novaLetra(); st.songs.push(n); st.cur = n.id; save(); closeSheet(); tab = 'letra'; render(); focusLine(0, 0); break;
    case 'duplet': var d = JSON.parse(JSON.stringify(song)); d.id = uid(); d.title = song.title + ' (cópia)'; delete d.exemplo; st.songs.push(d); st.cur = d.id; save(); closeSheet(); render(); toast('Letra duplicada'); break;
    case 'dellet': if (confirm('Apagar “' + song.title + '”? Isso não tem volta (a não ser por um arquivo de cópia).')) { st.songs = st.songs.filter(function (s) { return s.id !== song.id; }); if (!st.songs.length) st.songs.push(novaLetra()); st.cur = st.songs[0].id; save(); closeSheet(); render(); } break;
    case 'colar': openSheet('<h2>Colar letra pronta</h2><p class="small">Cole a letra. Linhas como [Refrão] ou “Verso 2” viram seções; linha em branco separa estrofes.</p><textarea class="field" id="colado" style="min-height:220px" placeholder="[Verso]\nPrimeira linha…"></textarea><input class="field" id="coltit" placeholder="Título"><button class="btn gold" data-act="colarok">Criar letra</button>'); break;
    case 'colarok': var secs = parseColado($('#colado').value); if (!secs.length) { toast('Nada para importar'); break; } var nn = novaLetra(); nn.title = $('#coltit').value.trim() || 'Letra colada'; nn.sections = secs; st.songs.push(nn); st.cur = nn.id; save(); closeSheet(); tab = 'letra'; render(); toast('Letra criada'); break;
    case 'backup': download('caderno-de-letras-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ app: 'caderno-de-letras', v: 1, songs: st.songs }, null, 1), 'application/json'); toast('Arquivo salvo'); break;
    case 'restaurar': $('#fileIn').click(); break;
    case 'copiartxt': copiar(textoSimples(song), 'Letra copiada'); break;
    case 'copiarfmt': copiar(textoFormatado(song), 'Letra com sílabas copiada'); break;
    case 'share': navigator.share({ title: song.title, text: textoFormatado(song) }).catch(function () {}); break;
    case 'baixartxt': download(slug(song.title) + '.txt', textoFormatado(song)); break;
  }
});
document.addEventListener('change', function (e) {
  if (e.target.id === 'titulo') { cur().title = e.target.value.trim() || 'Sem título'; save(); $('#songName').textContent = cur().title; }
  if (e.target.id === 'bpm') { cur().bpm = Math.max(40, Math.min(220, +e.target.value || 80)); save(); render(); }
  if (e.target.id === 'fileIn' && e.target.files[0]) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var d = JSON.parse(fr.result), songs = d.songs || [], n = 0;
        songs.forEach(function (s) { if (!s || !s.sections) return; var ex = st.songs.filter(function (x) { return x.id === s.id; })[0]; if (ex) { if ((s.upd || 0) > (ex.upd || 0)) { st.songs[st.songs.indexOf(ex)] = s; n++; } } else { st.songs.push(s); n++; } });
        save(true); closeSheet(); render(); toast(n + ' letra' + (n === 1 ? '' : 's') + ' importada' + (n === 1 ? '' : 's'));
      } catch (err) { toast('Arquivo inválido'); }
    };
    fr.readAsText(e.target.files[0]);
  }
});
document.addEventListener('input', function (e) {
  var t = e.target;
  if (t.id === 'hist') { cur().historia = t.value; save(); return; }
  if (!t.classList.contains('tx')) return;
  var si = +t.closest('.sec').dataset.s, li = +t.closest('.ln').dataset.l, song = cur();
  if (t.value.indexOf('\n') >= 0) return;
  song.sections[si].lines[li].t = t.value; save(); refresh();
});
document.addEventListener('keydown', function (e) {
  var t = e.target;
  if (t.id === 'rq' && e.key === 'Enter') { buscaRima(t.value); return; }
  if (!t.classList || !t.classList.contains('tx') || e.isComposing) return;
  var si = +t.closest('.sec').dataset.s, li = +t.closest('.ln').dataset.l, song = cur(), ls = song.sections[si].lines;
  if (e.key === 'Enter') {
    e.preventDefault();
    var p = t.selectionStart, a = t.value.slice(0, p), b = t.value.slice(p);
    ls[li].t = a; ls.splice(li + 1, 0, L(b)); save(); render(); focusLine(si, li + 1, 0);
  } else if (e.key === 'Backspace' && t.selectionStart === 0 && t.selectionEnd === 0 && li > 0) {
    e.preventDefault();
    var prev = ls[li - 1].t, pos = prev.length; ls[li - 1].t = prev + t.value; ls.splice(li, 1); save(); render(); focusLine(si, li - 1, pos);
  } else if (e.key === 'ArrowDown' && li < ls.length - 1) { e.preventDefault(); focusLine(si, li + 1); }
  else if (e.key === 'ArrowUp' && li > 0) { e.preventDefault(); focusLine(si, li - 1); }
});
document.addEventListener('paste', function (e) {
  var t = e.target; if (!t.classList || !t.classList.contains('tx')) return;
  var txt = (e.clipboardData || window.clipboardData).getData('text'); if (!txt || txt.indexOf('\n') < 0) return;
  e.preventDefault();
  var si = +t.closest('.sec').dataset.s, li = +t.closest('.ln').dataset.l, ls = cur().sections[si].lines;
  var parts = txt.replace(/\r/g, '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
  var p = t.selectionStart, a = t.value.slice(0, p), b = t.value.slice(t.selectionEnd);
  ls[li].t = a + parts[0];
  for (var i = 1; i < parts.length; i++) ls.splice(li + i, 0, L(parts[i]));
  ls[li + parts.length - 1].t += b; save(); render(); focusLine(si, li + parts.length - 1);
});

render();
if (!st.opts.seenHelp) setTimeout(openHelp, 400);
if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(function () {});
window.__CL = { st: function () { return st; }, analisar: function () { return analisar(cur()); }, buscaRima: buscaRima, loadDic: loadDic };
})();
