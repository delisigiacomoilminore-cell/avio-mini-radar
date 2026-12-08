/* ============================================================
   AVIO MINI RADAR — bg.js
   Service worker (Manifest V3) dell'estensione Chrome.
   Fa da ponte per le richieste di rete: app.js, quando gira come
   estensione, invia qui le fetch tramite chrome.runtime.sendMessage.
   Il service worker può usare i cookie/sessione di Flightradar24
   e non è soggetto ai limiti CORS della pagina web.
   ============================================================ */

chrome.runtime.onMessage.addListener(function (message, sender, sendResponse) {
  if (!message || message.type !== "fetch") return false;

  var options = message.options || {};
  var init = {
    method: options.method || "GET",
    headers: options.headers || {},
    // Per flightradar24.com includiamo i cookie di sessione dell'utente.
    credentials: "include"
  };
  if (options.body) init.body = options.body;

  fetch(message.url, init)
    .then(function (resp) {
      return resp.text().then(function (text) {
        sendResponse({ ok: resp.ok, status: resp.status, text: text });
      });
    })
    .catch(function (err) {
      sendResponse({ ok: false, status: 0, text: "", error: String(err) });
    });

  // true = risposta asincrona
  return true;
});
