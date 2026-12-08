/* ============================================================
   AVIO MINI RADAR — The Sky Over Alessandria
   Tracker aereo live minimalista retro-aviation.
   Sorgenti dati: OpenSky Network (primaria, CORS-friendly),
   Flightradar24 feed (arricchimento, via estensione o proxy),
   Planespotters.net (foto reali degli aeromobili).
   Compatibile con GitHub Pages e Safari iOS (iPhone 7 / iOS 15).
   ============================================================ */
(function () {
  "use strict";

  /* ---------------- Costanti ---------------- */
  var REFRESH_MS = 15000;          // aggiornamento radar ogni 15 s
  var MAX_FLIGHTS = 8;             // pallini/voli mostrati al massimo
  var STALL_ALT_M = 3000;          // soglia altitudine allarme stallo
  var STALL_KT = 135;              // soglia velocità allarme stallo
  var STORAGE_KEY = "avio-mini-radar-settings";
  var MS_TO_KT = 1.94384;          // m/s -> nodi
  var MS_TO_KMH = 3.6;             // m/s -> km/h

  var DEFAULTS = {
    city: "Alessandria",
    lat: 44.9125,
    lon: 8.6152,
    radiusKm: 45,
    soundOn: true,
    psApiKey: ""
  };

  var PRESETS = {
    alessandria: { city: "Alessandria", lat: 44.9125, lon: 8.6152, radiusKm: 45 },
    mxp:         { city: "Milano MXP",  lat: 45.6306, lon: 8.7281, radiusKm: 30 },
    trn:         { city: "Torino TRN",  lat: 45.2008, lon: 7.6495, radiusKm: 30 },
    goa:         { city: "Genova GOA",  lat: 44.4133, lon: 8.8375, radiusKm: 30 },
    fco:         { city: "Roma FCO",    lat: 41.8003, lon: 12.2389, radiusKm: 30 }
  };

  /* ---------------- Dizionari ---------------- */

  // Compagnie aeree: prefisso ICAO -> nome
  var AIRLINES = {
    BAW: "BRITISH AIRWAYS", RYR: "RYANAIR", ITY: "ITA AIRWAYS",
    EZY: "EASYJET", EJU: "EASYJET EUROPE", DLH: "LUFTHANSA",
    AFR: "AIR FRANCE", KLM: "KLM", SWR: "SWISS", WZZ: "WIZZ AIR",
    VLG: "VUELING", THY: "TURKISH AIRLINES", UAE: "EMIRATES",
    DAL: "DELTA AIR LINES", AAL: "AMERICAN AIRLINES", UAL: "UNITED AIRLINES",
    EIN: "AER LINGUS", SAS: "SCANDINAVIAN AIRLINES", FIN: "FINNAIR",
    LOT: "LOT POLISH AIRLINES", TAP: "TAP AIR PORTUGAL", IBE: "IBERIA",
    VIR: "VIRGIN ATLANTIC", QTR: "QATAR AIRWAYS", ETD: "ETIHAD AIRWAYS",
    SIA: "SINGAPORE AIRLINES", ANA: "ALL NIPPON AIRWAYS", JAL: "JAPAN AIRLINES",
    CPA: "CATHAY PACIFIC", THA: "THAI AIRWAYS", AUA: "AUSTRIAN AIRLINES",
    BEL: "BRUSSELS AIRLINES", CFG: "CONDOR", EWG: "EUROWINGS",
    TOM: "TUI AIRWAYS", JAF: "TUI FLY BELGIUM", NAX: "NORWEGIAN",
    CLX: "CARGOLUX", GTI: "ATLAS AIR", SWA: "SOUTHWEST AIRLINES",
    JBU: "JETBLUE", ASA: "ALASKA AIRLINES", AZA: "ALITALIA (STORICA)",
    BTI: "AIRBALTIC", TRA: "TRANSAVIA", HOP: "HOP!", LGL: "LUXAIR",
    RAM: "ROYAL AIR MAROC", MSR: "EGYPTAIR", ETH: "ETHIOPIAN AIRLINES",
    KAC: "KUWAIT AIRWAYS", SVA: "SAUDIA", GFA: "GULF AIR",
    AAR: "ASIANA AIRLINES", KAL: "KOREAN AIR", CCA: "AIR CHINA",
    CES: "CHINA EASTERN", CSN: "CHINA SOUTHERN", EVA: "EVA AIR",
    AMX: "AEROMEXICO", ARG: "AEROLINEAS ARGENTINAS", LAN: "LATAM",
    VOE: "VOLOTEA", ABR: "AIR BALTIC", BEE: "FLYBE", LOG: "LOGANAIR"
  };

  // Modelli aerei: codice ICAO -> nome esteso
  var MODELS = {
    A319: "AIRBUS A319", A320: "AIRBUS A320", A20N: "AIRBUS A320NEO",
    A321: "AIRBUS A321", A21N: "AIRBUS A321NEO", A332: "AIRBUS A330-200",
    A333: "AIRBUS A330-300", A343: "AIRBUS A340-300", A346: "AIRBUS A340-600",
    A359: "AIRBUS A350-900", A35K: "AIRBUS A350-1000", A388: "AIRBUS A380-800",
    BCS1: "AIRBUS A220-100", BCS3: "AIRBUS A220-300",
    B738: "BOEING 737-800", B38M: "BOEING 737 MAX 8", B39M: "BOEING 737 MAX 9",
    B733: "BOEING 737-300", B734: "BOEING 737-400", B752: "BOEING 757-200",
    B763: "BOEING 767-300", B772: "BOEING 777-200", B77W: "BOEING 777-300ER",
    B788: "BOEING 787-8", B789: "BOEING 787-9", B78X: "BOEING 787-10",
    B744: "BOEING 747-400", B748: "BOEING 747-8",
    E170: "EMBRAER 170", E175: "EMBRAER 175", E190: "EMBRAER 190",
    E195: "EMBRAER 195", E290: "EMBRAER E190-E2", E295: "EMBRAER E195-E2",
    AT76: "ATR 72-600", AT75: "ATR 72-500", AT43: "ATR 42-600",
    DH8D: "DE HAVILLAND DASH 8 Q400", CRJ9: "BOMBARDIER CRJ-900",
    CRJX: "BOMBARDIER CRJ-1000", MD11: "MCDONNELL DOUGLAS MD-11",
    MD82: "MCDONNELL DOUGLAS MD-82", F100: "FOKKER 100",
    A124: "ANTONOV AN-124", C130: "LOCKHEED C-130 HERCULES",
    B703: "BOEING 707", CONC: "CONCORDE"
  };

  // Aeroporti: codice IATA -> "Città Nome"
  var AIRPORTS = {
    FCO: "ROMA FIUMICINO", CIA: "ROMA CIAMPINO", MXP: "MILANO MALPENSA",
    LIN: "MILANO LINATE", BGY: "BERGAMO ORIO AL SERIO", TRN: "TORINO",
    GOA: "GENOVA", VCE: "VENEZIA", BLQ: "BOLOGNA", NAP: "NAPOLI",
    CTA: "CATANIA", PMO: "PALERMO", CAG: "CAGLIARI", OLB: "OLBIA",
    SUF: "LAMEZIA TERME", BRI: "BARI", PSA: "PISA", FLR: "FIRENZE",
    VRN: "VERONA", TSF: "TREVISO", AOI: "ANCONA", PEG: "PERUGIA",
    PSR: "PESCARA", RMI: "RIMINI", TRS: "TRIESTE", BDS: "BRINDISI",
    REG: "REGGIO CALABRIA", TPS: "TRAPANI", CIY: "COMISO",
    LHR: "LONDON HEATHROW", LGW: "LONDON GATWICK", STN: "LONDON STANSTED",
    LTN: "LONDON LUTON", LCY: "LONDON CITY", MAN: "MANCHESTER",
    EDI: "EDINBURGH", DUB: "DUBLIN",
    CDG: "PARIS CHARLES DE GAULLE", ORY: "PARIS ORLY", NCE: "NIZZA",
    MRS: "MARSIGLIA", LYS: "LIONE", TLS: "TOLOSA", BOD: "BORDEAUX",
    AMS: "AMSTERDAM SCHIPHOL", EIN: "EINDHOVEN", RTM: "ROTTERDAM",
    FRA: "FRANKFURT", MUC: "MUNICH", BER: "BERLIN", HAM: "HAMBURG",
    DUS: "DUSSELDORF", CGN: "COLOGNE", STR: "STUTTGART", NUE: "NUREMBERG",
    MAD: "MADRID", BCN: "BARCELONA", PMI: "PALMA DI MAIORCA",
    AGP: "MALAGA", ALC: "ALICANTE", VLC: "VALENCIA", SVQ: "SIVIGLIA",
    BIO: "BILBAO", IBZ: "IBIZA", TFS: "TENERIFE SUD", LPA: "GRAN CANARIA",
    LIS: "LISBON", OPO: "PORTO", FAO: "FARO",
    VIE: "VIENNA", ZRH: "ZURICH", GVA: "GENEVA", BSL: "BASEL",
    BRU: "BRUSSELS", CRL: "CHARLEROI", LUX: "LUXEMBOURG",
    CPH: "COPENHAGEN", ARN: "STOCKHOLM ARLANDA", OSL: "OSLO",
    HEL: "HELSINKI", KEF: "REYKJAVIK", WAW: "WARSAW", KRK: "CRACOW",
    PRG: "PRAGUE", BUD: "BUDAPEST", ATH: "ATHENS", SKG: "THESSALONIKI",
    IST: "ISTANBUL", AYT: "ANTALYA", ADB: "IZMIR",
    DXB: "DUBAI", AUH: "ABU DHABI", DOH: "DOHA", JED: "JEDDAH",
    RUH: "RIYADH", TLV: "TEL AVIV", CAI: "CAIRO",
    JFK: "NEW YORK JFK", EWR: "NEWARK", LAX: "LOS ANGELES",
    SFO: "SAN FRANCISCO", ORD: "CHICAGO O'HARE", MIA: "MIAMI",
    ATL: "ATLANTA", BOS: "BOSTON", IAD: "WASHINGTON DULLES",
    YYZ: "TORONTO", YVR: "VANCOUVER", YUL: "MONTREAL",
    MEX: "MEXICO CITY", GRU: "SAO PAULO", EZE: "BUENOS AIRES",
    NRT: "TOKYO NARITA", HND: "TOKYO HANEDA", ICN: "SEOUL INCHEON",
    PEK: "BEIJING CAPITAL", PVG: "SHANGHAI PUDONG", HKG: "HONG KONG",
    SIN: "SINGAPORE CHANGI", BKK: "BANGKOK", KUL: "KUALA LUMPUR",
    DEL: "NEW DELHI", BOM: "MUMBAI", SYD: "SYDNEY", MEL: "MELBOURNE"
  };

  /* ---------------- Stato ---------------- */
  var settings = loadSettings();
  var flights = [];            // voli ordinati dal più vicino al più lontano
  var selectedIndex = 0;
  var photoCache = {};         // reg/modello -> {src, photographer}
  var audioCtx = null;
  var stallActive = false;
  var stallTimer = null;
  var lastPhotoKey = "";
  var isExtension = (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id);

  /* ---------------- Utility DOM ---------------- */
  function $(id) { return document.getElementById(id); }

  function text(id, value) {
    var node = $(id);
    if (node) node.textContent = value;
  }

  /* ---------------- Impostazioni (localStorage) ---------------- */
  function loadSettings() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(DEFAULTS));
      var saved = JSON.parse(raw);
      var out = {};
      for (var k in DEFAULTS) out[k] = (saved[k] !== undefined) ? saved[k] : DEFAULTS[k];
      return out;
    } catch (e) {
      return JSON.parse(JSON.stringify(DEFAULTS));
    }
  }

  function saveSettings() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch (e) {}
  }

  /* ---------------- Matematica ---------------- */
  function toRad(deg) { return deg * Math.PI / 180; }

  // Distanza in km tra due coordinate (formula dell'emisenoverso)
  function haversineKm(lat1, lon1, lat2, lon2) {
    var R = 6371;
    var dLat = toRad(lat2 - lat1);
    var dLon = toRad(lon2 - lon1);
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // Bounding box (gradi) attorno alla stazione per il raggio scelto
  function boundingBox() {
    var lat = settings.lat, lon = settings.lon, r = settings.radiusKm;
    var dLat = r / 111.0;
    var dLon = r / (111.0 * Math.cos(toRad(lat)));
    return {
      lamin: lat - dLat, lamax: lat + dLat,
      lomin: lon - dLon, lomax: lon + dLon
    };
  }

  function fmtInt(n) {
    return Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  }

  function airportName(iata) {
    if (!iata) return null;
    return AIRPORTS[iata.toUpperCase()] || iata.toUpperCase();
  }

  function airlineNameFromCallsign(callsign) {
    if (!callsign || callsign.length < 3) return "COMPAGNIA SCONOSCIUTA";
    var prefix = callsign.substring(0, 3).toUpperCase();
    return AIRLINES[prefix] || ("VOLO " + prefix);
  }

  function modelName(icao) {
    if (!icao) return "MODELLO SCONOSCIUTO";
    return MODELS[icao.toUpperCase()] || icao.toUpperCase();
  }

  /* ---------------- Fetch con supporto estensione ---------------- */
  // Su web: fetch diretto. Come estensione Chrome: passa dal service worker
  // (bg.js), che può usare i cookie/sessione FR24 e non ha limiti CORS.
  function extFetch(url, options) {
    return new Promise(function (resolve, reject) {
      chrome.runtime.sendMessage(
        { type: "fetch", url: url, options: options || {} },
        function (resp) {
          if (chrome.runtime.lastError) { reject(new Error(chrome.runtime.lastError.message)); return; }
          if (!resp || !resp.ok) {
            reject(new Error("HTTP " + (resp ? resp.status : "?") + " su " + url));
            return;
          }
          resolve(resp.text);
        }
      );
    });
  }

  function webFetch(url, options) {
    return fetch(url, options).then(function (resp) {
      if (!resp.ok) throw new Error("HTTP " + resp.status + " su " + url);
      return resp.text();
    });
  }

  function smartFetch(url, options) {
    if (isExtension) return extFetch(url, options);
    return webFetch(url, options);
  }

  /* ---------------- Sorgente primaria: OpenSky ---------------- */
  function fetchOpenSky() {
    var bb = boundingBox();
    var url = "https://opensky-network.org/api/states/all" +
      "?lamin=" + bb.lamin.toFixed(4) +
      "&lamax=" + bb.lamax.toFixed(4) +
      "&lomin=" + bb.lomin.toFixed(4) +
      "&lomax=" + bb.lomax.toFixed(4);
    return smartFetch(url).then(function (txt) {
      var data = JSON.parse(txt);
      var out = [];
      if (!data.states) return out;
      for (var i = 0; i < data.states.length; i++) {
        var s = data.states[i];
        var lat = s[6], lon = s[5];
        if (lat === null || lon === null || lat === undefined || lon === undefined) continue;
        if (s[8]) continue; // a terra: non ci interessa
        var callsign = (s[1] || "").trim();
        if (!callsign) continue;
        var alt = (s[7] !== null && s[7] !== undefined) ? s[7] : s[13]; // baro, poi geo
        var vel = s[9]; // m/s
        out.push({
          hex: s[0] || "",
          callsign: callsign.toUpperCase(),
          reg: "",
          type: "",
          lat: lat, lon: lon,
          altM: (alt !== null && alt !== undefined) ? alt : null,
          speedMs: (vel !== null && vel !== undefined) ? vel : null,
          vrate: (s[11] !== null && s[11] !== undefined) ? s[11] : 0,
          origin: "", dest: "",
          distKm: haversineKm(settings.lat, settings.lon, lat, lon),
          source: "opensky"
        });
      }
      return out;
    });
  }

  /* ---------------- Sorgente secondaria: Flightradar24 ---------------- */
  var FR24_PROXIES = [
    function (u) { return "https://api.allorigins.win/raw?url=" + encodeURIComponent(u); },
    function (u) { return "https://corsproxy.io/?url=" + encodeURIComponent(u); }
  ];

  function fetchFR24Direct() {
    var bb = boundingBox();
    // bounds FR24: latMax,latMin,lonMin,lonMax
    var url = "https://data-cloud.flightradar24.com/zones/fcgi/feed.js" +
      "?faa=1&bounds=" + bb.lamax.toFixed(4) + "," + bb.lamin.toFixed(4) +
      "," + bb.lomin.toFixed(4) + "," + bb.lomax.toFixed(4) +
      "&satellite=1&mlat=1&flarm=1&adsb=1&gnd=1&air=1&vehicles=1" +
      "&estimated=1&maxage=14400&gliders=1&stats=1";
    return smartFetch(url).then(function (txt) { return JSON.parse(txt); });
  }

  function fetchFR24() {
    // In estensione: fetch diretto con cookie/sessione. Sul web: diretto,
    // poi fallback sui proxy CORS.
    return fetchFR24Direct().catch(function () {
      if (isExtension) throw new Error("FR24 non raggiungibile");
      var bb = boundingBox();
      var url = "https://data-cloud.flightradar24.com/zones/fcgi/feed.js" +
        "?faa=1&bounds=" + bb.lamax.toFixed(4) + "," + bb.lamin.toFixed(4) +
        "," + bb.lomin.toFixed(4) + "," + bb.lomax.toFixed(4) +
        "&satellite=1&mlat=1&flarm=1&adsb=1&gnd=1&air=1&vehicles=1" +
        "&estimated=1&maxage=14400&gliders=1&stats=1";
      var chain = Promise.reject(new Error("start"));
      FR24_PROXIES.forEach(function (mk) {
        chain = chain.catch(function () {
          return webFetch(mk(url)).then(function (txt) { return JSON.parse(txt); });
        });
      });
      return chain;
    }).then(function (data) {
      var out = [];
      for (var key in data) {
        if (!data.hasOwnProperty(key)) continue;
        if (key === "full_count" || key === "version" || key === "stats") continue;
        var a = data[key];
        if (!a || !a.length || a.length < 17) continue;
        var lat = a[1], lon = a[2];
        if (lat === null || lat === undefined || lon === null || lon === undefined) continue;
        if (a[14] === 1) continue; // a terra
        var cs = (a[16] || a[13] || "").toString().trim().toUpperCase();
        if (!cs) continue;
        var altFt = a[4], spdKt = a[5];
        out.push({
          hex: a[0] || "",
          callsign: cs,
          reg: (a[9] || "").toString().trim().toUpperCase(),
          type: (a[8] || "").toString().trim().toUpperCase(),
          lat: lat, lon: lon,
          altM: (altFt !== null && altFt !== undefined) ? altFt * 0.3048 : null,
          speedMs: (spdKt !== null && spdKt !== undefined) ? spdKt / MS_TO_KT : null,
          vrate: (a[15] !== null && a[15] !== undefined) ? a[15] * 0.00508 : 0, // fpm -> m/s
          origin: (a[11] || "").toString().toUpperCase(),
          dest: (a[12] || "").toString().toUpperCase(),
          distKm: haversineKm(settings.lat, settings.lon, lat, lon),
          source: "fr24"
        });
      }
      return out;
    });
  }

  /* ---------------- Unione delle sorgenti ---------------- */
  function mergeFlights(primary, secondary) {
    var byKey = {};
    var list = [];
    function keyOf(f) { return f.callsign || ("HEX-" + f.hex); }
    primary.forEach(function (f) {
      var k = keyOf(f);
      byKey[k] = f;
      list.push(f);
    });
    secondary.forEach(function (f) {
      var k = keyOf(f);
      if (byKey[k]) {
        var base = byKey[k];
        if (!base.reg && f.reg) base.reg = f.reg;
        if (!base.type && f.type) base.type = f.type;
        if (!base.origin && f.origin) base.origin = f.origin;
        if (!base.dest && f.dest) base.dest = f.dest;
        if (f.altM !== null && f.altM !== undefined) base.altM = f.altM;
        if (f.speedMs !== null && f.speedMs !== undefined) base.speedMs = f.speedMs;
        if (f.vrate) base.vrate = f.vrate;
      } else {
        byKey[k] = f;
        list.push(f);
      }
    });
    // Solo voli entro il raggio scelto, ordinati dal più vicino al più lontano
    list = list.filter(function (f) { return f.distKm <= settings.radiusKm * 1.15; });
    list.sort(function (a, b) { return a.distKm - b.distKm; });
    return list.slice(0, MAX_FLIGHTS);
  }

  /* ---------------- Foto: Planespotters.net ---------------- */
  function psHeaders() {
    var h = { "Accept": "application/json" };
    if (settings.psApiKey) h["Authorization"] = "Bearer " + settings.psApiKey;
    return h;
  }

  function fetchPhotoFor(flight) {
    var reg = flight.reg;
    var type = flight.type;
    var cacheKey = reg || ("MODEL-" + type);
    if (photoCache[cacheKey]) return Promise.resolve(photoCache[cacheKey]);
    lastPhotoKey = cacheKey;

    function tryEndpoint(url) {
      return smartFetch(url, { headers: psHeaders() }).then(function (txt) {
        var data = JSON.parse(txt);
        var photos = data.photos || [];
        if (!photos.length) throw new Error("Nessuna foto");
        var p = photos[0];
        var src = "";
        if (p.thumbnail_large && p.thumbnail_large.src) src = p.thumbnail_large.src;
        else if (p.thumbnail && p.thumbnail.src) src = p.thumbnail.src;
        else if (p.src) src = p.src;
        if (!src) throw new Error("URL foto mancante");
        var info = {
          src: src,
          photographer: p.photographer ? ("© " + p.photographer) : "Foto: Planespotters.net",
          link: p.link || "https://www.planespotters.net"
        };
        photoCache[cacheKey] = info;
        return info;
      });
    }

    // 1) per matricola esatta, 2) fallback per codice modello ICAO
    if (reg) {
      return tryEndpoint("https://api.planespotters.net/pub/photos/reg/" + encodeURIComponent(reg))
        .catch(function () {
          if (type) return tryEndpoint("https://api.planespotters.net/pub/photos/model/" + encodeURIComponent(type));
          throw new Error("Foto non trovata");
        });
    }
    if (type) {
      return tryEndpoint("https://api.planespotters.net/pub/photos/model/" + encodeURIComponent(type));
    }
    return Promise.reject(new Error("Nessun identificativo per la foto"));
  }

  /* ---------------- Rendering ---------------- */
  function flightStatus(f) {
    if (!f) return "—";
    if (f.vrate > 0.5) return "climbing";
    if (f.vrate < -0.5) return "descending";
    return "cruising";
  }

  function updatePhoto(flight) {
    var img = $("photoImg");
    var placeholder = $("photoPlaceholder");
    var typeName = modelName(flight ? flight.type : "");
    text("placeholderType", typeName);
    text("placeholderNote", flight && flight.reg
      ? "Foto in caricamento…"
      : "Foto non disponibile per questo volo");
    text("regBadge", "REG: " + (flight && flight.reg ? flight.reg : "—"));
    text("creditBadge", "—");

    if (!flight) {
      img.hidden = true;
      placeholder.style.display = "flex";
      return;
    }
    var key = flight.reg || ("MODEL-" + flight.type);
    fetchPhotoFor(flight).then(function (info) {
      if (key !== lastPhotoKey && key !== (flights[selectedIndex] || {}).reg &&
          key !== ("MODEL-" + (flights[selectedIndex] || {}).type)) return;
      img.onload = function () {
        placeholder.style.display = "none";
        img.hidden = false;
      };
      img.onerror = function () {
        img.hidden = true;
        placeholder.style.display = "flex";
        text("placeholderNote", "Foto non caricabile — " + typeName);
      };
      img.src = info.src;
      text("creditBadge", info.photographer);
      text("placeholderNote", "Foto: Planespotters.net");
    }).catch(function () {
      img.hidden = true;
      placeholder.style.display = "flex";
      text("placeholderNote", "Foto non disponibile — " + typeName +
        " (Planespotters.net: controlla la connessione o inserisci una chiave API nelle impostazioni)");
      text("creditBadge", "Foto: Planespotters.net");
    });
  }

  function renderDots() {
    var pill = $("dotsPill");
    pill.innerHTML = "";
    if (!flights.length) {
      var span = document.createElement("span");
      span.className = "dots-empty";
      span.textContent = "nessun volo rilevato";
      pill.appendChild(span);
      return;
    }
    flights.forEach(function (f, i) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.className = "dot" + (i === selectedIndex ? " active" : "");
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", "Volo " + (i + 1) + ": " + f.callsign);
      dot.title = f.callsign;
      dot.addEventListener("click", function () {
        selectedIndex = i;
        render();
      });
      pill.appendChild(dot);
    });
  }

  function render() {
    var f = flights[selectedIndex] || null;

    // Titolo con città corrente
    text("titleBtn", "THE SKY OVER " + settings.city.toUpperCase());

    if (!f) {
      text("airlineName", "NESSUN VOLO");
      text("callsign", "—");
      text("modelPill", "—");
      text("routeLine", "— → —");
      text("altitude", "— m");
      text("speed", "— km/h");
      text("distance", "— km away");
      text("flightStatus", "—");
      text("followCallsign", "—");
      $("followBtn").classList.add("disabled");
      text("skyStatus", "Nessun volo nel raggio di " + settings.radiusKm +
        " km da " + settings.city + " — nuovo controllo tra 15 s.");
      updatePhoto(null);
      renderDots();
      return;
    }

    text("airlineName", airlineNameFromCallsign(f.callsign));
    text("callsign", f.callsign);
    text("modelPill", modelName(f.type));

    var dep = airportName(f.origin);
    var arr = airportName(f.dest);
    if (dep && arr) text("routeLine", dep + " → " + arr);
    else if (dep) text("routeLine", dep + " → —");
    else text("routeLine", "— → —");

    text("altitude", (f.altM !== null && f.altM !== undefined)
      ? fmtInt(f.altM) + " m" : "— m");
    text("speed", (f.speedMs !== null && f.speedMs !== undefined)
      ? fmtInt(f.speedMs * MS_TO_KMH) + " km/h" : "— km/h");
    text("distance", Math.round(f.distKm) + " km away");
    text("flightStatus", flightStatus(f));

    var follow = $("followBtn");
    text("followCallsign", f.callsign);
    follow.href = "https://www.flightradar24.com/" + encodeURIComponent(f.callsign);
    follow.classList.remove("disabled");

    var total = flights.length;
    text("skyStatus", "Volo " + (selectedIndex + 1) + " di " + total +
      " • " + settings.city + " • raggio " + settings.radiusKm + " km" +
      " • aggiornato " + new Date().toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) +
      " • tocca la foto per il volo successivo");

    updatePhoto(f);
    renderDots();
  }

  /* ---------------- Allarme stallo ---------------- */
  function getAudioCtx() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function beep() {
    if (!settings.soundOn) return;
    var ctx = getAudioCtx();
    if (!ctx) return;
    try {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = "square";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    } catch (e) {}
  }

  function checkStall(list) {
    var stalling = null;
    for (var i = 0; i < list.length; i++) {
      var f = list[i];
      if (f.altM === null || f.altM === undefined ||
          f.speedMs === null || f.speedMs === undefined) continue;
      var kt = f.speedMs * MS_TO_KT;
      if (f.altM > STALL_ALT_M && kt < STALL_KT) { stalling = f; break; }
    }
    var bar = $("stallBar");
    if (stalling) {
      var ktNow = Math.round(stalling.speedMs * MS_TO_KT);
      text("stallText", stalling.callsign + " — " + fmtInt(stalling.altM) +
        " m a " + ktNow + " kt (sotto i " + STALL_KT + " kt)");
      bar.classList.add("active");
      if (!stallActive) {
        stallActive = true;
        beep();
        stallTimer = setInterval(beep, 2000);
      }
    } else {
      bar.classList.remove("active");
      stallActive = false;
      if (stallTimer) { clearInterval(stallTimer); stallTimer = null; }
    }
  }

  function simulateStall() {
    var bar = $("stallBar");
    text("stallText", "TEST — volo simulato a 3.500 m a 120 kt (sotto i 135 kt)");
    bar.classList.add("active");
    beep();
    setTimeout(function () {
      if (!stallActive) bar.classList.remove("active");
    }, 6000);
    closeModal();
  }

  /* ---------------- Aggiornamento radar ---------------- */
  var refreshing = false;

  function refresh() {
    if (refreshing) return;
    refreshing = true;
    text("skyStatus", "Aggiornamento radar in corso…");
    fetchOpenSky()
      .catch(function (err) {
        console.warn("OpenSky non disponibile:", err);
        return [];
      })
      .then(function (primary) {
        return fetchFR24()
          .catch(function (err) {
            console.warn("FR24 non disponibile:", err);
            return [];
          })
          .then(function (secondary) {
            return mergeFlights(primary, secondary);
          });
      })
      .then(function (list) {
        var prevCallsign = flights[selectedIndex] ? flights[selectedIndex].callsign : null;
        flights = list;
        if (!flights.length) {
          selectedIndex = 0;
        } else {
          var idx = -1;
          for (var i = 0; i < flights.length; i++) {
            if (flights[i].callsign === prevCallsign) { idx = i; break; }
          }
          selectedIndex = (idx >= 0) ? idx : 0;
        }
        checkStall(flights);
        render();
      })
      .catch(function (err) {
        console.warn("Errore aggiornamento:", err);
        text("skyStatus", "Radar non raggiungibile — nuovo tentativo tra 15 s.");
      })
      .then(function () { refreshing = false; });
  }

  /* ---------------- Orologio live ---------------- */
  function tickClock() {
    var now = new Date();
    var hh = ("0" + now.getHours()).slice(-2);
    var mm = ("0" + now.getMinutes()).slice(-2);
    text("clock", hh + ":" + mm);
  }

  /* ---------------- Modale impostazioni ---------------- */
  function openModal() {
    $("cityInput").value = settings.city;
    $("latInput").value = settings.lat;
    $("lonInput").value = settings.lon;
    $("radiusInput").value = settings.radiusKm;
    $("soundToggle").checked = settings.soundOn;
    $("psKeyInput").value = settings.psApiKey || "";
    $("settingsModal").classList.add("open");
    $("settingsModal").setAttribute("aria-hidden", "false");
  }

  function closeModal() {
    $("settingsModal").classList.remove("open");
    $("settingsModal").setAttribute("aria-hidden", "true");
  }

  function applyPreset(name) {
    var p = PRESETS[name];
    if (!p) return;
    $("cityInput").value = p.city;
    $("latInput").value = p.lat;
    $("lonInput").value = p.lon;
    $("radiusInput").value = p.radiusKm;
  }

  function saveSettingsFromModal() {
    var city = $("cityInput").value.trim() || DEFAULTS.city;
    var lat = parseFloat($("latInput").value);
    var lon = parseFloat($("lonInput").value);
    var radius = parseInt($("radiusInput").value, 10);
    if (isNaN(lat) || lat < -90 || lat > 90) lat = DEFAULTS.lat;
    if (isNaN(lon) || lon < -180 || lon > 180) lon = DEFAULTS.lon;
    if (isNaN(radius) || radius < 5) radius = 45;
    if (radius > 400) radius = 400;
    settings.city = city;
    settings.lat = lat;
    settings.lon = lon;
    settings.radiusKm = radius;
    settings.soundOn = $("soundToggle").checked;
    settings.psApiKey = $("psKeyInput").value.trim();
    saveSettings();
    updateSoundBtn();
    closeModal();
    selectedIndex = 0;
    refresh();
  }

  /* ---------------- Sezione account FR24 ---------------- */
  function checkFr24Session() {
    var statusEl = $("sessionStatus");
    statusEl.textContent = "Sessione FR24: verifica in corso…";
    var url = "https://www.flightradar24.com/";
    smartFetch(url)
      .then(function () {
        statusEl.textContent = isExtension
          ? "Sessione FR24: raggiungibile (estensione Chrome, cookie attivi)."
          : "Sessione FR24: sito raggiungibile. Per sapere se sei loggato, apri flightradar24.com e controlla il tuo account.";
      })
      .catch(function () {
        statusEl.textContent = "Sessione FR24: non verificabile da questa pagina (blocco CORS). Apri flightradar24.com per controllare il login.";
      });
  }

  /* ---------------- Suono on/off ---------------- */
  function updateSoundBtn() {
    var btn = $("soundBtn");
    btn.classList.toggle("off", !settings.soundOn);
    btn.textContent = settings.soundOn ? "🔊" : "🔇";
    btn.title = settings.soundOn ? "Suono allarme attivo — tocca per disattivarlo"
                                 : "Suono allarme disattivato — tocca per attivarlo";
  }

  /* ---------------- Avvio ---------------- */
  function init() {
    // Titolo e orologio aprono le impostazioni
    $("titleBtn").addEventListener("click", openModal);
    $("clockBtn").addEventListener("click", openModal);
    $("fr24Btn").addEventListener("click", function () {
      window.open("https://www.flightradar24.com/account", "_blank", "noopener");
    });
    $("modalClose").addEventListener("click", closeModal);
    $("settingsModal").addEventListener("click", function (e) {
      if (e.target === $("settingsModal")) closeModal();
    });
    $("saveSettingsBtn").addEventListener("click", saveSettingsFromModal);
    $("testStallBtn").addEventListener("click", simulateStall);
    $("openFr24Btn").addEventListener("click", function () {
      window.open("https://www.flightradar24.com", "_blank", "noopener");
    });
    $("checkFr24Btn").addEventListener("click", checkFr24Session);

    // Preset rapidi
    var presetBtns = document.querySelectorAll(".preset-btn");
    for (var i = 0; i < presetBtns.length; i++) {
      presetBtns[i].addEventListener("click", function () {
        applyPreset(this.getAttribute("data-preset"));
      });
    }

    // Suono allarme on/off
    $("soundBtn").addEventListener("click", function () {
      settings.soundOn = !settings.soundOn;
      saveSettings();
      updateSoundBtn();
      if (settings.soundOn) beep();
    });

    // Tocca la foto: volo successivo
    $("photoFrame").addEventListener("click", function () {
      if (!flights.length) return;
      selectedIndex = (selectedIndex + 1) % flights.length;
      render();
    });

    // Tastiera: frecce per scorrere i voli
    document.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        if (!flights.length) return;
        selectedIndex = e.key === "ArrowRight"
          ? (selectedIndex + 1) % flights.length
          : (selectedIndex - 1 + flights.length) % flights.length;
        render();
      }
      if (e.key === "Escape") closeModal();
    });

    updateSoundBtn();
    tickClock();
    setInterval(tickClock, 1000);
    render();
    refresh();
    setInterval(refresh, REFRESH_MS);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
