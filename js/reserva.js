// Isolina · reserva (horas según el horario real de cada casa) y pedido de propuesta para eventos.
(function () {
  "use strict";
  var D = window.ISOLINA, U = window.ISO_UTIL, T = U.T, EN = U.EN;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var casaPor = function (id) { return D.casas.filter(function (c) { return c.id === id; })[0]; };

  function sumarDias(iso, n) {
    var d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function fechaLarga(iso) {
    return new Date(iso + "T12:00:00").toLocaleDateString(EN ? "en-GB" : "es-PE", { weekday: "long", day: "numeric", month: "long" });
  }
  function marcar(el, mal) { if (el) el.setAttribute("aria-invalid", mal ? "true" : "false"); return !mal; }

  // ---------------- reserva ----------------
  var f = $("[data-reserva]");
  if (f) {
    var q = new URLSearchParams(location.search);
    var hoy = U.ahoraLima();
    var horas = $("[data-horas]", f), info = $("[data-dia-info]", f);
    var fecha = f.elements.fecha, personas = f.elements.personas;
    var horaElegida = "";
    var personasAntes = "";

    if (q.get("casa") && casaPor(q.get("casa"))) f.querySelector('input[name="casa"][value="' + q.get("casa") + '"]').checked = true;
    if (q.get("personas")) personas.value = q.get("personas") === "9" ? 9 : q.get("personas");
    fecha.value = q.get("fecha") || hoy.fecha;
    if (q.get("turno") === "desayuno" && !q.get("fecha")) {
      var d = new Date(hoy.fecha + "T12:00:00");
      while (d.getDay() !== 6 && d.getDay() !== 0) d.setDate(d.getDate() + 1);
      fecha.value = d.toISOString().slice(0, 10);
    }

    function casa() { return casaPor(f.elements.casa.value); }

    function pintarHoras() {
      var c = casa();
      var minimo = c.dias_anticipacion ? sumarDias(hoy.fecha, c.dias_anticipacion) : hoy.fecha;
      fecha.min = minimo;
      personas.min = c.grupo_minimo || 1;
      if (fecha.value && fecha.value < minimo) fecha.value = minimo;
      if (c.grupo_minimo && +personas.value < c.grupo_minimo) { personasAntes = personas.value; personas.value = c.grupo_minimo; }
      else if (!c.grupo_minimo && personasAntes) { personas.value = personasAntes; personasAntes = ""; }
      horas.innerHTML = "";
      info.classList.remove("aviso");
      if (!fecha.value) { info.textContent = ""; return; }

      if (!c.horario) {
        info.textContent = T("El Almacén recibe grupos de 10 a más con " + c.dias_anticipacion + " días de anticipación. Indica la hora y te confirmamos disponibilidad.",
          "El Almacén hosts groups of 10 or more booked " + c.dias_anticipacion + " days ahead. Pick a time and we'll confirm availability.");
        var inp = document.createElement("input");
        inp.type = "time"; inp.step = 1800; inp.value = horaElegida && /^\d\d:\d\d$/.test(horaElegida) ? horaElegida : "13:00";
        inp.setAttribute("aria-label", T("Hora", "Time"));
        inp.oninput = function () { horaElegida = inp.value; };
        horaElegida = inp.value;
        horas.appendChild(inp);
        return;
      }

      var dia = new Date(fecha.value + "T12:00:00").getDay();
      var tramos = c.horario[dia] || [];
      if (!tramos.length) { info.textContent = T("Ese día la casa está cerrada.", "The house is closed that day."); info.classList.add("aviso"); return; }
      var esHoy = fecha.value === hoy.fecha;
      var hay = 0;
      info.textContent = fechaLarga(fecha.value) + ": " + tramos.map(function (t) {
        return (t[2] ? T("desayuno ", "breakfast ") : "") + U.hora12(U.aMin(t[0])) + " – " + U.hora12(U.aMin(t[1]));
      }).join(" · ");
      tramos.forEach(function (t) {
        var ini = U.aMin(t[0]), fin = U.aMin(t[1]);
        var ultimo = t[2] ? fin - 30 : fin - 60;
        var et = document.createElement("p");
        et.className = "turno";
        et.textContent = t[2] ? T("Desayuno criollo", "Creole breakfast") : (ini < 16 * 60 ? T("Almuerzo y cena", "Lunch & dinner") : T("Noche", "Evening"));
        horas.appendChild(et);
        for (var m = ini; m <= ultimo; m += 30) {
          if (esHoy && m < hoy.min + 30) continue;
          var b = document.createElement("button");
          b.type = "button"; b.setAttribute("role", "radio");
          var val = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
          b.dataset.h = val; b.textContent = U.hora12(m);
          b.setAttribute("aria-checked", val === horaElegida ? "true" : "false");
          horas.appendChild(b); hay++;
        }
        if (!horas.lastChild || horas.lastChild === et) horas.removeChild(et);
      });
      if (!hay) { info.textContent = T("Hoy ya no quedan horas para reservar en esta casa. Prueba otro día.", "No times left today at this house. Try another day."); info.classList.add("aviso"); }
      if (!$('[data-h="' + horaElegida + '"]', horas)) horaElegida = "";
    }

    horas.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-h]");
      if (!b) return;
      horaElegida = b.dataset.h;
      $$("button[data-h]", horas).forEach(function (x) { x.setAttribute("aria-checked", x === b ? "true" : "false"); });
      $("[data-error-hora]", f).hidden = true;
    });
    f.addEventListener("change", function (e) { if (e.target.name === "casa" || e.target.name === "fecha") pintarHoras(); });
    pintarHoras();

    function pintarMesaForm() {
      var txt = window.ISO_MESA ? window.ISO_MESA.texto() : "";
      var caja = $("[data-form-mesa]", f);
      caja.hidden = !txt;
      $("[data-form-mesa-lista]", f).innerHTML = txt.split("\n").filter(Boolean).map(function (l) {
        var li = document.createElement("li"); li.textContent = l.replace(/^• /, ""); return li.outerHTML;
      }).join("");
    }
    pintarMesaForm();
    document.addEventListener("mesa:cambio", pintarMesaForm);

    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var c = casa(), ok = true, err = $("[data-error-gen]", f);
      ok = marcar(fecha, !fecha.value || fecha.value < fecha.min) && ok;
      ok = marcar(personas, !(+personas.value >= +personas.min)) && ok;
      ok = marcar(f.elements.nombre, f.elements.nombre.value.trim().length < 2) && ok;
      ok = marcar(f.elements.celular, f.elements.celular.value.replace(/\D/g, "").length < 7) && ok;
      var sinHora = !horaElegida;
      $("[data-error-hora]", f).hidden = !sinHora;
      if (sinHora) ok = false;
      if (!f.elements.acepto.checked) ok = false;
      if (!ok) {
        err.hidden = false;
        err.textContent = !f.elements.acepto.checked && !sinHora ? T("Falta aceptar los términos.", "Please accept the terms.") : T("Revisa los campos marcados.", "Please check the highlighted fields.");
        var primero = f.querySelector('[aria-invalid="true"]') || horas;
        if (primero.focus) primero.focus();
        return;
      }
      err.hidden = true;
      var m = U.aMin(horaElegida);
      var lineas = [
        T("Hola Isolina, quisiera reservar:", "Hi Isolina, I'd like to book:"),
        T("Casa: ", "House: ") + c.nombre,
        T("Día: ", "Day: ") + fechaLarga(fecha.value),
        T("Hora: ", "Time: ") + U.hora12(m),
        T("Personas: ", "Guests: ") + personas.value,
        T("Nombre: ", "Name: ") + f.elements.nombre.value.trim(),
        T("Celular: ", "Mobile: ") + f.elements.celular.value.trim()
      ];
      if (f.elements.ocasion.value) lineas.push(T("Ocasión: ", "Occasion: ") + f.elements.ocasion.value);
      if (f.elements.notas.value.trim()) lineas.push(T("Comentarios: ", "Notes: ") + f.elements.notas.value.trim());
      var mesa = window.ISO_MESA ? window.ISO_MESA.texto() : "";
      if (mesa) lineas.push("", T("Platos que nos gustaría pedir:", "Dishes we'd like to order:"), mesa);
      window.open("https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(lineas.join("\n")), "_blank", "noopener");
    });
  }

  // ---------------- eventos ----------------
  var ev = $("[data-evento]");
  if (ev) {
    var hoyE = U.ahoraLima().fecha;
    ev.elements.fecha.min = hoyE;
    ev.addEventListener("submit", function (e) {
      e.preventDefault();
      var via = e.submitter && e.submitter.value === "correo" ? "correo" : "wa";
      var el = ev.elements, ok = true, err = $("[data-error-gen]", ev);
      ok = marcar(el.fecha, !el.fecha.value || el.fecha.value < hoyE) && ok;
      ok = marcar(el.personas, !(+el.personas.value >= 2)) && ok;
      ok = marcar(el.nombre, el.nombre.value.trim().length < 2) && ok;
      ok = marcar(el.celular, el.celular.value.replace(/\D/g, "").length < 7) && ok;
      if (!el.acepto.checked) ok = false;
      if (!ok) { err.hidden = false; err.textContent = T("Revisa los campos marcados y acepta la política de privacidad.", "Check the highlighted fields and accept the privacy policy."); return; }
      err.hidden = true;
      var l = [
        T("Hola Isolina, quisiera una propuesta para un evento:", "Hi Isolina, I'd like a proposal for an event:"),
        T("Tipo: ", "Type: ") + el.tipo.value,
        T("Espacio: ", "Space: ") + el.espacio.value,
        T("Fecha: ", "Date: ") + fechaLarga(el.fecha.value),
        T("Personas: ", "Guests: ") + el.personas.value,
        T("Nombre: ", "Name: ") + el.nombre.value.trim(),
        T("Celular: ", "Mobile: ") + el.celular.value.trim()
      ];
      if (el.empresa.value.trim()) l.push(T("Empresa: ", "Company: ") + el.empresa.value.trim());
      if (el.notas.value.trim()) l.push(T("Detalle: ", "Details: ") + el.notas.value.trim());
      var txt = l.join("\n");
      if (via === "correo") location.href = "mailto:" + D.correo_privados + "?subject=" + encodeURIComponent(T("Propuesta para evento", "Event proposal") + " · " + el.fecha.value) + "&body=" + encodeURIComponent(txt);
      else window.open("https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(txt), "_blank", "noopener");
    });
  }
})();
