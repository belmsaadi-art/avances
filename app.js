/* Même taille à tous les niveaux de zoom */
function zoom(){
const de=document.documentElement,fine=matchMedia("(pointer:fine)").matches&&!matchMedia("(pointer:coarse)").matches;let z;
if(fine){let f=outerWidth>0?outerWidth/innerWidth:1;if(!(f>.3&&f<=5))f=1;
const ST=[.25,.33,.5,.67,.75,.8,.9,1,1.1,1.25,1.5,1.75,2,2.5,3,4,5];let bs=1,bd=9;for(const q of ST){const d=Math.abs(q-f)/q;if(d<bd){bd=d;bs=q}}if(bd<.07)f=bs;
z=Math.max(.4,Math.min(4,1/f))}
else{const land=innerWidth>innerHeight,sw=land?Math.max(screen.width||0,screen.height||0):Math.min(screen.width||0,screen.height||0),f=sw>0?Math.max(.25,Math.min(2,sw/innerWidth)):1;z=Math.max(.75,Math.min(1.2,innerWidth*f/390))/f}
de.style.setProperty("--z",z.toFixed(3));const ew=innerWidth/z;de.classList.toggle("dk",ew>=960);de.classList.toggle("dk2",ew>=1400);return z}
zoom();addEventListener("resize",zoom);
/* ---------- Outils ---------- */
const $ = i => document.getElementById(i);
const ico = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const IC = { home: ico('<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>'), add: ico('<path d="M12 5v14M5 12h14"/>'), people: ico('<circle cx="9" cy="8" r="3.5"/><path d="M3 20c0-4 2.500-6 6-6s6 2 6 6M16 5a3.500 3.500 0 010 6.500M18 14.500c2 .8 3 2.700 3 5.500"/>'), chart: ico('<path d="M5 20v-7M12 20V5M19 20v-10"/>'), next: ico('<path d="M9 6l6 6-6 6"/>'), prev: ico('<path d="M15 6l-6 6 6 6"/>'), send: ico('<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'), lock: ico('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>'), sync: ico('<path d="M20 11a8 8 0 00-14-4L4 9M4 4v5h5M4 13a8 8 0 0014 4l2-2M20 20v-5h-5"/>'), check: ico('<path d="M5 12l5 5 9-10"/>'), warn: ico('<path d="M12 4L2.500 20h19zM12 10v4M12 17v.1"/>'), x: ico('<path d="M6 6l12 12M18 6L6 18"/>'), pen: ico('<path d="M5 19l1-4L16 5l3 3L9 18z"/>') };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => { const [i, d] = String(Math.round(n * 100) / 100).split('.'); return i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') + (d ? ',' + d.padEnd(2, '0') : ''); };
const fmt = n => num(n) + '\u00a0DH';
const amount = s => { const t = String(s).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); return /^\d+(\.\d{1,2})?$/.test(t) ? Number(t) : NaN; };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const ago = n => { const d = new Date(); d.setDate(d.getDate() - n); return iso(d); };
const fd = s => s.split('-').reverse().join('/');
const sortN = a => [...a].sort((x, y) => x.localeCompare(y));
const sum = l => Math.round(l.reduce((t, e) => t + e.v, 0) * 100) / 100;
const cls = v => v > 0 ? 'owe' : v < 0 ? 'good' : '';
const plural = (n, w) => n + ' ' + w + (n > 1 ? 's' : '');
const initials = n => n.split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
/* Réponse claire après chaque action : plein écran, vert = fait, rouge = pas fait */
let tt, doneNext = null;
function answer(ok, title, body = '', acts = '') {
  const m = $('done'); clearTimeout(tt); m.className = ok ? '' : 'bad'; m.innerHTML = (ok ? IC.check : IC.x) + `<h2>${title}</h2>${body}${acts ? `<div class="acts">${acts}</div>` : ''}`; m.hidden = false; navigator.vibrate?.(ok ? 40 : [80, 60, 80]);
  if (!acts) tt = setTimeout(() => m.hidden = true, 1700);
}
const toast = (t, sub = '') => answer(true, esc(t), sub ? `<p>${esc(sub)}</p>` : '');

/* ---------- Google Sheets : mêmes appels et mêmes données qu'avant ---------- */
const EXRE = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/;
let EXEC = ''; try { EXEC = localStorage.getItem('hub_exec') || ''; } catch {} if (!EXRE.test(EXEC)) EXEC = '';
let D = [], L = [], PH = {}, CFG = { seuil: 0 }, PIN = '', editor = false, open = false, synced = '', session = 0;
async function run(fn, ...a) {
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 25000);
  try {
    const r = await fetch(EXEC, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn, a }), redirect: 'follow', signal: stop.signal }), j = await r.json();
    if (j && j.ok) return j.v; throw Object.assign(new Error((j && j.e) || 'Erreur serveur'), { server: true });
  } finally { clearTimeout(t); }
}
const clean = m => String(m || '').replace(/^Error:\s*/, '').slice(0, 120);
let busy = false;
async function guarded(f, label) { if (busy) return; busy = true; $('loadT').textContent = label || 'Enregistrement…'; $('load').hidden = false; try { return await f(); } finally { busy = false; $('load').hidden = true; } }
async function call(fn, ...a) {
  if (navigator.onLine === false) { fail("Pas d'internet. Vérifie la connexion, puis recommence."); return false; }
  try { await run(fn, PIN, ...a); return true; }
  catch (e) { if (e.server && /Code invalide|Trop d/.test(e.message)) lock(clean(e.message)); else fail(e.server ? 'Refusé par le serveur : ' + clean(e.message) : "La connexion a coupé. Appuie encore sur le même bouton : rien ne sera compté deux fois.", e.server ? undefined : 'Pas confirmé'); return false; }
}
const fail = (t, h = 'Pas enregistré') => answer(false, h, `<p>${esc(t)}</p>`, `<button class="btn m" data-a="doneX">J'ai compris</button>`);
async function load() {
  const s = session; let r;
  try { r = JSON.parse(await run('getData', PIN)); }
  catch (e) { if (s !== session) return; if (e.server && /Code invalide|Trop d|EDITOR_PIN/.test(e.message)) return lock(clean(e.message)); answer(false, 'Connexion impossible', '<p>Les chiffres ne sont peut-être pas à jour.</p>'); return; }
  if (s !== session || !open) return;
  D = r.entries.filter(e => !e.hidden).map(e => ({ ...e, a: Number(e.a) || 0, b: Number(e.b) || 0, v: Number(e.v) || 0 })).sort((x, y) => x.id < y.id ? -1 : 1);
  L = r.drivers; PH = r.phones || {}; CFG = r.cfg || CFG; synced = new Date().toTimeString().slice(0, 5); refresh();
}
async function save(e) { if (!await call('saveEntry', JSON.stringify(e))) return false; const i = D.findIndex(x => x.id === e.id); if (i >= 0) { if (e.hidden) D.splice(i, 1); else D[i] = e; } else if (!e.hidden) D.push(e); return true; }

