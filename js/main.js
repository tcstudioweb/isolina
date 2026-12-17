// Isolina · comportamiento común: menú, estado abierto/cerrado en hora de Lima,
// agenda, "Mi mesa" (platos para compartir guardados en el navegador) y apariciones.
(function () {
  "use strict";
  var D = window.ISOLINA || {};
  var EN = document.documentElement.lang === "en";
  var T = function (es, en) { return EN ? en : es; };
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  // ---------- hora de Lima ----------
  function ahoraLima() {
    var p = new Intl.DateTimeFormat("en-US", { timeZone: "America/Lima", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false, weekday: "short" })
      .formatToParts(new Date()).reduce(function (o, x) { o[x.type] = x.value; return o; }, {});
    var dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return { fecha: p.year + "-" + p.month + "-" + p.day, dia: dias[p.weekday], min: (+p.hour % 24) * 60 + +p.minute };
  }
  var aMin = function (h) { var a = h.split(":"); return +a[0] * 60 + +a[1]; };
  function hora12(m) {
    var h = Math.floor(m / 60), mm = m % 60, suf = h < 12 ? (EN ? "am" : "a. m.") : (EN ? "pm" : "p. m.");
    return (h % 12 || 12) + (mm ? ":" + String(mm).padStart(2, "0") : "") + " " + suf;
  }
  window.ISO_UTIL = { ahoraLima: ahoraLima, aMin: aMin, hora12: hora12, T: T, EN: EN };

  function estadoCasa(casa) {
    var a = ahoraLima(), h = casa.horario;
    if (!h) return null;
    var hoy = h[a.dia] || [];
    for (var i = 0; i < hoy.length; i++) {
      var ini = aMin(hoy[i][0]), fin = aMin(hoy[i][1]);
      if (a.min >= ini && a.min < fin) {
        var des = hoy[i][2] === "desayuno";
        return { abierto: true, txt: (des ? T("Desayuno hasta las ", "Breakfast until ") : T("Abierto hasta las ", "Open until ")) + hora12(fin) };
      }
      if (a.min < ini) return { abierto: false, txt: T("Cerrado · abre hoy a las ", "Closed · opens today at ") + hora12(ini) };
    }
    for (var d = 1; d <= 7; d++) {
      var dia = (a.dia + d) % 7, t = h[dia];
      if (t && t.length) {
        var nom = d === 1 ? T("mañana", "tomorrow") : [T("el domingo", "on Sunday"), T("el lunes", "on Monday"), T("el martes", "on Tuesday"), T("el miércoles", "on Wednesday"), T("el jueves", "on Thursday"), T("el viernes", "on Friday"), T("el sábado", "on Saturday")][dia];
        return { abierto: false, txt: T("Cerrado · abre ", "Closed · opens ") + nom + T(" a las ", " at ") + hora12(aMin(t[0][0])) };
      }
    }
    return null;
  }

  function pintarEstados() {
    (D.casas || []).forEach(function (c) {
      var e = estadoCasa(c);
      if (!e) return;
      $$('[data-estado="' + c.id + '"]').forEach(function (el) {
        var conNombre = el.closest(".portada__estado");
        el.textContent = (conNombre ? c.corto + ": " : "") + e.txt;
        el.setAttribute("data-abierto", e.abierto ? "si" : "no");
      });
    });
    var a = ahoraLima();
    $$(".horario tr").forEach(function (tr) {
      var hoy = +tr.getAttribute("data-dia") === a.dia;
      tr.classList.toggle("hoy", hoy);
      if (hoy) tr.querySelector("th").setAttribute("data-hoy", T("hoy", "today"));
    });
  }
  pintarEstados();
  setInterval(pintarEstados, 60000);

  // ---------- agenda: ocultar fechas pasadas y marcar la próxima ----------
  (function () {
    var hoy = ahoraLima().fecha;
    $$(".agenda").forEach(function (lista) {
      var prox = null;
      $$(".evento", lista).forEach(function (li) {
        var f = li.getAttribute("data-fecha");
        if (f < hoy) li.classList.add("paso");
        else if (!prox) prox = li;
      });
      if (prox) {
        prox.classList.add("proximo");
        var h = prox.querySelector(".evento__h");
        h.setAttribute("data-prox", prox.getAttribute("data-fecha") === hoy ? T("Hoy", "Tonight") : T("Próxima", "Next up"));
      } else {
        lista.hidden = true;
        var nota = lista.parentElement.querySelector("[data-agenda-vacia]");
        if (nota) nota.hidden = false;
      }
    });
  })();

  // ---------- cabecera y menú ----------
  var cab = $("[data-cab]");
  var btnMenu = $("[data-menu]"), nav = $("#menu");
  if (btnMenu) btnMenu.addEventListener("click", function () {
    var abre = btnMenu.getAttribute("aria-expanded") !== "true";
    btnMenu.setAttribute("aria-expanded", abre);
    nav.classList.toggle("abierto", abre);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav && nav.classList.contains("abierto")) { btnMenu.click(); btnMenu.focus(); }
  });
  var barra = $("[data-barra]");
  var pie = $(".pie");
  function alBajar() {
    if (cab) cab.classList.toggle("es-baja", window.scrollY > 8);
    if (barra && pie) {
      var cerca = pie.getBoundingClientRect().top < window.innerHeight || !!document.querySelector(".form:focus-within");
      barra.classList.toggle("oculta", cerca || document.body.classList.contains("pagina-reserva"));
    }
  }
  window.addEventListener("scroll", alBajar, { passive: true });
  alBajar();
  $$("[data-anio]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // ---------- Mi mesa ----------
  var CLAVE = "isolina-mesa";
  var mesa = {};
  try { mesa = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { mesa = {}; }
  function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(mesa)); } catch (e) {} pintarMesa(); document.dispatchEvent(new CustomEvent("mesa:cambio")); }
  window.ISO_MESA = { leer: function () { return mesa; }, texto: textoMesa };

  function textoMesa() {
    return Object.keys(mesa).map(function (id) {
      var p = mesa[id];
      var por = p.porcion ? " (" + (p.porcion === "personal" ? T("personal", "single") : T("para compartir", "to share")) + ")" : "";
      return "• " + p.cant + " × " + p.n + por;
    }).join("\n");
  }

  var dlg = $("[data-mesa]");
  var lista = $("[data-mesa-lista]");
  function pintarMesa() {
    var ids = Object.keys(mesa);
    var total = ids.reduce(function (s, id) { return s + mesa[id].cant; }, 0);
    $$("[data-mesa-n]").forEach(function (el) { el.textContent = total; });
    $$("[data-abrir-mesa].cab__mesa").forEach(function (b) { b.hidden = total === 0; });
    $$("[data-plato]").forEach(function (li) {
      var b = li.querySelector(".plato__mas");
      if (b) b.classList.toggle("en-mesa", !!mesa[li.getAttribute("data-plato")]);
    });
    if (!lista) return;
    lista.innerHTML = "";
    ids.forEach(function (id) {
      var p = mesa[id];
      var li = document.createElement("li");
      var porc = "";
      if (p.porciones && p.porciones.length > 1) {
        porc = '<select data-porc aria-label="' + T("Porción", "Portion") + '"><option value="compartir"' + (p.porcion === "compartir" ? " selected" : "") + ">" + T("Para compartir", "To share") + '</option><option value="personal"' + (p.porcion === "personal" ? " selected" : "") + ">" + T("Personal", "Single") + "</option></select>";
      }
      li.innerHTML = '<div><b></b><br>' + porc + '</div><div class="cant"><button type="button" data-menos aria-label="' + T("Quitar uno", "Remove one") + '"><svg class="icono"><use href="#i-menos"/></svg></button><output>' + p.cant + '</output><button type="button" data-mas aria-label="' + T("Agregar uno", "Add one") + '"><svg class="icono"><use href="#i-mas"/></svg></button></div>';
      li.querySelector("b").textContent = p.n;
      li.querySelector("[data-menos]").onclick = function () { if (--mesa[id].cant <= 0) delete mesa[id]; guardar(); };
      li.querySelector("[data-mas]").onclick = function () { mesa[id].cant++; guardar(); };
      var sel = li.querySelector("[data-porc]");
      if (sel) sel.onchange = function () { mesa[id].porcion = sel.value; guardar(); };
      lista.appendChild(li);
    });
    $("[data-mesa-vacia]").hidden = ids.length > 0;
    $$("[data-mesa-reservar],[data-mesa-recoger]").forEach(function (b) { b.toggleAttribute("disabled", !ids.length); b.style.opacity = ids.length ? "" : 0.5; b.style.pointerEvents = ids.length ? "" : "none"; });
  }

  document.addEventListener("click", function (e) {
    var mas = e.target.closest(".plato__mas");
    if (mas) {
      var li = mas.closest("[data-plato]");
      var id = li.getAttribute("data-plato");
      var porciones = (li.getAttribute("data-porciones") || "").split(",").filter(Boolean);
      if (mesa[id]) mesa[id].cant++;
      else mesa[id] = { n: li.getAttribute("data-nombre"), cant: 1, porciones: porciones, porcion: porciones.length ? "compartir" : "" };
      guardar();
      var cont = $(".cab__mesa");
      if (cont) { cont.classList.remove("salta"); void cont.offsetWidth; cont.classList.add("salta"); }
      anunciar(T("Agregado a tu mesa: ", "Added to your table: ") + mesa[id].n);
      return;
    }
    if (e.target.closest("[data-abrir-mesa]")) { if (dlg && dlg.showModal) dlg.showModal(); return; }
    if (e.target.closest("[data-cerrar-mesa]") || e.target === dlg) { dlg.close(); return; }
    if (e.target.closest("[data-mesa-recoger]")) {
      var casaId = $("[data-mesa-casa]").value;
      var casa = (D.casas || []).filter(function (c) { return c.id === casaId; })[0];
      var msg = T("Hola, quisiera hacer un pedido para recoger en ", "Hi, I'd like to order for pick-up at ") + casa.nombre + ":\n" + textoMesa() + T("\n\n¿A qué hora puedo pasar?", "\n\nWhat time can I come by?");
      window.open("https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    }
  });

  var vivo = document.createElement("p");
  vivo.className = "sr"; vivo.setAttribute("aria-live", "polite");
  document.body.appendChild(vivo);
  function anunciar(t) { vivo.textContent = ""; setTimeout(function () { vivo.textContent = t; }, 30); }
  pintarMesa();

  // ---------- pestañas de la carta ----------
  var tabs = $("[data-tabs]");
  if (tabs && "IntersectionObserver" in window) {
    var links = $$("a", tabs);
    var io = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          var on = a.getAttribute("href") === "#" + en.target.id;
          a.classList.toggle("activa", on);
          if (on) a.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
        });
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    $$(".cat").forEach(function (c) { io.observe(c); });
  }

  // ---------- aparecer al bajar ----------
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var objetivos = $$(".seccion .titulo, .casa, .plato-card, .historia__fotos, .historia__txt, .privados__grid figure, .ig__grid img, .espacio, .galeria-mini img, .evento");
    var vio = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("visto"); vio.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    objetivos.forEach(function (el, i) {
      if (el.getBoundingClientRect().top < window.innerHeight) return;
      el.classList.add("aparece");
      el.style.transitionDelay = (i % 4) * 60 + "ms";
      vio.observe(el);
    });
  }
})();
