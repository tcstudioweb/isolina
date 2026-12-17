// Portada: las fotos se van alternando; los números las eligen. Sin movimiento si la persona lo pidió.
(function () {
  var pase = document.querySelector("[data-pase]");
  if (!pase) return;
  var fotos = Array.prototype.slice.call(pase.querySelectorAll(".pase__foto"));
  var botones = Array.prototype.slice.call(document.querySelectorAll("[data-ir]"));
  var pie = document.querySelector("[data-pie-txt]");
  var portada = pase.closest(".portada");
  var T = 7000, actual = 0, reloj = null;
  var quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  portada.style.setProperty("--pase-t", T / 1000 + "s");
  if (quieto) portada.setAttribute("data-quieto", "");

  function ir(i) {
    actual = (i + fotos.length) % fotos.length;
    var f = fotos[actual], img = f.querySelector("img");
    if (img.loading === "lazy") img.loading = "eager";
    fotos.forEach(function (x) { x.classList.toggle("is-on", x === f); });
    botones.forEach(function (b, n) {
      if (n === actual) {
        b.setAttribute("aria-current", "true");
        var i2 = b.querySelector("i"); i2.replaceWith(i2.cloneNode(true)); // reinicia la barra
      } else b.removeAttribute("aria-current");
    });
    if (pie) pie.textContent = f.getAttribute("data-pie");
    // deja lista la siguiente foto
    var sig = fotos[(actual + 1) % fotos.length].querySelector("img");
    if (sig.loading === "lazy") sig.loading = "eager";
  }
  function arranca() { para(); if (!quieto && !document.hidden) reloj = setInterval(function () { ir(actual + 1); }, T); }
  function para() { clearInterval(reloj); reloj = null; }

  botones.forEach(function (b) {
    b.addEventListener("click", function () { ir(+b.getAttribute("data-ir")); arranca(); });
  });
  document.addEventListener("visibilitychange", function () { document.hidden ? para() : arranca(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { e[0].isIntersecting ? arranca() : para(); }).observe(portada);
  } else arranca();
})();
