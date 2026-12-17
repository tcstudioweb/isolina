// Libro de reclamaciones: valida y abre el correo con la hoja lista.
(function () {
  var f = document.querySelector("[data-reclamo]");
  if (!f) return;
  var U = window.ISO_UTIL, T = U.T;
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var ok = true;
    Array.prototype.forEach.call(f.querySelectorAll("[required]"), function (el) {
      var mal = !el.value.trim() || (el.type === "email" && !/^\S+@\S+\.\S+$/.test(el.value));
      el.setAttribute("aria-invalid", mal ? "true" : "false");
      if (mal) ok = false;
    });
    var err = f.querySelector("[data-error-gen]");
    if (!ok) { err.hidden = false; err.textContent = T("Completa los campos marcados.", "Please complete the highlighted fields."); return; }
    err.hidden = true;
    var el = f.elements;
    var cuerpo = [
      T("HOJA DE RECLAMACIÓN", "COMPLAINT FORM"),
      T("Fecha de registro: ", "Filed on: ") + U.ahoraLima().fecha,
      "", T("1. Consumidor", "1. Consumer"),
      T("Nombre: ", "Name: ") + el.nombre.value, T("Documento: ", "ID: ") + el.documento.value,
      T("Celular: ", "Mobile: ") + el.celular.value, T("Correo: ", "Email: ") + el.correo.value,
      T("Dirección: ", "Address: ") + el.direccion.value,
      "", T("2. Detalle", "2. Details"),
      T("Casa: ", "House: ") + el.casa.value, T("Fecha del hecho: ", "Date: ") + el.fecha.value,
      T("Tipo: ", "Type: ") + el.tipo.value, T("Monto: ", "Amount: ") + (el.monto.value || "-"),
      T("Detalle: ", "Details: ") + el.detalle.value, T("Pedido: ", "Request: ") + el.pedido.value
    ].join("\n");
    location.href = "mailto:privados@isolina.pe?subject=" + encodeURIComponent(el.tipo.value + " · Libro de reclamaciones") + "&body=" + encodeURIComponent(cuerpo);
  });
})();