/* « Montant direct » : le COD n'a pas été écrit. Le repère est dans l'identifiant (…_d123), la feuille garde ses colonnes. */
const nid = direct => { let r = Math.random().toString(36).slice(2, 6).padEnd(4, '0'); r = direct ? 'd' + r.slice(1) : r[0] === 'd' ? 'e' + r.slice(1) : r; return 'e' + Date.now() + '_' + r; };
const direct = e => e.kind !== 'r' && e.b === 0 && Number(String(e.id).slice(1, 14)) > 1798180000000 && /_d...$/.test(e.id);
const what = e => e.kind === 'r' ? 'Remboursement' : direct(e) ? 'Montant direct' : `COD ${num(e.a)}, donné ${num(e.b)}`;
const ref = e => String(e.id).slice(-6).replace('_', '').toUpperCase();
const pend = () => D.filter(e => !e.ded);
const byName = l => { const m = new Map(); l.forEach(e => m.set(e.n, [...(m.get(e.n) || []), e])); return [...m].map(([n, l]) => ({ n, l: l.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? 1 : -1), v: sum(l) })).sort((a, b) => b.v - a.v || a.n.localeCompare(b.n)); };

/* ---------- Écrans ---------- */
const COL = { v: ['#5b2a86', '#f0e8f7', 'Violet'], b: ['#0b5cad', '#e4eefa', 'Bleu'], g: ['#0f6b4f', '#e2f2ec', 'Vert'], o: ['#b0430b', '#fbeade', 'Orange'] };
let color = 'v'; try { color = localStorage.getItem('hub_color') || 'v'; } catch {} if (!COL[color]) color = 'v';
const paint = () => { const s = document.documentElement.style; s.setProperty('--ac', COL[color][0]); s.setProperty('--ac2', COL[color][1]); }; paint();
let tab = 'home', folds = new Set(), F, R;
const month = n => { const t = new Date(); return { from: iso(new Date(t.getFullYear(), t.getMonth() - n, 1)), to: n ? iso(new Date(t.getFullYear(), t.getMonth() - n + 1, 0)) : iso(t) }; };
const blank = () => { let m = 'cod'; try { m = localStorage.getItem('hub_mode') === 'direct' ? 'direct' : 'cod'; } catch {} return { n: '', d: ago(1), other: false, kind: 'l', mode: m, a: '', b: '', x: '', id: null }; };
const range0 = () => ({ ...month(0), per: '0', n: '*', st: '*' });
F = blank(); R = range0();
const entryRow = (e, name) => `<button class="row" data-a="entry" data-id="${esc(e.id)}"><span class="mid"><b>${name ? esc(e.n) : fd(e.d)}</b><small>${name ? fd(e.d) + ' · ' : ''}${what(e)}</small></span><span style="text-align:right"><span class="amt ${cls(e.v)}">${fmt(e.v)}</span>${e.ded ? '<br><span class="tag ok">Déduit</span>' : ''}</span>${IC.next}</button>`;
function group(g, key, sub, foot) {
  const o = folds.has(key), over = key[0] === 'p' && CFG.seuil > 0 && g.v >= CFG.seuil;
  return `<section class="card"><button class="gh" data-a="fold" data-k="${esc(key)}" aria-expanded="${o}"><span class="av">${esc(initials(g.n))}</span><span class="mid"><b>${esc(g.n)}</b><small>${sub}</small>${over ? '<span class="tag bad">Seuil dépassé</span>' : ''}</span><span class="amt ${cls(g.v)}">${fmt(g.v)}</span>${IC.next}</button>${o ? g.l.map(e => entryRow(e)).join('') + (foot || '') : ''}</section>`;
}
const head = (t, v, p) => `<div class="brand"><span>${tab === 'add' ? `<button class="bk" data-a="goBack">${IC.prev}Retour</button>` : 'Avances'}</span>${open && tab !== 'add' ? `<button data-a="sync" aria-label="Actualiser">${IC.sync}</button><button data-a="lock" aria-label="Verrouiller">${IC.lock}</button>` : ''}</div><h1${v == null ? '' : ' class="s"'}>${t}</h1>${v == null ? '' : `<strong>${num(v)} <small>DH</small></strong>`}${p ? `<p>${p}</p>` : ''}`;
function home() {
  const P = pend(), G = byName(P);
  $('top').innerHTML = head('À retirer des salaires', sum(P), G.length ? plural(G.length, 'livreur') : '');
  $('main').innerHTML = (G.length ? '<h2>Par livreur</h2>' + G.map(g => group(g, 'p' + g.n, plural(g.l.length, 'opération'), editor ? `<div class="foot"><button class="btn line" data-a="statement" data-n="${esc(g.n)}">${IC.send}Envoyer son reçu</button></div>` : '')).join('') + (editor ? `<button class="btn full" style="margin-top:14rem" data-a="close">Fin de mois : tout est déduit</button>` : '')
    : `<div class="card empty" style="margin-top:14rem"><b>Rien à déduire</b>Tous les comptes sont bons.</div>`);
}
const seg = (k, v, opts) => `<div class="seg">${opts.map(([x, t]) => `<button type="button" data-a="set" data-k="${k}" data-v="${x}" aria-pressed="${x === v}">${t}</button>`).join('')}</div>`;
const field = (id, t, v) => `<label>${t}<input id="${id}" data-f inputmode="decimal" autocomplete="off" placeholder="0" value="${esc(v)}"></label>`;
function result(f) {
  if (f.kind === 'r') { const x = amount(f.x); return x > 0 ? { a: 0, b: x, v: -x, c: 'good', t: 'Il rend', s: 'Sera enlevé de son total à déduire' } : null; }
  if (f.mode === 'direct') { const x = amount(f.x); return x > 0 ? { a: x, b: 0, v: x, c: 'owe', t: 'Avance', s: 'À retirer de son salaire' } : null; }
  const a = amount(f.a), b = amount(f.b); if (isNaN(a) || isNaN(b) || !(a + b > 0)) return null; const v = Math.round((a - b) * 100) / 100;
  return { a, b, v, c: cls(v), t: v > 0 ? 'Avance' : v < 0 ? 'Il a donné en trop' : 'Compte juste', s: v > 0 ? 'À retirer de son salaire' : v < 0 ? 'Sera enlevé de son total à déduire' : "Pas d'avance" };
}
const outBox = f => { const r = result(f); return r ? `<span class="${r.c}">${r.t}<b>${fmt(Math.abs(r.v))}</b></span>` : `<span>${f.kind === 'r' ? 'Il rend' : 'Avance'}<b>0 DH</b></span>`; };
const amounts = f => f.kind === 'r' ? field('fx', 'Combien il a rendu ? (DH)', f.x) : f.mode === 'cod' ? `<div class="two">${field('fa', 'COD à donner', f.a)}${field('fb', 'Il a donné', f.b)}</div>` : field('fx', 'Combien il manque ? (DH)', f.x);
function add() {
  $('top').innerHTML = head(F.kind === 'r' ? 'Noter un remboursement' : 'Noter une avance', null, '');
  const day = F.other ? 'o' : F.d === ago(1) ? 'y' : F.d === ago(0) ? 't' : 'o';
  $('main').innerHTML = `<form id="addF" novalidate><div class="card pad">
  <label>Livreur<select id="fn" data-f><option value="">Choisir…</option>${sortN(L).map(n => `<option${n === F.n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
  <div><span class="lab">Jour</span>${seg('day', day, [['y', 'Hier'], ['t', "Aujourd'hui"], ['o', 'Autre']])}${day === 'o' ? `<label><input id="fd" data-f type="date" aria-label="Date" max="${ago(0)}" value="${F.d}"></label>` : ''}</div>
  <div><span class="lab">Je note</span>${seg('how', F.kind === 'r' ? 'r' : F.mode, [['cod', 'Le COD'], ['direct', 'Différence'], ['r', 'Il rembourse']])}</div>
  ${amounts(F)}</div><div class="save" id="save"><div><p class="err" id="addE" role="alert"></p><div id="out">${outBox(F)}</div><button class="btn go big full">Enregistrer</button></div></div></form>`; lift();
}
/* Le bouton Enregistrer reste au-dessus du clavier */
function lift() { const s = $('save'), v = window.visualViewport; if (s && v) s.style.transform = v.scale > 1.05 ? '' : `translateY(${-Math.max(0, Math.round(document.documentElement.clientHeight - v.height - v.offsetTop))}px)`; }
window.visualViewport?.addEventListener('resize', lift); window.visualViewport?.addEventListener('scroll', lift);
function drivers() {
  $('top').innerHTML = head('Livreurs', null, plural(L.length, 'livreur'));
  $('main').innerHTML = `<button class="btn go big full" data-a="driver" data-n="">${IC.add}Ajouter un livreur</button><div style="height:14rem"></div>` + (L.length ? `<section class="card">${sortN(L).map(n => `<button class="row" data-a="driver" data-n="${esc(n)}"><span class="av">${esc(initials(n))}</span><span class="mid"><b>${esc(n)}</b><small>${PH[n] ? 'WhatsApp ' + esc(PH[n]) : 'Pas de numéro WhatsApp'}</small></span>${IC.next}</button>`).join('')}</section>` : '<div class="card empty"><b>Aucun livreur</b></div>');
}
const sel = () => D.filter(e => e.d >= R.from && e.d <= R.to && (R.n === '*' || e.n === R.n) && (R.st === '*' || (R.st === 'y') === !!e.ded));
const mlabel = () => R.from === R.to ? 'le ' + fd(R.from) : `du ${fd(R.from)} au ${fd(R.to)}`;
const MN = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const months = () => Array.from({ length: 6 }, (_, i) => month(5 - i).from.slice(0, 7));
let more = false;
function stats() {
  const M = sel(), G = byName(M), ms = months(), T = ms.map(m => sum(D.filter(e => e.d.startsWith(m) && (R.n === '*' || e.n === R.n)))), mx = Math.max(1, ...T.map(Math.abs));
  $('top').innerHTML = head('Total des avances', sum(M), mlabel());
  $('main').innerHTML = `<div class="card pad">${seg('per', R.per, [['0', 'Ce mois'], ['1', 'Mois passé'], ['x', 'Autre']])}${R.per === 'x' ? `<div class="two"><label>Du<input type="date" id="rf" value="${R.from}"></label><label>Au<input type="date" id="rt" value="${R.to}"></label></div>` : ''}
  ${more || R.n !== '*' || R.st !== '*' ? `<label>Livreur<select id="rn"><option value="*">Tous</option>${sortN([...new Set([...L, ...D.map(e => e.n)])]).map(n => `<option${n === R.n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>${seg('st', R.st, [['*', 'Tout'], ['n', 'À déduire'], ['y', 'Déduit']])}` : '<button class="btn full" data-a="more">Filtrer par livreur</button>'}</div>
  <div class="kp"><div><span>À déduire</span><b>${fmt(sum(M.filter(e => !e.ded)))}</b></div><div><span>Déjà déduit</span><b>${fmt(sum(M.filter(e => e.ded)))}</b></div></div>
  <h2>Par livreur</h2>${G.length ? G.map(g => group(g, 's' + g.n, plural(g.l.length, 'opération'))).join('') : '<div class="card empty"><b>Aucune opération</b>Choisis une autre période.</div>'}
  <h2>Les 6 derniers mois</h2><div class="card cols">${ms.map((m, i) => `<div${i === 5 ? ' class="now"' : ''}><b>${num(T[i])}</b><i style="height:${Math.max(1, Math.abs(T[i]) / mx * 68)}%"></i>${MN[+m.slice(5) - 1]}</div>`).join('')}</div>
  ${M.length ? '<h2>Télécharger</h2><div class="btns"><button class="btn line" data-a="pdf">PDF</button><button class="btn line" data-a="excel">Excel</button></div>' : ''}<h2>Couleur de l'application</h2><div class="dots">${Object.entries(COL).map(([k, [c, , n]]) => `<button data-a="color" data-v="${k}" aria-label="${n}" aria-pressed="${k === color}" style="background:${c}"></button>`).join('')}</div><p class="help" style="text-align:center;margin-top:16rem">${editor ? 'Mode responsable' : 'Lecture seule'}${synced ? ', mis à jour à ' + synced : ''}</p>`;
}
function render() {
  if (!editor && (tab === 'add' || tab === 'drivers')) tab = 'home';
  $('nav').innerHTML = `<div>${[['home', IC.home, 'Accueil'], ...(editor ? [['add', IC.add, 'Avance'], ['drivers', IC.people, 'Livreurs']] : []), ['stats', IC.chart, 'Bilan']].map(([v, i, t]) => `<button data-a="tab" data-v="${v}"${v === 'add' ? ' class="add"' : ''}${v === tab ? ' aria-current="page"' : ''}>${i}${t}</button>`).join('')}</div>`;
  $('nav').hidden = tab === 'add'; ({ home, add, drivers, stats })[tab]();
}
/* Une synchro ne doit jamais effacer ce qui est en train d'être écrit */
function refresh() { if ($('main').contains(document.activeElement) && document.activeElement.matches('input,select')) return; redraw(); }
function redraw() { const y = scrollY; render(); scrollTo(0, y); }

/* ---------- Fenêtres ---------- */
let stack = [], onSub = null;
function modal(html, submit) { $('modal').innerHTML = `<form novalidate>${html.replace(/^<h2>(.*?)<\/h2>/, `<div class="mh"><h2>$1</h2><button type="button" data-a="back" aria-label="Fermer">${IC.x}</button></div>`)}</form>`; $('modal').hidden = false; onSub = submit || null; $('modal').scrollTop = 0; }
function show(f) { stack.push(f); f(); guard(); }
function closeAll() { stack = []; $('modal').hidden = true; $('modal').innerHTML = ''; }
function modalBack() { stack.pop(); const f = stack[stack.length - 1]; if (f) f(); else closeAll(); }
$('modal').onclick = e => { if (e.target === $('modal')) modalBack(); };
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'addF') addSave(); else onSub?.(); });
const find = id => D.find(e => e.id === id);
function entry(id) {
  const e = find(id); if (!e) return closeAll(); const h = (e.hist || []).slice(-3).reverse();
  modal(`<h2>${esc(e.n)}</h2><div class="facts"><p><span>Date</span><b>${fd(e.d)}</b></p>${e.kind === 'r' || direct(e) ? '' : `<p><span>COD à donner</span><b>${fmt(e.a)}</b></p><p><span>Il a donné</span><b>${fmt(e.b)}</b></p>`}<p><span>${e.kind === 'r' ? 'Remboursement' : e.v < 0 ? 'Donné en trop' : 'Avance'}</span><b class="${cls(e.v)}">${fmt(Math.abs(e.v))}</b></p><p><span>Salaire</span><b>${e.ded ? 'Déjà déduit' : 'À déduire'}</b></p></div>
  ${h.length ? `<p class="help">Ancienne version : ${h.map(o => `${fd(o.d)}, ${esc(o.n)}, COD ${num(o.a)}, donné ${num(o.b)}${o.at ? ` (modifié le ${fd(iso(new Date(o.at)))})` : ''}`).join(' ; ')}</p>` : ''}
  ${editor ? `<div class="btns"><button type="button" class="btn go full" data-a="receipt" data-id="${esc(id)}">${IC.send}Envoyer le reçu</button><button type="button" class="btn" data-a="edit" data-id="${esc(id)}">${IC.pen}Modifier</button><button type="button" class="btn" data-a="ded" data-id="${esc(id)}">${e.ded ? 'Remettre à déduire' : 'Marquer déduit'}</button><button type="button" class="btn red full" data-a="del" data-id="${esc(id)}">Supprimer</button></div>` : ''}`);
}
let E = null;
function editForm() {
  modal(`<h2>Modifier</h2><label>Livreur<select id="en" data-f>${sortN([...new Set([...L, E.n])]).map(n => `<option${n === E.n ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label><label>Date<input type="date" id="ed" data-f max="${ago(0)}" value="${E.d}"></label>${E.kind === 'r' || E.mode === 'direct' ? field('ex1', E.kind === 'r' ? 'Combien il a rendu ? (DH)' : 'Combien il manque ? (DH)', E.x) : `<div class="two">${field('ea', 'COD à donner (DH)', E.a)}${field('eb', 'Il a donné (DH)', E.b)}</div>`}<div id="eout" class="out">${outBox(E)}</div><p class="err" id="eE" role="alert"></p><div class="btns"><button class="btn go">Enregistrer</button><button type="button" class="btn" data-a="back">Annuler</button></div>`, async () => {
    const r = result(E), old = find(E.id); if (!old) return closeAll(); if (!E.d || E.d > ago(0)) return $('eE').textContent = 'Choisis une date correcte.'; if (!r) return $('eE').textContent = 'Écris un montant correct.';
    const e = { ...old, n: E.n, d: E.d, a: r.a, b: r.b, v: r.v, hist: [...(old.hist || []), { d: old.d, n: old.n, a: old.a, b: old.b, at: Date.now() }] };
    if (await guarded(() => save(e))) { closeAll(); refresh(); toast('Modifié', e.n + ', ' + fmt(e.v)); }
  });
}
const FE = { fn: ['F', 'n'], fd: ['F', 'd'], fa: ['F', 'a'], fb: ['F', 'b'], fx: ['F', 'x'], en: ['E', 'n'], ed: ['E', 'd'], ea: ['E', 'a'], eb: ['E', 'b'], ex1: ['E', 'x'] };
document.addEventListener('input', e => {
  const k = FE[e.target.id]; if (k) { const o = k[0] === 'F' ? F : E; o[k[1]] = e.target.value; $(k[0] === 'F' ? 'out' : 'eout').innerHTML = outBox(o); if (k[0] === 'F') $('addE').textContent = ''; }
});
document.addEventListener('change', e => { const i = e.target.id, v = e.target.value; if (i === 'rn') { R.n = v; stats(); } if ((i === 'rf' || i === 'rt') && v) { R[i === 'rf' ? 'from' : 'to'] = v; if (R.from > R.to) [R.from, R.to] = [R.to, R.from]; stats(); } });

/* ---------- Enregistrer, avec contrôle des doublons ---------- */
function addSave(sure) {
  const r = result(F), er = !F.n ? 'Choisis un livreur.' : !F.d || F.d > ago(0) ? 'Choisis une date correcte (pas dans le futur).' : !r ? 'Écris un montant correct.' : '';
  if (er) { $('addE').textContent = er; navigator.vibrate?.(80); return; }
  const twin = D.filter(e => e.n === F.n && e.d === F.d && (e.kind === 'r') === (F.kind === 'r') && e.id !== F.id);
  if (twin.length && !sure) return show(() => modal(`<h2>Déjà noté ce jour-là</h2><div class="warn">${IC.warn}<span>${esc(F.n)} a déjà une opération le ${fd(F.d)}. Vérifie avant d'en ajouter une autre.</span></div><div class="facts">${twin.map(e => `<p><span>${what(e)}</span><b>${fmt(e.v)}</b></p>`).join('')}<p><span>Nouvelle</span><b>${fmt(r.v)}</b></p></div><div class="btns"><button class="btn go">Ajouter quand même</button><button type="button" class="btn" data-a="back">Annuler</button></div>`, () => { closeAll(); addSave(true); }));
  return guarded(async () => {
    F.id = F.id || nid(F.kind === 'l' && F.mode === 'direct');
    const e = { id: F.id, ...(F.kind === 'r' ? { kind: 'r' } : {}), n: F.n, d: F.d, a: r.a, b: r.b, v: r.v };
    if (!await save(e)) return; const d = F.d; const o = F.other; F = blank(); F.d = d; F.other = o; render(); scrollTo(0, 0);
    answer(true, 'Enregistré', `<p>${esc(e.n)}, ${fd(e.d)}</p><p>${r.t}</p><b>${fmt(Math.abs(e.v))}</b>`, (e.v ? `<button class="btn m" data-a="doneRc" data-id="${esc(e.id)}">${IC.send}Envoyer le reçu</button>` : '') + `<button class="btn" data-a="doneX">Noter une autre</button><button class="btn" data-a="doneHome">Terminé</button>`);
  });
}

/* ---------- Reçu : image ou texte ---------- */
let rc = null;
const waNum = t => { let d = String(t || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); else if (d.startsWith('0')) d = '212' + d.slice(1); return d.length >= 9 ? d : ''; };
/* Chaque information une seule fois : le total n'apparaît que s'il est différent du montant */
const others = e => { const t = sum(pend().filter(x => x.n === e.n)); return !e.ded && t > 0 && t !== e.v ? t : 0; };
const rcTitle = ({ l, all }) => all ? 'Reçu des avances' : l[0].kind === 'r' ? 'Reçu de remboursement' : "Reçu d'avance";
const rcMain = ({ l, all }) => { const e = l[0], v = all ? sum(l) : e.v; return [all ? (v > 0 ? 'Total à retirer du salaire' : 'Rien à retirer du salaire') : e.kind === 'r' ? 'Remboursement reçu' : e.v < 0 ? 'Donné en trop' : e.ded ? 'Déjà retiré du salaire' : 'À retirer du salaire', Math.abs(v), v > 0 && (all || !e.ded)]; };
const rcRows = ({ l, all }) => { const e = l[0], t = all ? 0 : others(e); return all ? l.map(x => [fd(x.d), x.kind === 'r' ? 'Remboursement' : direct(x) ? '' : `COD ${num(x.a)}, donné ${num(x.b)}`, fmt(x.v)]) : [...(e.kind === 'r' || direct(e) ? [] : [['COD à donner', '', fmt(e.a)], ['Il a donné', '', fmt(e.b)]]), ...(t ? [['Total avec ses autres avances', '', fmt(t)]] : [])]; };
function rcText(o) { const { l, all } = o, [t, v, w] = rcMain(o); return [`*${rcTitle(o)}*`, l[0].n + (all ? '' : ', ' + fd(l[0].d)), '', ...(all ? [] : [`${w ? '⚠️ ' : ''}*${t} : ${fmt(v)}*`]), ...rcRows(o).map(([a, b, c]) => `${a} : ${c}${b ? ` (${b})` : ''}`), ...(all ? ['', `${w ? '⚠️ ' : ''}*${t} : ${fmt(v)}*`] : [])].join('\n'); }
function rcImage(o) {
  const { l, all } = o, W = 1080, M = 76, Q = W - M, e = l[0], rows = rcRows(o), [t, v, w] = rcMain(o), rh = all ? 108 : 96, H = 290 + 220 + rows.length * rh + (rows.length ? 40 : 20), c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'); x.textBaseline = 'middle';
  const T = (s, X, Y, z, g, col, al = 'left', max) => { x.font = `${g} ${z}px -apple-system,system-ui,"Segoe UI",Roboto,sans-serif`; x.fillStyle = col; x.textAlign = al; x.fillText(s, X, Y, max); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = COL[color][0]; x.fillRect(0, 0, W, 116); T(rcTitle(o), M, 60, 42, 650, '#fff'); T('Hub Temara', Q, 60, 30, 400, '#fff', 'right');
  T(e.n, M, 176, 54, 700, '#1d1f26', 'left', Q - M); T(all ? 'Au ' + fd(ago(0)) : fd(e.d), M, 236, 34, 400, '#5d6370');
  let y = 284; const C = w ? ['#fff4d1', '#f0a800', '#8f1520'] : ['#e4f5eb', '#12703f', '#12703f'], cx = M + 62, cy = y + 94;
  x.fillStyle = C[0]; x.fillRect(M - 24, y, W - 2 * M + 48, 188); x.strokeStyle = C[1]; x.lineWidth = 5; x.strokeRect(M - 24, y, W - 2 * M + 48, 188);
  x.lineJoin = x.lineCap = 'round'; x.fillStyle = C[1]; x.lineWidth = 12; x.beginPath();
  if (w) { x.moveTo(cx, cy - 42); x.lineTo(cx + 48, cy + 38); x.lineTo(cx - 48, cy + 38); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#1d1f26'; x.fillRect(cx - 5, cy - 18, 10, 32); x.fillRect(cx - 5, cy + 21, 10, 10); } else { x.moveTo(cx - 34, cy); x.lineTo(cx - 8, cy + 28); x.lineTo(cx + 38, cy - 30); x.stroke(); }
  T(t, M + 144, y + 52, 34, 600, '#1d1f26', 'left', 780); T(fmt(v), M + 144, y + 124, 76, 750, C[2]); y += 206;
  rows.forEach(([a, b, d], i) => { if (i) { x.fillStyle = '#e2e4e9'; x.fillRect(M, y, W - 2 * M, 2); } T(a, M, y + (b ? 38 : rh / 2), 35, 500, '#3b404b', 'left', 620); if (b) T(b, M, y + 78, 28, 400, '#5d6370', 'left', 620); T(d, Q, y + rh / 2, 39, 650, '#1d1f26', 'right'); y += rh; }); return c;
}
function receipt(l, all, how = 'img') {
  rc = { l, all, how, file: null }; const me = rc, n = l[0].n, nb = waNum(PH[n]);
  modal(`<h2>Envoyer le reçu</h2>${seg('rc', how, [['img', 'Image'], ['txt', 'Texte']])}${how === 'img' ? '<div class="shot"><img id="rcI" alt="Aperçu du reçu"></div><button type="button" class="btn wa full" data-a="rcSend" id="rcB" disabled>' + IC.send + "Envoyer l'image</button>" + `<p class="help">Choisis WhatsApp, puis le contact.</p>` : `<div class="pre">${esc(rcText(rc))}</div><button type="button" class="btn wa full" data-a="rcSend">${IC.send}Envoyer sur WhatsApp</button><p class="help">${nb ? 'La conversation avec ' + esc(n) + " s'ouvre directement." : 'Pas de numéro enregistré : tu choisiras le contact.'}</p>`}`);
  if (how === 'img') rcImage(rc).toBlob(b => { if (rc !== me || !$('rcI')) return; rc.file = new File([b], `recu-${n.normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-')}-${all ? ago(0) : l[0].d}.png`, { type: 'image/png' }); const u = URL.createObjectURL(b); $('rcI').onload = () => URL.revokeObjectURL(u); $('rcI').src = u; $('rcB').disabled = false; }, 'image/png');
}
function dl(name, blob) { const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); }
async function give(file) { if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (e) { if (e.name !== 'AbortError') dl(file.name, file); } } else { dl(file.name, file); toast('Fichier téléchargé'); } }

/* ---------- Fin de mois, livreurs ---------- */
let cut = '';
function closing() {
  const P = pend().filter(e => e.d <= cut), G = byName(P);
  modal(`<h2>Fin de mois</h2><label>Avances jusqu'au<input type="date" id="cutI" value="${cut}"></label>${G.length ? `<div class="facts">${G.map(g => `<p><span>${esc(g.n)}</span><b>${fmt(g.v)}</b></p>`).join('')}<p><b>Total</b><b>${fmt(sum(P))}</b></p></div><div class="warn">${IC.warn}<span>Continue seulement si ces montants sont vraiment retirés des salaires.</span></div>` : '<p>Aucune avance à déduire jusqu\'à cette date.</p>'}<div class="btns"><button class="btn go"${G.length ? '' : ' disabled'}>Oui, c'est déduit</button><button type="button" class="btn" data-a="back">Annuler</button></div>`, async () => {
    if (!P.length) return; if (await guarded(() => call('markDeducted', JSON.stringify(P.map(e => e.id))))) { P.forEach(e => { const x = find(e.id); if (x) x.ded = true; }); closeAll(); render(); scrollTo(0, 0); toast('Fin de mois enregistrée'); }
  });
  $('cutI').onchange = e => { if (e.target.value) { cut = e.target.value; closing(); } };
}
function driver(n) {
  modal(`<h2>${n ? esc(n) : 'Nouveau livreur'}</h2>${n ? '' : '<label>Nom complet<input id="dn" autocomplete="off"></label>'}<label>Numéro WhatsApp (facultatif)<input id="dp" type="tel" autocomplete="off" placeholder="06 12 34 56 78" value="${esc(PH[n] || '')}"></label><p class="err" id="dE" role="alert"></p><div class="btns"><button class="btn go">Enregistrer</button><button type="button" class="btn" data-a="back">Annuler</button>${n ? `<button type="button" class="btn red full" data-a="driverDel" data-n="${esc(n)}">Retirer de la liste</button>` : ''}</div>`, async () => {
    const name = n || $('dn').value.trim().replace(/\s+/g, ' '), t = $('dp').value.trim();
    if (!name) return $('dE').textContent = 'Écris le nom.'; if (!n && L.some(x => x.toLowerCase() === name.toLowerCase())) return $('dE').textContent = 'Ce livreur existe déjà.'; if (t && !waNum(t)) return $('dE').textContent = 'Le numéro est incomplet.';
    await guarded(async () => { if (!n) { if (!await call('saveDriver', name, true)) return; L.push(name); } if (t !== (PH[name] || '')) { if (!await call('savePhone', name, t)) { render(); return; } if (t) PH[name] = t; else delete PH[name]; } closeAll(); render(); toast('Enregistré'); });
  });
}
const ask = (t, p, yes, f) => show(() => modal(`<h2>${t}</h2><p>${p}</p><div class="btns"><button class="btn red">${yes}</button><button type="button" class="btn" data-a="back">Annuler</button></div>`, f));

/* ---------- PDF et Excel ---------- */
function buildPdf(M,all,who,stl){
const OR=[29,31,38],DK=[15,23,42],GR=[91,107,128],WH=[255,255,255],RD=[198,40,40],GN=[21,128,61],LN=[213,222,233],ZB=[245,248,252];
const esc=s=>String(s).replace(/[\\()]/g,"\\$&").replace(/[^\x20-\x7e\xa0-\xff]/g,"?");
const cl=c=>c.map(v=>(v/255).toFixed(3)).join(" ");
const pages=[];let c="",y=0;
const rect=(x,yy,w,h,col)=>{c+=cl(col)+" rg "+x+" "+yy+" "+w+" "+h+" re f\n"};
const line=(x1,yy,x2)=>{c+=cl(LN)+" RG 0.6 w "+x1+" "+yy+" m "+x2+" "+yy+" l S\n"};
const txt=(s,x,yy,sz,b,col,al)=>{s=String(s);let w=0;for(const ch of s)w+=(b?0.6:0.55)*sz*(ch>="0"&&ch<="9"?1.01:1);if(al==="r")x-=w;c+="BT /F"+(b?2:1)+" "+sz+" Tf "+cl(col)+" rg "+x.toFixed(1)+" "+yy+" Td ("+esc(s)+") Tj ET\n"};
const nb=s=>s.replace(/\u00a0/g," ");const P=v=>nb(num(v))+" DH";
const title=all?"Tous les livreurs":who,H1=all?"Livreur":"Date",H2=all?"Total":"Avance";
const rows=all?sortN([...new Set(M.map(e=>e.n))]).map(n=>[n,M.filter(e=>e.n===n).reduce((s,e)=>s+e.v,0)])
:M.filter(e=>e.v!==0).sort((a,b)=>a.d.localeCompare(b.d)).map(e=>[fd(e.d)+(e.kind==="r"?"   (remboursement)":""),e.v]);
const G=M.reduce((s,e)=>s+e.v,0);
function head(){rect(40,y-18,515,24,DK);txt(H1,48,y-11,10,1,WH);txt(H2,547,y-11,10,1,WH,"r");y-=24}
function newPage(first){if(c)pages.push(c);c="";
if(first){rect(0,752,595,90,OR);txt(title,40,806,22,1,WH);txt(nb(mlabel())+(stl?"   |   "+stl:""),40,780,11,0,WH);y=722}
else{rect(0,806,595,36,OR);txt(title+" - "+nb(mlabel()),40,820,11,1,WH);y=775}}
newPage(true);
if(!rows.length){txt("Aucune avance sur cette periode.",48,y-8,12,0,GR);y-=40}
else{head();rows.forEach((r,i)=>{if(y-26<60){newPage(false);head()}if(i%2==0)rect(40,y-18,515,24,ZB);txt(r[0],48,y-11,11,0,DK);txt(P(r[1]),547,y-11,11,1,r[1]>0?RD:r[1]<0?GN:DK,"r");line(40,y-18,555);y-=24})}
if(y-40<60)newPage(false);
y-=12;rect(40,y-22,515,28,OR);txt(all?"TOTAL GENERAL":"TOTAL DES AVANCES",48,y-13,12,1,WH);txt(P(G),547,y-13,12,1,WH,"r");
pages.push(c);
const now=new Date(),dd=iso(now).split("-").reverse().join("/");
const pg=pages.map((p,i)=>{c=p;line(40,45,555);txt("Edite le "+dd,40,30,9,0,GR);txt("Page "+(i+1)+" / "+pages.length,555,30,9,0,GR,"r");return c});
const obj=[];obj[1]="<< /Type /Catalog /Pages 2 0 R >>";const kids=[];let n=5;
obj[3]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";obj[4]="<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
pg.forEach(s=>{kids.push(n+" 0 R");obj[n]="<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+(n+1)+" 0 R >>";obj[n+1]="<< /Length "+s.length+" >>\nstream\n"+s+"endstream";n+=2});
obj[2]="<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+kids.length+" >>";
let out="%PDF-1.4\n",off=[];for(let i=1;i<n;i++){off[i]=out.length;out+=i+" 0 obj\n"+obj[i]+"\nendobj\n"}
const xr=out.length;out+="xref\n0 "+n+"\n0000000000 65535 f \n";for(let i=1;i<n;i++)out+=String(off[i]).padStart(10,"0")+" 00000 n \n";
out+="trailer\n<< /Size "+n+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF";
const u=new Uint8Array(out.length);for(let i=0;i<out.length;i++)u[i]=out.charCodeAt(i)&255;return new Blob([u],{type:"application/pdf"})}

let xl; const excelLib = () => xl ||= new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'xlsx.mini.min.js'; s.onload = ok; s.onerror = () => { xl = null; s.remove(); ko(); }; document.head.append(s); });
async function excel() {
  try { await excelLib(); } catch { return answer(false, 'Excel indisponible', '<p>Vérifie internet.</p>'); }
  const M = sel().sort((a, b) => a.n.localeCompare(b.n) || a.d.localeCompare(b.d)), ms = months(), U = XLSX.utils, wb = U.book_new(), put = (n, r) => U.book_append_sheet(wb, U.aoa_to_sheet(r), n);
  put('Totaux', [['Livreur', 'Total (DH)'], ...byName(M).map(g => [g.n, g.v]), ['TOTAL', sum(M)]]);
  put('Détail', [['Livreur', 'Date', 'COD à donner (DH)', 'COD donné (DH)', 'Avance (DH)', 'Type', 'Statut', 'Référence'], ...M.map(e => [e.n, fd(e.d), e.kind === 'r' || direct(e) ? '' : e.a, e.kind === 'r' || direct(e) ? '' : e.b, e.v, e.kind === 'r' ? 'Remboursement' : direct(e) ? 'Montant direct' : 'Avec COD', e.ded ? 'Déduit' : 'À déduire', ref(e)])]);
  put('6 mois', [['Livreur', ...ms.map(m => MN[+m.slice(5) - 1] + ' ' + m.slice(0, 4)), 'Total'], ...sortN([...new Set(D.filter(e => e.d.slice(0, 7) >= ms[0]).map(e => e.n))]).map(n => { const v = ms.map(m => sum(D.filter(e => e.n === n && e.d.startsWith(m)))); return [n, ...v, v.reduce((a, b) => a + b, 0)]; })]);
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'; dl(`avances-${R.from}_${R.to}.xlsx`, new Blob([XLSX.write(wb, { bookType: 'xlsx', type: 'array' })], { type }));
}

/* ---------- Actions ---------- */
const A = {
  tab: b => { if (tab !== b.dataset.v) mark(); tab = b.dataset.v; render(); scrollTo(0, 0); },
  fold: b => { const k = b.dataset.k; if (folds.has(k)) folds.delete(k); else { mark(); folds.add(k); } redraw(); },
  set: b => { const { k, v } = b.dataset; if (k === 'how') { if (v === 'r') F.kind = 'r'; else { F.kind = 'l'; F.mode = v; try { localStorage.setItem('hub_mode', v); } catch {} } return redraw(); } if (k === 'rc') { const { l, all } = rc; stack[stack.length - 1] = () => receipt(l, all, v); return receipt(l, all, v); }
    if (k === 'per') { R.per = v; if (v !== 'x') Object.assign(R, month(+v)); return redraw(); } if (k === 'st') { R.st = v; return redraw(); }
    if (k === 'day') { F.other = v === 'o'; if (v !== 'o') F.d = ago(v === 'y' ? 1 : 0); redraw(); } },
  more: () => { more = true; redraw(); }, color: b => { color = b.dataset.v; try { localStorage.setItem('hub_color', color); } catch {} paint(); redraw(); }, goBack: () => back(),
  doneX: () => { $('done').hidden = true; }, doneHome: () => { $('done').hidden = true; tab = 'home'; trail = []; render(); scrollTo(0, 0); }, doneRc: b => { A.doneHome(); A.receipt(b); },
  entry: b => show(() => entry(b.dataset.id)), back: () => modalBack(),
  edit: b => { const e = find(b.dataset.id), s = n => String(n).replace('.', ','); E = { id: e.id, n: e.n, d: e.d, kind: e.kind === 'r' ? 'r' : 'l', mode: direct(e) ? 'direct' : 'cod', a: s(e.a), b: s(e.b), x: s(e.kind === 'r' ? e.b : e.a) }; show(editForm); },
  ded: b => { const e = find(b.dataset.id); guarded(async () => { if (await save({ ...e, ded: !e.ded })) { closeAll(); refresh(); toast(e.ded ? 'Remis à déduire' : 'Marqué déduit'); } }); },
  del: b => { const e = find(b.dataset.id); ask('Supprimer cette opération ?', `${esc(e.n)}, ${fd(e.d)}, ${fmt(e.v)}. Elle ne comptera plus dans les totaux.`, 'Supprimer', async () => { if (await guarded(() => save({ ...e, hidden: true }))) { closeAll(); refresh(); toast('Supprimé', e.n + ', ' + fmt(e.v)); } }); },
  receipt: b => { const e = find(b.dataset.id); show(() => receipt([e], false)); }, statement: b => { const l = pend().filter(e => e.n === b.dataset.n).sort((x, y) => x.d < y.d ? -1 : 1); show(() => receipt(l, l.length > 1)); },
  rcSend: () => { if (rc.how === 'img') { if (rc.file) give(rc.file); } else { const u = 'https://wa.me/' + waNum(PH[rc.l[0].n]) + '?text=' + encodeURIComponent(rcText(rc)); if (!window.open(u, '_blank')) location.href = u; } },
  close: () => { cut = ago(0); show(closing); }, driver: b => show(() => driver(b.dataset.n)),
  driverDel: b => { const n = b.dataset.n; ask(`Retirer ${esc(n)} ?`, 'Il disparaît de la liste. Ses anciennes avances restent gardées.', 'Retirer', async () => { if (await guarded(() => call('saveDriver', n, false))) { L = L.filter(x => x !== n); closeAll(); render(); toast('Retiré'); } }); },
  pdf: () => { const all = R.n === '*'; dl(`avances-${R.from}_${R.to}.pdf`, buildPdf(sel(), all, R.n, R.st === 'n' ? 'À déduire' : R.st === 'y' ? 'Déduites' : '')); }, excel: () => excel(),
  sync: () => guarded(async () => { const o = synced; synced = ''; await load(); if (synced) toast('À jour'); else synced = o; }, 'Actualisation…'), lock: () => lock(''), login: () => login(),
  linkBox: () => { $('linkBox').hidden = !$('linkBox').hidden; }, linkCopy: async () => { try { await navigator.clipboard.writeText(EXEC); toast('Lien copié'); $('exE').textContent = EXEC ? 'Lien copié.' : 'Aucun lien enregistré.'; } catch { $('ex').select(); } },
  linkSave: () => { const v = $('ex').value.trim(); if (!EXRE.test(v)) return $('exE').textContent = 'Ce lien ne marche pas : il doit finir par /exec.'; try { localStorage.setItem('hub_exec', v); } catch { return $('exE').textContent = "Impossible de l'enregistrer sur cet appareil."; } EXEC = v; $('exE').textContent = ''; $('linkBox').hidden = true; net(); $('pin').focus(); }
};
document.addEventListener('click', e => { if (e.target.closest('#done') && !$('done').querySelector('.acts')) { $('done').hidden = true; return; } const b = e.target.closest('[data-a]'); if (!b || busy) return; A[b.dataset.a](b); guard(); });

/* ---------- Verrou : à la fermeture, les données quittent l'écran et la mémoire ---------- */
function lock(msg) { session++; open = false; PIN = ''; D = []; L = []; PH = {}; rc = E = null; closeAll(); $('done').hidden = true; trail = []; folds.clear(); $('main').innerHTML = $('top').innerHTML = $('nav').innerHTML = ''; $('lock').hidden = false; $('pin').value = ''; $('lockE').textContent = msg; }
let trying = false;
async function login() {
  const p = $('pin').value; if (trying || !/^\d{4}$/.test(p)) return; if (!EXEC) { $('linkBox').hidden = false; return $('lockE').textContent = "Colle d'abord le lien Google."; }
  trying = true; $('loginB').disabled = $('pin').disabled = true; $('loginB').textContent = 'Vérification…'; $('lockE').textContent = '';
  try { const r = await run('login', p); if (r === 'editor' || r === 'viewer') { PIN = p; editor = r === 'editor'; open = true; $('pin').blur(); $('lock').hidden = true; render(); net(); await guarded(load, 'Chargement…'); } else $('lockE').textContent = 'Code incorrect.'; }
  catch (e) { $('lockE').textContent = e.server ? clean(e.message) : 'Connexion impossible. Vérifie internet.'; }
  finally { trying = false; $('loginB').disabled = $('pin').disabled = false; $('loginB').textContent = 'Ouvrir'; $('pin').value = ''; }
}
$('pin').oninput = () => { const v = $('pin').value = $('pin').value.replace(/\D/g, ''); if (v.length === 4) login(); };
$('pin').onkeydown = e => { if (e.key === 'Enter') login(); };
let away = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) away = Date.now(); else if (open && away && Date.now() - away > 60000) lock(''); });
function net() { const o = navigator.onLine === false; $('off').hidden = !o; $('off').textContent = "Pas d'internet : enregistrement impossible"; }
addEventListener('online', () => { net(); if (open) load(); }); addEventListener('offline', net);
setInterval(() => { if (open && !busy && !document.hidden && $('modal').hidden) load(); }, 60000);

