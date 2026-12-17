// Barra de reserva de la portada: fecha mínima = hoy en Lima.
(function () {
  var f = document.querySelector("[data-rapida]");
  if (!f || !window.ISO_UTIL) return;
  var hoy = window.ISO_UTIL.ahoraLima().fecha;
  f.elements.fecha.min = hoy;
  f.elements.fecha.value = hoy;
})();
