/* Caderno de Letras — motor de sílabas, tonicidade e rima (PT-BR). Roda 100% no aparelho. */
(function (root) {
'use strict';
function strip(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function isVowelCh(c) { return 'aeiouáéíóúâêôãõàüy'.indexOf(c) >= 0; }
var ATONAS = {};
('o a os as e ou de da do das dos em no na nos nas num numa me te se lhe lhes vos que mas nem por pra pro pras pros com sem sob lo la los las ao aos à às mo ma to ta').split(' ').forEach(function (w) { ATONAS[w] = 1; });

function clean(w) {
  return w.toLowerCase().replace(/[\u2019'\u0060\u00b4]/g, '').replace(/y/g, 'i').replace(/[^a-záéíóúâêôãõàüç]/g, '');
}

// Separa uma palavra em sílabas. Retorna {syl:[...], tipos:'CV..', stress:índice, word}
function silabar(word) {
  var w = clean(word);
  if (!w) return { syl: [], stress: -1, word: w, tipos: '' };
  if (w === 'ao' || w === 'aos') return { syl: [w], stress: 0, word: w, tipos: w === 'ao' ? 'VV' : 'VVC' };
  var n = w.length, t = [], i;
  for (i = 0; i < n; i++) t.push(isVowelCh(w[i]) ? 'V' : 'C');
  for (i = 1; i < n - 1; i++) {
    if ((w[i] === 'u' || w[i] === 'ü') && (w[i - 1] === 'q' || w[i - 1] === 'g') && t[i + 1] === 'V') t[i] = 'C';
  }
  var nuclei = [];
  i = 0;
  while (i < n) {
    if (t[i] !== 'V') { i++; continue; }
    var j = i; while (j < n && t[j] === 'V') j++;
    var k = i;
    while (k < j) {
      if (k + 1 < j && ditongo(w, k, k + 1, j)) { nuclei.push([k, k + 1]); k += 2; }
      else { nuclei.push([k, k]); k++; }
    }
    i = j;
  }
  if (!nuclei.length) return { syl: [w], stress: 0, word: w, tipos: t.join('') };
  var bounds = [0];
  for (var q = 1; q < nuclei.length; q++) {
    var a = nuclei[q - 1][1] + 1, b = nuclei[q][0];
    bounds.push(b - onsetLen(w.slice(a, b), t.slice(a, b)));
  }
  bounds.push(n);
  var syl = [];
  for (q = 0; q < bounds.length - 1; q++) syl.push(w.slice(bounds[q], bounds[q + 1]));
  return { syl: syl, stress: tonica(w, syl), word: w, tipos: t.join('') };
}

function ditongo(w, a, b, runEnd) {
  var x = w[a], y = w[b];
  if ((x === 'ã' && (y === 'e' || y === 'o')) || (x === 'õ' && y === 'e')) return true;
  if (y !== 'i' && y !== 'u') return false;            // crescente ou vogais fortes = hiato
  if (x === y) return false;                            // xi-i-ta
  if (b === runEnd - 1) {                               // ra-i-nha, ca-ir, ru-im, ju-iz, a-in-da
    var rest = w.slice(b + 1);
    if (/^nh/.test(rest)) return false;
    if (/^[rlzmn]([^aeiouáéíóúâêôãõh]|$)/.test(rest)) return false;
  }
  return true;
}

function onsetLen(cons, tt) {
  var L = cons.length; if (!L) return 0;
  var last2 = cons.slice(-2);
  if (L >= 2 && tt[L - 1] === 'C' && (cons[L - 1] === 'u' || cons[L - 1] === 'ü')) return 2;   // qu / gu
  if (/^(ch|lh|nh)$/.test(last2)) return 2;
  if (L >= 2 && /^[pbtdcgfvk][lr]$/.test(last2)) return 2;
  if (L >= 2 && cons[L - 1] === 'h') return 2;
  return 1;
}

function tonica(w, syl) {
  var i;
  for (i = 0; i < syl.length; i++) if (/[áéíóúâêô]/.test(syl[i])) return i;
  for (i = 0; i < syl.length; i++) if (/[ãõ]/.test(syl[i])) return i;
  if (syl.length === 1) return 0;
  var s = strip(w.replace(/ç/g, 'c'));
  var lastSyl = strip(syl[syl.length - 1]);
  if (/(is|us|ins|uns|ons|i|u|im|um|om)$/.test(s)) return syl.length - 1;
  if (/(ai|ei|oi|ui|au|eu|ou|iu)s?$/.test(lastSyl)) return syl.length - 1;
  if (/[rlzxtkdbpcgnwhfjv]$/.test(s)) return syl.length - 1;
  return syl.length - 2;
}

function tokens(line) {
  var out = [], re = /[A-Za-zÀ-ÿ\u2019'\u00b4]+/g, m;
  var src = (line || '').replace(/-/g, ' ');
  while ((m = re.exec(src))) { var c = clean(m[0]); if (c) out.push({ raw: m[0], w: c }); }
  return out;
}

function analisarPalavra(raw) {
  var r = silabar(raw);
  r.atona = !!ATONAS[r.word] && r.syl.length === 1;
  return r;
}

function terminaVogalSimples(a) {
  var t = a.tipos, n = t.length;
  if (a.word === 'ao' || a.word === 'aos') return false;
  return t[n - 1] === 'V' && (n === 1 || t[n - 2] === 'C');
}

// Verso: contagem gramatical, poética (sinalefa/elisão + até a última tônica), tônicas e rima
function analisarVerso(line) {
  var ws = tokens(line).map(function (t) { var a = analisarPalavra(t.w); a.raw = t.raw; return a; }).filter(function (a) { return a.syl.length; });
  if (!ws.length) return { vazio: true, gram: 0, poet: 0, total: 0, tonicas: [], silabas: [], rima: null };
  var gram = 0; ws.forEach(function (a) { gram += a.syl.length; });
  ws[ws.length - 1].atona = false;                      // fim de verso é sempre tônico
  var seq = [];
  ws.forEach(function (a, wi) {
    var startsV = /^h?[aeiouáéíóúâêôãõà]/.test(a.word);
    a.syl.forEach(function (s, si) {
      var ton = !a.atona && si === a.stress;
      var ultima = si === a.syl.length - 1;
      var elide = ultima && terminaVogalSimples(a) && (a.atona || a.stress !== si);
      if (si === 0 && wi > 0 && startsV && seq.length && seq[seq.length - 1].podeElidir) {
        var pl = seq[seq.length - 1];
        pl.t += '\u203f' + s; pl.ton = pl.ton || ton; pl.podeElidir = elide; pl.elisao = true;
        return;
      }
      seq.push({ t: s, ton: ton, w: wi, podeElidir: elide });
    });
  });
  var last = -1; seq.forEach(function (x, i) { if (x.ton) last = i; });
  if (last < 0) last = seq.length - 1;
  var tonicas = []; seq.forEach(function (x, i) { if (x.ton && i <= last) tonicas.push(i + 1); });
  var lw = ws[ws.length - 1];
  return {
    vazio: false, gram: gram, poet: last + 1, total: seq.length, tonicas: tonicas,
    silabas: seq.map(function (x, i) { return { t: x.t, ton: x.ton, pos: i > last, el: !!x.elisao }; }),
    rima: rimaDe(lw), ultima: lw.word
  };
}

// ---------- RIMA ----------
function fon(s) {
  s = s.toLowerCase().replace(/ç/g, 's').replace(/ã/g, 'aN').replace(/õ/g, 'oN');
  s = strip(s).replace(/y/g, 'i').replace(/w/g, 'u').replace(/k/g, 'c');
  s = s.replace(/ch/g, 'X').replace(/lh/g, 'L').replace(/nh/g, 'Y').replace(/h/g, '');
  s = s.replace(/rr/g, 'R').replace(/ss/g, 'S').replace(/([aeiouN])s(?=[aeiou])/g, '$1z').replace(/S/g, 's').replace(/sc(?=[ei])/g, 's');
  s = s.replace(/qu(?=[ei])/g, 'K').replace(/gu(?=[ei])/g, 'G').replace(/q/g, 'K');
  s = s.replace(/c(?=[ei])/g, 's').replace(/c/g, 'K').replace(/g(?=[ei])/g, 'J').replace(/j/g, 'J').replace(/g/g, 'G');
  s = s.replace(/[mn](?=[^aeiou]|$)/g, 'N').replace(/l(?=[^aeiou]|$)/g, 'u').replace(/[zx]$/, 's').replace(/z(?=[^aeiou])/g, 's');
  return s.replace(/NN/g, 'N');
}
function offsetDe(a, i) { var o = 0; for (var k = 0; k < i; k++) o += a.syl[k].length; return o; }
function rimaDe(a) {
  if (!a || !a.syl.length) return null;
  var st = a.stress < 0 ? a.syl.length - 1 : a.stress;
  var s0 = a.syl[st], off = offsetDe(a, st), vpos = 0, p, i;
  for (p = 0; p < s0.length; p++) if (a.tipos[off + p] === 'V') { vpos = p; break; }
  var tail = s0.slice(vpos) + a.syl.slice(st + 1).join('');
  var vog = [];
  for (i = st; i < a.syl.length; i++) {
    var sy = a.syl[i], o2 = offsetDe(a, i);
    for (p = 0; p < sy.length; p++) if (a.tipos[o2 + p] === 'V') { vog.push(strip(sy[p])); break; }
  }
  return { fim: tail, perfeita: fon(tail), toante: vog.join('') };
}
function rimaPalavra(w) { return rimaDe(analisarPalavra(w)); }

var api = { silabar: silabar, analisarVerso: analisarVerso, analisarPalavra: analisarPalavra, rimaPalavra: rimaPalavra, fon: fon, strip: strip, tokens: tokens, ATONAS: ATONAS };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Silabas = api;
})(typeof self !== 'undefined' ? self : this);
