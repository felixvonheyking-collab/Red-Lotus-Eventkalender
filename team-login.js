// Red Lotus — Geräte-Freischaltung für die Tablet-Seiten
// (Preisrechner, Küchendisplay, Kundendisplay).
//
// Warum: Bestellungen (mit Gerichten und bei Vorbestellungen mit Namen)
// und die Alarme waren bisher ohne Login lesbar und änderbar, weil die
// Tablets ohne Anmeldung liefen. Ab jetzt wird jedes Tablet EINMAL mit
// einem Team-Konto freigeschaltet. Firebase merkt sich die Anmeldung auf
// dem Gerät (auch offline, auch nach Neustart), bis jemand „Abmelden“
// drückt. Die Datenbank-Regeln (firestore.rules) lassen Bestellungen und
// Alarme danach nur noch für Team-Konten zu.
//
// Die Liste muss zu isTeamMember() in firestore.rules und zu TEAM_EMAILS
// in den Cloud Functions passen. Maßgeblich ist die Regel auf dem Server;
// diese Liste steuert nur, was die Seite anzeigt.
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, signOut
} from 'https://www.gstatic.com/firebasejs/12.15.0/firebase-auth.js';

export const TEAM_EMAILS = [
  'info@redlotus-asianfood.com',
  'beepowpaw@gmail.com',
  'felix.vonheyking@gmail.com',
  'redlotus.asianfood@gmail.com'
];

const STYLE = `
.tl-overlay{position:fixed;inset:0;z-index:9999;background:rgba(18,17,16,0.96);display:flex;align-items:center;justify-content:center;padding:20px;font-family:'Work Sans',system-ui,sans-serif;color:#f6efe2;}
.tl-overlay[hidden]{display:none;}
.tl-card{width:100%;max-width:380px;background:#2a2726;border:1px solid rgba(201,163,94,0.3);border-radius:16px;padding:22px 20px;box-shadow:0 12px 32px rgba(0,0,0,0.45);}
.tl-title{font-family:'Marcellus',serif;font-size:21px;margin:0 0 6px;color:#e4cf9c;}
.tl-text{font-size:13.5px;line-height:1.5;opacity:0.85;margin:0 0 14px;}
.tl-card input{width:100%;box-sizing:border-box;background:#3a3634;border:1px solid rgba(201,163,94,0.25);color:#f6efe2;border-radius:10px;padding:12px;font-size:16px;margin-bottom:8px;font-family:inherit;}
.tl-card input:focus{outline:none;border-color:#c9a35e;}
.tl-btn{width:100%;border:none;border-radius:10px;padding:13px;font-size:15px;font-weight:600;cursor:pointer;font-family:inherit;margin-top:4px;}
.tl-btn.main{background:linear-gradient(135deg,#c9a35e,#a9813f);color:#241c0f;}
.tl-btn.ghost{background:transparent;border:1px solid rgba(201,163,94,0.35);color:#f6efe2;margin-top:8px;}
.tl-btn:disabled{opacity:0.5;}
.tl-err{background:rgba(176,41,66,0.2);border:1px solid #b02942;color:#f2c9d1;padding:10px 12px;border-radius:8px;font-size:13px;margin-top:10px;}
`;

