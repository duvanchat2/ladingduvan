(function () {
  'use strict';

  var STORAGE_KEY = 'byduvan:lastNombre';

  function digitsOnly(value) {
    return String(value || '').replace(/\D+/g, '');
  }

  function capitalize(value) {
    var trimmed = String(value || '').trim();
    if (!trimmed) return trimmed;
    return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
  }

  function setSending(form, sending) {
    var btn = form.querySelector('button[type="submit"]');
    if (!btn) return;
    btn.disabled = sending;
    if (sending) btn.setAttribute('data-sending', '');
    else btn.removeAttribute('data-sending');
  }

  function showError(form, show) {
    var el = form.querySelector('.form-error');
    if (!el) return;
    el.hidden = !show;
    if (show) el.setAttribute('data-visible', '');
    else el.removeAttribute('data-visible');
  }

  function withTimeout(promise, ms) {
    if (!ms) return promise;
    return new Promise(function (resolve) {
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; resolve(); }
      }, ms);
      promise.then(function () {
        if (!done) { done = true; clearTimeout(timer); resolve(); }
      }).catch(function () {
        if (!done) { done = true; clearTimeout(timer); resolve(); }
      });
    });
  }

  function initLeadForm() {
    var form = document.getElementById('lead-form');
    if (!form) return;

    var nombreInput = form.querySelector('#lead-nombre');
    var telefonoInput = form.querySelector('#lead-telefono');

    if (telefonoInput) {
      telefonoInput.addEventListener('input', function () {
        telefonoInput.value = digitsOnly(telefonoInput.value);
      });
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var nombre = (nombreInput && nombreInput.value || '').trim();
      var telefono = digitsOnly(telefonoInput && telefonoInput.value);

      if (nombre.length < 2 || telefono.length < 7) {
        showError(form, true);
        if (nombre.length < 2 && nombreInput) nombreInput.focus();
        else if (telefonoInput) telefonoInput.focus();
        return;
      }
      showError(form, false);
      setSending(form, true);

      var countryCode = form.getAttribute('data-country-code') || '';
      var payload = {
        slug: form.getAttribute('data-slug') || '',
        id: form.getAttribute('data-id') || '',
        campaign: form.getAttribute('data-campaign') || '',
        nombre: nombre,
        whatsapp: countryCode + telefono,
        ts: new Date().toISOString(),
      };

      try {
        sessionStorage.setItem(STORAGE_KEY, nombre);
      } catch (err) { /* almacenamiento no disponible, seguimos igual */ }

      var endpoint = form.getAttribute('data-backend-endpoint') || '';
      var timeout = parseInt(form.getAttribute('data-backend-timeout'), 10) || 8000;

      var send = endpoint
        ? fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            keepalive: true,
          })
        : Promise.resolve();

      withTimeout(send, endpoint ? timeout : 0).then(function () {
        window.location.href = './gracias/?nombre=' + encodeURIComponent(nombre);
      });
    });
  }

  function initThanksName() {
    var el = document.querySelector('[data-js-nombre]');
    if (!el) return;

    var params = new URLSearchParams(window.location.search);
    var nombre = params.get('nombre');

    if (!nombre) {
      try { nombre = sessionStorage.getItem(STORAGE_KEY); } catch (err) { nombre = null; }
    }
    if (nombre) el.textContent = capitalize(nombre);
  }

  function initReaderToggle() {
    var toggle = document.querySelector('[data-toggle-reader]');
    var reader = document.querySelector('[data-reader]');
    var frame = document.querySelector('[data-reader-frame]');
    var download = document.getElementById('download-link');
    if (!toggle || !reader || !frame) return;

    toggle.addEventListener('click', function () {
      var willOpen = reader.hidden;
      reader.hidden = !willOpen;
      toggle.textContent = willOpen
        ? (toggle.getAttribute('data-toggle-label-open') || 'Ocultar')
        : (toggle.getAttribute('data-toggle-label') || 'Leer aquí');

      if (willOpen && !frame.getAttribute('src') && download) {
        frame.setAttribute('src', download.getAttribute('href'));
        reader.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initLeadForm();
    initThanksName();
    initReaderToggle();
  });
})();
