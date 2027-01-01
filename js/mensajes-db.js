// Guestbook storage: its own "mensajes" collection in the trivia's Firestore, with its own rules block,
// so messages and trivia scores never mix. (A second database would need billing on the project.)
// Rules live in the Firebase console, not in this public repo.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getFirestore, collection } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';

export const app = initializeApp({
	apiKey: 'AIzaSyBci_VeHYhdWpd82vh62SNl-BbklrRxm8I',
	authDomain: 'trivia-boda.firebaseapp.com',
	projectId: 'trivia-boda',
	storageBucket: 'trivia-boda.firebasestorage.app',
	messagingSenderId: '218225158428',
	appId: '1:218225158428:web:eb6d10933ef26fbf4f72d9',
});
export const mensajes = collection(getFirestore(app), 'mensajes');
