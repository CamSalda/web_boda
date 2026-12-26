// Trivia de la boda. Self-paced quiz with speed points and a live top 3 in Firestore.
// ponytail: the answer key ships in this file, so a curious guest can read it. Accepted
// for a wedding; grade server-side (Cloud Function) if that ever matters.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {
	getFirestore, collection, addDoc, serverTimestamp, query, orderBy, limit,
	onSnapshot, getCountFromServer, where, getDocs,
} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

// ============================== PREGUNTAS ====================================
// Every question has the same four answers (the tiles never change colour or order).
// `ok` is one of: camilo, eli, both, none.
// Firestore rules cap a score at 50 000 points, so at most 50 questions.
const OPTIONS = {
	es: ['Camilo', 'Eli', 'Los dos', 'Ninguno'],
	en: ['Camilo', 'Eli', 'Both', 'Neither'],
};
const OK = ['camilo', 'eli', 'both', 'none'];
const QUESTIONS = [
	{ emoji: '⚽', es: '¿Quién es muy fan del Barça?', en: 'Who is a huge Barça fan?', ok: 'camilo' },
	{ emoji: '🗳️', es: '¿Quién estuvo en una presidencia estudiantil?', en: 'Who served on a student council presidency?', ok: 'both' },
	{ emoji: '🎬', es: '¿Quién casi conoce a Angelina Jolie y Brad Pitt?', en: 'Who once almost met Angelina Jolie and Brad Pitt?', ok: 'camilo' },
	{ emoji: '🍽️', es: '¿Quién se equivocó de restaurante en la primera cita y llegó al que no era?', en: 'Who went to the wrong restaurant on the first date?', ok: 'eli' },
	{ emoji: '🦟', es: '¿Quién tiene una habilidad especial para matar zancudos?', en: 'Who has a special talent for killing mosquitoes?', ok: 'both' },
	{ emoji: '🪂', es: '¿Quién ha saltado en paracaídas?', en: 'Who has gone skydiving?', ok: 'none' },
	{ emoji: '🤝', es: '¿Quién agarró al otro de la mano por primera vez?', en: 'Who was the first to hold the other one’s hand?', ok: 'camilo' },
	{ emoji: '🏎️', es: '¿Quién es muy fan de Rápidos y Furiosos?', en: 'Who is a huge Fast & Furious fan?', ok: 'eli' },
	{ emoji: '🤣', es: '¿Quién hace los mejores chistes?', en: 'Who tells the best jokes?', ok: 'none' },
	{ emoji: '👗', es: '¿Quién tiene ojo clínico para encontrar vestidos lindos en mercados de segunda?', en: 'Who has a sharp eye for pretty dresses at second-hand markets?', ok: 'camilo' },
	{ emoji: '🪥', es: '¿Quién tiene una obsesión por lavarse los dientes?', en: 'Who is obsessed with brushing their teeth?', ok: 'eli' },
	{ emoji: '🏦', es: '¿Quién tiene problemas recurrentes con la app del Banco Nacional?', en: 'Who keeps having trouble with the Banco Nacional app?', ok: 'camilo' },
	{ emoji: '🍳', es: '¿Quién come huevo frito con banano y arroz?', en: 'Who eats fried egg with banana and rice?', ok: 'eli' },
	{ emoji: '🍌', es: '¿Quién come banano con café?', en: 'Who eats banana with coffee?', ok: 'camilo' },
	{ emoji: '😴', es: '¿Quién se duerme a media película?', en: 'Who falls asleep halfway through the movie?', ok: 'eli' },
	{ emoji: '🐍', es: '¿Quién tuvo una serpiente de mascota?', en: 'Who had a pet snake?', ok: 'none' },
	{ emoji: '🦙', es: '¿Quién tuvo una llama de mascota en su niñez?', en: 'Who had a pet llama as a child?', ok: 'camilo' },
	{ emoji: '🍿', es: '¿Quién dura dos horas escogiendo la película?', en: 'Who takes two hours to pick the movie?', ok: 'camilo' },
	{ emoji: '👨‍🍳', es: '¿Quién le cocinó al otro por primera vez?', en: 'Who was the first to cook for the other one?', ok: 'camilo' },
	{ emoji: '🎶', es: '¿Quién llevó clases de marimba?', en: 'Who took marimba lessons?', ok: 'eli' },
	{ emoji: '🚒', es: '¿Quién soñaba con ser bombero/a?', en: 'Who dreamed of being a firefighter?', ok: 'eli' },
	{ emoji: '🎨', es: '¿Quién llevó clases de plasticina varios años?', en: 'Who took modelling-clay classes for several years?', ok: 'camilo' },
	{ emoji: '🌺', es: '¿Quién se iba a fugar de la casa a Hawái?', en: 'Who planned to run away from home to Hawaii?', ok: 'eli' },
	{ emoji: '🦶', es: '¿Quién tiene el pie plano?', en: 'Who has flat feet?', ok: 'eli' },
	{ emoji: '🧱', es: '¿A quién le gustan los Legos?', en: 'Who loves Lego?', ok: 'eli' },
	{ emoji: '🎢', es: '¿Quién es muy fan de las montañas rusas?', en: 'Who is a huge roller-coaster fan?', ok: 'eli' },
];
const SECONDS = 20; // per question
// =============================================================================