/* ---------- Retour en glissant depuis les bords ---------- */
let trail = [], backAt = 0;
const here = () => ({ tab, open: [...folds].sort(), y: scrollY }), same = (a, b) => a.tab === b.tab && a.open.join('|') === b.open.join('|');
function mark() { trail.push(here()); if (trail.length > 40) trail.shift(); }
function canBack() { if (!$('lock').hidden || busy) return false; if (!$('done').hidden || !$('modal').hidden) return true; const h = here(); while (trail.length && same(trail[trail.length - 1], h)) trail.pop(); return trail.length > 0 || tab !== 'home'; }
function back() { if (!canBack()) return; backAt = Date.now(); document.activeElement?.blur?.(); if (!$('done').hidden) return A.doneX(); if (!$('modal').hidden) return modalBack(); const s = trail.pop() || { tab: 'home', open: [], y: 0 }; tab = s.tab; folds = new Set(s.open); render(); scrollTo(0, s.y); }
function guard() { if (!history.state?.in && canBack()) history.pushState({ in: 1 }, ''); }
history.scrollRestoration = 'manual'; if (history.state?.in) history.replaceState(null, '');
addEventListener('popstate', () => { if (history.state?.in) return; if (Date.now() - backAt > 600) back(); guard(); });
let sw = null; const unswipe = () => { sw = null; $('bk').hidden = true; };
document.addEventListener('touchstart', e => { unswipe(); if (e.touches.length !== 1) return; const z = parseFloat(document.documentElement.style.getPropertyValue('--z')) || 1, { clientX: x, clientY: y } = e.touches[0], W = document.documentElement.clientWidth, dir = x < 26 * z ? 1 : x > W - 26 * z ? -1 : 0; if (dir && canBack()) sw = { dir, x, y, z, d: 0, go: false }; }, { passive: true });
document.addEventListener('touchmove', e => {
  if (!sw) return; if (e.touches.length !== 1) return unswipe(); const { clientX: x, clientY: y } = e.touches[0], d = (x - sw.x) * sw.dir / sw.z, v = Math.abs(y - sw.y) / sw.z, b = $('bk');
  if (!sw.go) { if (Math.max(Math.abs(d), v) < 6) return; if (d <= v) return unswipe(); sw.go = true; b.innerHTML = sw.dir > 0 ? IC.prev : IC.next; b.hidden = false; }
  if (e.cancelable) e.preventDefault(); sw.d = d; b.className = d > 55 ? 'on' : ''; b.style.cssText = `top:${sw.y / sw.z}rem;${sw.dir > 0 ? 'left' : 'right'}:${Math.min(22, d / 2.5 - 24)}rem`;
}, { passive: false });
document.addEventListener('touchend', () => { const go = sw?.go && sw.d > 55; unswipe(); if (go) { back(); guard(); } }); document.addEventListener('touchcancel', unswipe);

$('ex').value = EXEC; if (!EXEC) $('linkBox').hidden = false; net();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
