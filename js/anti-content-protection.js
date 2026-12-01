(function () {
  'use strict';

  const config = {
    protectedSelector: '.checkout-shell',
    message: 'Conteúdo protegido.',
    detail: 'Captura ou exposição deste conteúdo não é permitida.',
  };

  const activeReasons = new Set();
  let overlay;

  function detectPlatform() {
    const ua = navigator.userAgent || '';
    const touch = navigator.maxTouchPoints > 1;
    if (/Android/i.test(ua)) return 'android';
    if (/iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && touch)) return 'ios';
    if (/Macintosh/i.test(ua)) return 'macos';
    if (/Windows/i.test(ua)) return 'windows';
    if (/Linux/i.test(ua)) return 'linux';
    return 'other';
  }

  function makeOverlay() {
    const existing = document.getElementById('anti-capture-overlay');
    if (existing) return existing;

    const element = document.createElement('div');
    element.id = 'anti-capture-overlay';
    element.className = 'anti-capture-overlay';
    element.setAttribute('role', 'alert');
    element.setAttribute('aria-live', 'assertive');
    element.setAttribute('aria-hidden', 'true');
    element.innerHTML =
      '<div class="anti-capture-overlay__card">' +
      '<strong>' + config.message + '</strong>' +
      '<span>' + config.detail + '</span>' +
      '</div>';
    document.body.appendChild(element);
    return element;
  }

  function updateOverlay() {
    if (!overlay) overlay = makeOverlay();
    const active = activeReasons.size > 0;
    overlay.dataset.active = String(active);
    overlay.setAttribute('aria-hidden', String(!active));
    document.documentElement.classList.toggle('anti-capture-active', active);
  }

  function activate(reason) {
    activeReasons.add(reason);
    updateOverlay();
  }

  function deactivate(reason) {
    activeReasons.delete(reason);
    updateOverlay();
  }

  function clearProtection() {
    activeReasons.clear();
    updateOverlay();
  }

  function isProtectedTarget(target) {
    return target instanceof Element && Boolean(target.closest(config.protectedSelector));
  }

  const api = {
    sessionId: (Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4)).toUpperCase(),
    platform: detectPlatform(),
    activate,
    deactivate,
    clear: clearProtection,
    monitorCaptureStream(stream) {
      if (!stream || typeof stream.getTracks !== 'function') return stream;
      activate('screen-capture');
      stream.getTracks().forEach((track) => {
        track.addEventListener('ended', () => deactivate('screen-capture'), { once: true });
      });
      return stream;
    },
    setNativeCaptureRisk(active, reason) {
      if (active) activate(reason || 'native-capture');
      else deactivate(reason || 'native-capture');
    },
  };

  window.AntiScreenshot = api;

  document.addEventListener('DOMContentLoaded', () => {
    overlay = makeOverlay();
    document.querySelectorAll(config.protectedSelector).forEach((element) => {
      element.classList.add('protected-checkout');
    });
  });

  if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
    const originalGetDisplayMedia = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getDisplayMedia = function () {
      return originalGetDisplayMedia.apply(navigator.mediaDevices, arguments).then((stream) =>
        api.monitorCaptureStream(stream)
      );
    };
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'PrintScreen' || event.keyCode === 44) {
      activate('capture-shortcut');
      event.preventDefault();
      window.setTimeout(() => deactivate('capture-shortcut'), 1400);
    }
  }, true);

  document.addEventListener('keyup', (event) => {
    if (event.key === 'PrintScreen' || event.keyCode === 44) {
      deactivate('capture-shortcut');
    }
  }, true);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) activate('page-hidden');
    else deactivate('page-hidden');
  });

  window.addEventListener('blur', () => activate('window-blur'));
  window.addEventListener('focus', () => {
    window.setTimeout(() => deactivate('window-blur'), 80);
  });
  window.addEventListener('pagehide', () => activate('page-suspended'));
  window.addEventListener('pageshow', () => deactivate('page-suspended'));
  window.addEventListener('freeze', () => activate('page-suspended'));
  window.addEventListener('resume', () => deactivate('page-suspended'));

  window.addEventListener('beforeprint', () => activate('printing'));
  window.addEventListener('afterprint', () => deactivate('printing'));

  document.addEventListener('contextmenu', (event) => {
    if (isProtectedTarget(event.target)) event.preventDefault();
  });

  document.addEventListener('dragstart', (event) => {
    if (isProtectedTarget(event.target)) event.preventDefault();
  });

  document.addEventListener('copy', (event) => {
    if (isProtectedTarget(event.target) && event.target && !event.target.closest('.copy-button')) {
      event.preventDefault();
    }
  });

})();