const T = {
	es: {
		title: 'Trivia de Camilo & Eli', subtitle: '¿Camilo, Eli, los dos o ninguno?', namePh: 'Tu nombre', play: '¡Jugar! 🚀',
		rules: `${QUESTIONS.length} preguntas. Respondé rápido: cuanto antes contestés bien, más puntos ganás.`, top3: '🏆 Top 3 en vivo', players: 'jugadores',
		pts: 'pts', done: '¡Listo,', correctOf: 'respuestas correctas de', rank: 'Puesto', of: 'de',
		played: 'Ya jugaste desde este celular. Este fue tu resultado.', share: 'Compartir 📣', joinAt: 'Jugá en', back: '← bodacamiyeli.com',
		soon: '⏳ ¡Todavía no! 🙈 La trivia se abre el 26 de diciembre a las 3:00 p.m. 🕒 (hora de Costa Rica) ¡Nos vemos ahí! 💍🎉',
		good: ['¡Correcto! 🎯', '¡Eso es! 🔥', '¡Genial! ⭐', '¡Exacto! 💃'], bad: ['Ups… 😅', 'Casi 🙈', 'No era esa 😬'], late: '¡Se acabó el tiempo! ⏰',
		shareText: (n, p) => `${n} hizo ${p} puntos en la trivia de Camilo & Eli 💍 ¿Me ganás? bodacamiyeli.com/trivia.html`, copied: '¡Copiado! 📋',
	},
	en: {
		title: 'Camilo & Eli Trivia', subtitle: 'Camilo, Eli, both or neither?', namePh: 'Your name', play: 'Play! 🚀',
		rules: `${QUESTIONS.length} questions. Answer fast: the sooner you get it right, the more points you earn.`, top3: '🏆 Live top 3', players: 'players',
		pts: 'pts', done: 'Done,', correctOf: 'correct answers out of', rank: 'Rank', of: 'of',
		played: 'You already played on this phone. This was your result.', share: 'Share 📣', joinAt: 'Play at', back: '← bodacamiyeli.com',
		soon: '⏳ Not yet! 🙈 The trivia opens on 26 December at 3:00 p.m. 🕒 (Costa Rica time) See you there! 💍🎉',
		good: ['Correct! 🎯', 'Nailed it! 🔥', 'Awesome! ⭐', 'Exactly! 💃'], bad: ['Oops… 😅', 'So close 🙈', 'Not that one 😬'], late: "Time's up! ⏰",
		shareText: (n, p) => `${n} scored ${p} points on the Camilo & Eli trivia 💍 Can you beat me? bodacamiyeli.com/trivia.html`, copied: 'Copied! 📋',
	},
};

const db = getFirestore(initializeApp({
	apiKey: 'AIzaSyBci_VeHYhdWpd82vh62SNl-BbklrRxm8I',
	authDomain: 'trivia-boda.firebaseapp.com',
	projectId: 'trivia-boda',
	storageBucket: 'trivia-boda.firebasestorage.app',
	messagingSenderId: '218225158428',
	appId: '1:218225158428:web:eb6d10933ef26fbf4f72d9',
}));
const scores = collection(db, 'scores');
// Games saved before the trivia opened were tests: leave them out of the podium, count and rank.
const SINCE = new Date('2026-12-26T00:00:00-06:00');
const isReal = (r) => !r.ts || r.ts.toDate() >= SINCE;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ---- language ---------------------------------------------------------------
let lang = 'es';
function setLang(l) {
	lang = l === 'en' ? 'en' : 'es'; // the main site also has FR; the trivia falls back to ES
	document.documentElement.lang = lang;
	try { localStorage.setItem('lang', lang); } catch (e) {}
	$$('[data-t]').forEach((el) => { el.textContent = T[lang][el.dataset.t]; });
	$$('[data-t-ph]').forEach((el) => { el.placeholder = T[lang][el.dataset.tPh]; });
	$$('.lang button').forEach((b) => b.classList.toggle('active', b.dataset.lang === lang));
	if (!$('#game').hidden) renderQuestionText();
}
let stored = null;
try { stored = localStorage.getItem('lang'); } catch (e) {}
setLang(stored || (navigator.language || 'es').slice(0, 2));
$$('.lang button').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

