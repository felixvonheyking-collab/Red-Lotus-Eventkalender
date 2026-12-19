// Red Lotus Zentrale — minimaler Service Worker (nur fuer zentrale.html registriert).
// Zweck: macht die Seite als eigene App installierbar. Es wird bewusst NICHT gecacht,
// damit immer die aktuelle Version geladen wird.
self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (event) => { event.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', () => { /* absichtlich leer: Netzwerk wie gewohnt */ });