function friendlyError(e){
  const code = e && e.code ? e.code : '';
  if(code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found' || code === 'auth/invalid-email') return 'E-Mail oder Passwort falsch.';
  if(code === 'auth/popup-blocked' || code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return 'Das Google-Fenster wurde blockiert oder geschlossen. Alternativ mit E-Mail und Passwort anmelden.';
  if(code === 'auth/network-request-failed') return 'Keine Internetverbindung.';
  if(code === 'auth/too-many-requests') return 'Zu viele Versuche. Bitte kurz warten.';
  return 'Anmeldung fehlgeschlagen.';
}

/**
 * Sperrt die Seite, bis ein Team-Konto angemeldet ist, und ruft dann
 * einmalig onReady(user, auth) auf (dort die Firestore-Verbindungen starten).
 * Gibt das Auth-Objekt zurück (z. B. für getIdToken bei Function-Aufrufen).
 */
export function teamGate(fbApp, { title = 'Gerät freischalten', text = '', onReady } = {}){
  const auth = getAuth(fbApp);
  const style = document.createElement('style');
  style.textContent = STYLE;
  document.head.appendChild(style);

  const overlay = document.createElement('div');
  overlay.className = 'tl-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="tl-card" role="dialog" aria-modal="true" aria-labelledby="tlTitle">
      <h2 class="tl-title" id="tlTitle"></h2>
      <p class="tl-text" id="tlText"></p>
      <div id="tlForm">
        <input type="email" id="tlMail" placeholder="E-Mail" autocomplete="username">
        <input type="password" id="tlPass" placeholder="Passwort" autocomplete="current-password">
        <button type="button" class="tl-btn main" id="tlLogin">Anmelden</button>
        <button type="button" class="tl-btn ghost" id="tlGoogle">Mit Google anmelden</button>
      </div>
      <div id="tlWrong" hidden>
        <button type="button" class="tl-btn ghost" id="tlLogout">Abmelden und anderes Konto nutzen</button>
      </div>
      <div id="tlErr"></div>
    </div>`;
  document.body.appendChild(overlay);
  const $ = id => overlay.querySelector('#' + id);
  $('tlTitle').textContent = title;
  const defaultText = text || 'Einmal mit einem Team-Konto anmelden. Das Gerät bleibt danach angemeldet, auch offline und nach einem Neustart.';
  const setErr = msg => { $('tlErr').innerHTML = msg ? `<div class="tl-err"></div>` : ''; if(msg) $('tlErr').firstChild.textContent = msg; };
  const busy = on => { $('tlLogin').disabled = on; $('tlGoogle').disabled = on; };

  $('tlLogin').onclick = async () => {
    const mail = $('tlMail').value.trim(), pass = $('tlPass').value;
    if(!mail || !pass){ setErr('Bitte E-Mail und Passwort eingeben.'); return; }
    busy(true); setErr('');
    try{ await signInWithEmailAndPassword(auth, mail, pass); }
    catch(e){ setErr(friendlyError(e)); }
    busy(false);
  };
  $('tlPass').addEventListener('keydown', ev => { if(ev.key === 'Enter') $('tlLogin').click(); });
  $('tlGoogle').onclick = async () => {
    busy(true); setErr('');
    try{ await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch(e){ setErr(friendlyError(e)); }
    busy(false);
  };
  $('tlLogout').onclick = () => signOut(auth);

  let started = false;
  onAuthStateChanged(auth, user => {
    const email = user && user.email ? user.email.toLowerCase() : '';
    if(user && TEAM_EMAILS.includes(email)){
      overlay.hidden = true;
      setErr('');
      if(!started){
        started = true;
        try{ onReady && onReady(user, auth); }catch(e){ console.error('Start nach Anmeldung fehlgeschlagen:', e); }
      }
      return;
    }
    overlay.hidden = false;
    $('tlForm').hidden = !!user;
    $('tlWrong').hidden = !user;
    $('tlText').textContent = user ? `Angemeldet als ${email}. Das ist kein Team-Konto.` : defaultText;
    // War das Gerät schon freigeschaltet und wurde abgemeldet, laufen die
    // Verbindungen nicht mehr sinnvoll weiter: neu laden für einen sauberen Start.
    if(started) location.reload();
  });
  return auth;
}

/** Login-Token für Aufrufe der Cloud Functions (Header „Authorization: Bearer …“). */
export async function authHeader(auth){
  const user = auth && auth.currentUser;
  if(!user) return {};
  return { Authorization: 'Bearer ' + await user.getIdToken() };
}
