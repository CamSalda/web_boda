// Public guestbook on index.html: guests write a message and see everyone's, live.
import { addDoc, serverTimestamp, onSnapshot, query, orderBy, limit } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
import { mensajes } from './mensajes-db.js';

const $ = (id) => document.getElementById(id);
const form = $('msg-form');
const wall = $('msg-wall');
const COUNT = { es: (n) => n === 1 ? '1 mensaje' : n + ' mensajes', en: (n) => n === 1 ? '1 message' : n + ' messages', fr: (n) => n === 1 ? '1 message' : n + ' messages' };
const lang = () => document.documentElement.lang || 'es';

form.addEventListener('submit', async (e) => {
	e.preventDefault();
	const btn = form.querySelector('button');
	btn.disabled = true;
	$('msg-error').hidden = true;
	try {
		await addDoc(mensajes, {
			name: $('msg-name').value.trim(),
			text: $('msg-text').value.trim(),
			lang: lang(),
			ts: serverTimestamp(),
		});
		form.reset();
		$('msg-done').hidden = false;
		setTimeout(() => { $('msg-done').hidden = true; }, 6000);
	} catch (err) {
		console.error(err);
		$('msg-error').hidden = false;
	}
	btn.disabled = false;
});

// Newest first, live. Cards already on the wall keep their place; new ones animate in at the top.
// ponytail: 200 most recent is plenty for a wedding; add a "load more" if the book ever outgrows it.
const seen = new Set();
onSnapshot(query(mensajes, orderBy('ts', 'desc'), limit(200)), (snap) => {
	const frag = document.createDocumentFragment();
	let fresh = 0;
	snap.docs.forEach((d) => {
		const m = d.data();
		const card = document.createElement('article');
		card.className = 'msg-card';
		if (seen.has(d.id)) card.style.animation = 'none';
		else card.style.animationDelay = Math.min(fresh++, 8) * 90 + 'ms';
		const p = document.createElement('p');
		p.textContent = m.text; // textContent: guest input is never parsed as HTML
		const f = document.createElement('footer');
		const b = document.createElement('b');
		b.textContent = m.name;
		f.append(b);
		if (m.ts) f.append(' · ' + m.ts.toDate().toLocaleDateString(lang(), { day: 'numeric', month: 'long', timeZone: 'America/Costa_Rica' }));
		card.append(p, f);
		frag.append(card);
		seen.add(d.id);
	});
	wall.replaceChildren(frag);
	$('msg-count').textContent = snap.size ? COUNT[lang()](snap.size) : '';
}, (err) => console.error(err));
