// Public guestbook on index.html: guests write a message and watch everyone's go by, one at a time,
// slowly cross-fading. Newest first; a message that just arrived is shown next.
import { doc, runTransaction, serverTimestamp, onSnapshot, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { mensajes } from './mensajes-db.js';

const $ = (id) => document.getElementById(id);
const form = $('msg-form');
const stage = $('msg-stage');
const lang = () => document.documentElement.lang || 'es';
const OF = { es: 'de', en: 'of', fr: 'sur' };
const FADE = 1400; // ms, matches the CSS transition
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

form.addEventListener('submit', async (e) => {
	e.preventDefault();
	const btn = form.querySelector('button');
	btn.disabled = true;
	$('msg-error').hidden = true;
	try {
		if (!navigator.onLine) throw new Error('offline');
		// A transaction, not addDoc: offline, addDoc queues the write and never settles, so the button stayed
		// disabled with no error. A transaction fails instead, and leaves nothing queued to duplicate on a retry.
		const data = {
			name: $('msg-name').value.trim(),
			text: $('msg-text').value.trim(),
			lang: lang(),
			ts: serverTimestamp(),
		};
		const ref = doc(mensajes);
		await runTransaction(mensajes.firestore, async (tx) => { tx.set(ref, data); });
		form.reset();
		$('msg-done').hidden = false;
		setTimeout(() => { $('msg-done').hidden = true; }, 6000);
	} catch (err) {
		console.error(err);
		$('msg-error').hidden = false;
	}
	btn.disabled = false;
});

// ---- slideshow ---------------------------------------------------------------
let items = []; // newest first
let current = null; // id of the message on stage
let timer = 0;
let paused = false;

function card(m) {
	const el = document.createElement('article');
	el.className = 'msg-card';
	const p = document.createElement('p');
	p.textContent = m.text; // textContent: guest input is never parsed as HTML
	const f = document.createElement('footer');
	const b = document.createElement('b');
	b.textContent = m.name;
	f.append(b);
	if (m.ts) f.append(' · ' + m.ts.toDate().toLocaleDateString(lang(), { day: 'numeric', month: 'long', timeZone: 'America/Costa_Rica' }));
	el.append(p, f);
	return el;
}

function show(i) {
	clearTimeout(timer);
	if (!items.length) { stage.replaceChildren(); $('msg-count').textContent = ''; current = null; return; }
	i = (i + items.length) % items.length;
	const m = items[i];
	current = m.id;
	$('msg-count').textContent = (i + 1) + ' ' + OF[lang()] + ' ' + items.length;
	for (const old of stage.children) {
		old.classList.remove('in');
		old.classList.add('out');
		setTimeout(() => old.remove(), reduced ? 0 : FADE);
	}
	const el = card(m);
	stage.append(el);
	requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
	// Reading time: ~6 s plus a bit per character, capped. ponytail: tune the numbers, not the shape.
	const stay = Math.min(6000 + m.text.length * 45, 16000);
	timer = setTimeout(next, stay);
}

const index = () => items.findIndex((m) => m.id === current);
function next() { if (paused) { timer = setTimeout(next, 1000); return; } show(index() + 1); }
function prev() { show(index() - 1); }

$('msg-next').onclick = () => show(index() + 1);
$('msg-prev').onclick = prev;
stage.addEventListener('mouseenter', () => { paused = true; });
stage.addEventListener('mouseleave', () => { paused = false; });

// ponytail: 200 most recent is plenty for a wedding.
const settled = new Set(); // ids seen with a server timestamp (m.ts is null while a local write is pending)
onSnapshot(query(mensajes, orderBy('ts', 'desc'), limit(200)), (snap) => {
	const first = !items.length;
	items = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
	$('msg-show').hidden = !items.length;
	const fresh = first ? -1 : items.findIndex((m) => m.ts && !settled.has(m.id));
	items.forEach((m) => { if (m.ts) settled.add(m.id); });
	if (first) show(0);
	else if (fresh >= 0) show(fresh); // someone just wrote: show it now
	else if (index() < 0) show(0); // the one on stage was deleted
	else $('msg-count').textContent = (index() + 1) + ' ' + OF[lang()] + ' ' + items.length;
}, (err) => console.error(err));