// ---- live podium ------------------------------------------------------------
function renderPodium(rows) {
	$$('[data-podium]').forEach((box) => {
		box.innerHTML = [0, 1, 2].map((i) => {
			const r = rows[i];
			return `<div class="spot p${i + 1}${r ? '' : ' empty'}">
				<div class="who">${r ? esc(r.name) : '—'}</div>
				<div class="pts">${r ? r.points + ' pts' : ''}</div>
				<div class="block">${i + 1}</div></div>`;
		}).join('');
	});
}
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function updateCount() {
	getCountFromServer(query(scores, where('ts', '>=', SINCE))).then((s) => $$('[data-players]').forEach((el) => { el.textContent = s.data().count; }));
}
// ponytail: orderBy on one field needs no composite index; fetch 10 and break ties
// (earlier submission wins) on the client.
onSnapshot(query(scores, orderBy('points', 'desc'), limit(20)), (snap) => {
	const rows = snap.docs.map((d) => d.data()).filter(isReal)
		.sort((a, b) => b.points - a.points || (a.ts?.toMillis() ?? Infinity) - (b.ts?.toMillis() ?? Infinity));
	renderPodium(rows.slice(0, 3));
	updateCount();
}, (err) => console.error('podium', err));

// ---- screens ----------------------------------------------------------------
function show(id) {
	$$('.screen').forEach((s) => { s.hidden = s.id !== id; });
	window.scrollTo(0, 0);
}

// ---- game -------------------------------------------------------------------
let name = '', i = 0, score = 0, correct = 0, t0 = 0, timerId = 0, deck = QUESTIONS;
const tiles = $$('.tile');
const bar = $('[data-bar]');

$('#join').addEventListener('submit', (e) => {
	e.preventDefault();
	name = $('#name').value.trim().slice(0, 30);
	if (!name) return;
	// fresh random order each game (Fisher-Yates), so guests can't learn the sequence from each other
	deck = QUESTIONS.slice();
	for (let a = deck.length - 1; a > 0; a--) { const b = Math.floor(Math.random() * (a + 1)); [deck[a], deck[b]] = [deck[b], deck[a]]; }
	i = 0; score = 0; correct = 0;
	$('[data-score]').textContent = '0';
	show('game');
	showQuestion();
});

function renderQuestionText() {
	$('[data-question]').textContent = deck[i][lang];
	tiles.forEach((b, k) => { $('.txt', b).textContent = OPTIONS[lang][k]; });
}

function showQuestion() {
	const q = deck[i];
	$('[data-progress]').textContent = `${i + 1}/${QUESTIONS.length}`;
	const em = $('[data-emoji]');
	em.textContent = q.emoji;
	em.classList.remove('in'); void em.offsetWidth; em.classList.add('in'); // restart the pop
	renderQuestionText();
	const box = $('.tiles');
	box.classList.remove('locked');
	tiles.forEach((b) => {
		b.disabled = false; b.classList.remove('right', 'wrong');
		b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
	});
	const v = $('[data-verdict]'); v.textContent = ''; v.className = 'verdict';
	// timer bar: snap to full, then slide to empty over SECONDS
	bar.style.transition = 'none'; bar.style.width = '100%'; void bar.offsetWidth;
	bar.style.transition = `width ${SECONDS}s linear`; bar.style.width = '0%';
	t0 = performance.now();
	timerId = setTimeout(() => answer(-1), SECONDS * 1000);
}

tiles.forEach((b, k) => b.addEventListener('click', () => answer(k)));

function answer(k) {
	clearTimeout(timerId);
	bar.style.width = getComputedStyle(bar).width; bar.style.transition = 'none'; // freeze
	const ok = OK.indexOf(deck[i].ok);
	const elapsed = Math.min((performance.now() - t0) / 1000, SECONDS);
	const right = k === ok;
	$('.tiles').classList.add('locked');
	tiles.forEach((b) => { b.disabled = true; });
	tiles[ok].classList.add('right');
	if (k >= 0 && !right) tiles[k].classList.add('wrong');
	const v = $('[data-verdict]');
	if (right) {
		// Kahoot-style speed points: 1000 for an instant answer, 500 at the buzzer
		const pts = Math.round(1000 * (1 - elapsed / SECONDS / 2));
		score += pts; correct++;
		$('[data-score]').textContent = score;
		v.textContent = pick(T[lang].good); v.className = 'verdict good';
		floatPoints(pts);
		confetti();
		if (navigator.vibrate) navigator.vibrate(40);
	} else {
		v.textContent = k < 0 ? T[lang].late : pick(T[lang].bad); v.className = 'verdict bad';
		if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
	}
	setTimeout(() => { i++; i < QUESTIONS.length ? showQuestion() : finish(); }, 2200);
}

function floatPoints(pts) {
	const el = document.createElement('div');
	el.className = 'float'; el.textContent = `+${pts}`;
	document.body.appendChild(el);
	setTimeout(() => el.remove(), 1500);
}

async function finish() {
	const result = { name, points: score, correct };
	try { localStorage.setItem('trivia', JSON.stringify(result)); } catch (e) {}
	showEnd(result, false);
	try {
		await addDoc(scores, { ...result, ts: serverTimestamp() });
	} catch (err) {
		console.error('save', err);
		alert('No se pudo guardar el puntaje / Could not save the score. ' + err.message);
	}
	fillRank(score);
}

function showEnd(r, again) {
	show('end');
	$('[data-endname]').textContent = r.name;
	$('[data-correct]').textContent = r.correct;
	$('[data-total]').textContent = QUESTIONS.length;
	$('.played').hidden = !again;
	countUp($('[data-final]'), r.points);
	if (again) fillRank(r.points);
	confetti(); setTimeout(confetti, 600);
	$('#share').onclick = () => {
		const text = T[lang].shareText(r.name, r.points);
		if (navigator.share) navigator.share({ text }).catch(() => {});
		else navigator.clipboard?.writeText(text).then(() => { $('#share').textContent = T[lang].copied; });
	};
}

async function fillRank(points) {
	try {
		// ponytail: points and ts in one query would need a composite index, so subtract the test games here.
		const [above, tests] = await Promise.all([
			getCountFromServer(query(scores, where('points', '>', points))),
			getDocs(query(scores, where('ts', '<', SINCE))),
		]);
		const testsAbove = tests.docs.filter((d) => d.data().points > points).length;
		$('[data-rank]').textContent = above.data().count - testsAbove + 1;
	} catch (err) { console.error('rank', err); }
}

function countUp(el, to) {
	const start = performance.now(), dur = 1200;
	(function step(now) {
		const p = Math.min(1, (now - start) / dur);
		el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
		if (p < 1) requestAnimationFrame(step);
	})(start);
}

// ---- confetti burst (canvas, no library) ------------------------------------
const canvas = $('#confetti'), ctx = canvas.getContext('2d');
let pieces = [], raf = 0;
function confetti() {
	canvas.width = innerWidth; canvas.height = innerHeight;
	const colors = ['#e21b3c', '#1368ce', '#FFC800', '#26890c', '#fff', '#ff8a00'];
	for (let n = 0; n < 90; n++) {
		const a = Math.random() * Math.PI * 2, s = 6 + Math.random() * 9;
		pieces.push({ x: canvas.width / 2, y: canvas.height * .45, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4,
			w: 6 + Math.random() * 6, h: 4 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
			c: pick(colors), life: 1 });
	}
	if (!raf) raf = requestAnimationFrame(draw);
}
function draw() {
	ctx.clearRect(0, 0, canvas.width, canvas.height);
	pieces = pieces.filter((p) => p.life > 0);
	for (const p of pieces) {
		p.x += p.vx; p.y += p.vy; p.vy += .25; p.vx *= .99; p.r += p.vr; p.life -= .012;
		ctx.save(); ctx.globalAlpha = Math.max(0, p.life); ctx.translate(p.x, p.y); ctx.rotate(p.r);
		ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
	}
	raf = pieces.length ? requestAnimationFrame(draw) : 0;
	if (!raf) ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// ---- start (last, so every const above exists) --------------------------------
// Closed until 20 min before the wedding; `?preview` opens it early for testing, `?pantalla` always works.
const TRIVIA_OPENS = new Date('2026-12-26T00:00:00-06:00');
const open = new Date() >= TRIVIA_OPENS || location.search.includes('preview');
if (location.search.includes('pantalla')) {
	show('pantalla');
	$('.back').hidden = true;
} else if (!open) {
	show('soon');
	const wait = TRIVIA_OPENS - new Date();
	if (wait < 2147483647) setTimeout(() => location.reload(), wait); // a tab left open reloads itself at opening time
} else {
	let played = null;
	try { played = JSON.parse(localStorage.getItem('trivia')); } catch (e) {}
	if (played) showEnd(played, true);
}
