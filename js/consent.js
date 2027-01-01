"use strict";

// A preferência de marketing controla apenas a atribuição no checkout.
(function (global) {
  const POLICY_VERSION = "2026-12-22.1";
  const STORAGE_KEY = "flextech-consent";
// Uma revogação pode ocorrer sem que se consiga gravar qualquer sinal.
  // Somente a recusa é recuperável. Uma leitura nunca concede permissão.
  function createConsentManager(env) {
    const storage = env.storage;
    const clearMarketingCookies = env.clearMarketingCookies || (() => {});
    const onChange = env.onChange || (() => {});
    const onFailure = env.onFailure || (() => {});
    const broadcast = env.broadcast || (() => {});
    let pendingRefusal = false;
    let choice = read().refusal;

    function read() {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        if (raw === null) return { empty: true, refusal: null };
        const parsed = JSON.parse(raw);
        const valid = parsed?.version === POLICY_VERSION && parsed.marketing === false;
        return { empty: false, refusal: valid ? parsed : null };
      } catch (_) {
        return { empty: false, refusal: null };
      }
    }
    function removeAndVerify() {
      try {
        storage.removeItem(STORAGE_KEY);
        return read().empty;
      } catch (_) { return false; }
    }
    function saveRefusal() {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(choice));
        if (read().refusal) return true;
      } catch (_) {}
      // Também cobre escrita ignorada e cota esgotada.
      removeAndVerify();
      return false;
    }
    function fresh(marketing) {
      return { version: POLICY_VERSION, marketing, updatedAt: new Date().toISOString() };
    }
    const allowed = () => choice?.marketing === true;
    function clearLegacyCookies() {
      try { clearMarketingCookies(); } catch (_) {}
    }
    function notify() {
      onChange({ marketing: allowed(), version: POLICY_VERSION });
    }
    function refuse() {
      choice = fresh(false);
      pendingRefusal = !saveRefusal();
      clearLegacyCookies();
      notify();
      broadcast();
      if (pendingRefusal) onFailure(false);
      return choice;
    }
    function accept() {
      // Exige ação nesta página e acesso confirmado. Não grava marketing=true.
      const ready = removeAndVerify();
      if (ready) {
        pendingRefusal = false;
        choice = fresh(true);
      } else {
        if (allowed()) choice = null;
        clearLegacyCookies();
      }
      notify();
      if (!ready) onFailure(true);
      return choice;
    }
    function sync(invalidate = false) {
      const prior = allowed();
      const needed = choice === null;
      if (pendingRefusal) {
        pendingRefusal = !saveRefusal();
      } else {
        const state = read();
        if (invalidate || !prior || !state.empty) choice = state.refusal;
      }
      if (prior && !allowed()) clearLegacyCookies();
      if (invalidate || prior !== allowed() || needed !== (choice === null)) notify();
    }
    return Object.freeze({
      getChoice: () => choice,
      hasMarketingConsent: allowed,
      needsChoice: () => choice === null,
      accept, refuse, revoke: refuse, sync,
      policyVersion: POLICY_VERSION
    });
  }

  const api = Object.freeze({ createConsentManager, POLICY_VERSION, STORAGE_KEY });
  global.FLEXTECH_CONSENT_CORE = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;

  /* ---- Bootstrap no navegador (nao roda em Node/testes unitarios) ---- */
  if (typeof document === "undefined" || typeof window === "undefined") return;

  const banner = document.querySelector("[data-consent-banner]");
  const prefsPanel = document.querySelector("[data-consent-prefs]");
  const marketingToggle = document.querySelector("[data-consent-marketing]");
  let previousFocus = null;
  function updateBannerSpace() {
    if (banner && !banner.hidden) {
      document.documentElement.style.setProperty("--consent-space", (Math.ceil(banner.getBoundingClientRect().height) + 24) + "px");
    }
  }
  if (banner && "ResizeObserver" in window) {
    new ResizeObserver(updateBannerSpace).observe(banner);
  }
  banner?.addEventListener("focusin", (event) => {
    if (event.relatedTarget && !banner.contains(event.relatedTarget)) previousFocus = event.relatedTarget;
  });

  function clearMarketingCookies() {
    const host = window.location.hostname;
    const domains = ["", host, "." + host];
    for (const name of ["_fbp", "_fbc"]) {
      for (const domain of domains) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" +
          (domain ? "; domain=" + domain : "") + "; SameSite=Lax";
      }
    }
  }

  // Compartilha apenas bloqueios, inclusive quando o localStorage falha.
  let channel;
  function listen() {
    if (channel) return;
    try {
      channel = new BroadcastChannel("flextech-consent-refusal");
      channel.onmessage = (event) => {
        if (event.data === "refuse") manager.sync(true);
      };
    } catch (_) { channel = null; }
  }
  const manager = createConsentManager({
    storage: {
      getItem: (key) => window.localStorage.getItem(key),
      setItem: (key, value) => window.localStorage.setItem(key, value),
      removeItem: (key) => window.localStorage.removeItem(key)
    },
    clearMarketingCookies,
    broadcast() {
      try { channel?.postMessage("refuse"); } catch (_) {}
    },
    onFailure(accepting) {
      window.alert(accepting
        ? "Não foi possível confirmar o acesso ao armazenamento. Os links continuam sem dados de campanha."
        : "Os dados de campanha foram bloqueados. Não foi possível salvar a recusa. Um novo aceite será necessário para permitir o envio.");
    },
    onChange(detail) {
      const toggle = document.getElementById("mkt");
      if (toggle && !detail.marketing) toggle.checked = false;
      document.dispatchEvent(new window.CustomEvent("flextech:consent", { detail }));
      syncBanner();
    }
  });
  global.FLEXTECH_CONSENT = manager;

  function syncBanner() {
    if (!banner) return;
    const show = manager.needsChoice();
    const wasFocused = banner.contains(document.activeElement);
    banner.hidden = !show;
    if (!show) {
      if (prefsPanel) prefsPanel.hidden = true;
      banner.querySelector("[data-consent-manage]")?.setAttribute("aria-expanded", "false");
      if (wasFocused && previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    }
    document.documentElement.classList.toggle("consent-open", show);
    if (marketingToggle) marketingToggle.checked = manager.hasMarketingConsent();
    updateBannerSpace();
  }

  function openPreferences(event) {
    if (!banner) return;
    previousFocus = event?.currentTarget || document.activeElement;
    banner.hidden = false;
    document.documentElement.classList.add("consent-open");
    if (prefsPanel) prefsPanel.hidden = false;
    banner.querySelector("[data-consent-manage]")?.setAttribute("aria-expanded", "true");
    if (marketingToggle) marketingToggle.checked = manager.hasMarketingConsent();
    const first = banner.querySelector("[data-consent-accept]");
    if (first) first.focus();
    updateBannerSpace();
  }

  document.querySelectorAll("[data-consent-accept]").forEach((b) =>
    b.addEventListener("click", () => manager.accept()));
  document.querySelectorAll("[data-consent-refuse]").forEach((b) =>
    b.addEventListener("click", () => manager.refuse()));
  document.querySelectorAll("[data-consent-manage]").forEach((b) =>
    b.addEventListener("click", () => {
      if (!prefsPanel) return;
      prefsPanel.hidden = !prefsPanel.hidden;
      b.setAttribute("aria-expanded", String(!prefsPanel.hidden));
    }));
  document.querySelectorAll("[data-consent-save]").forEach((b) =>
    b.addEventListener("click", () => {
      if (marketingToggle && marketingToggle.checked) manager.accept();
      else manager.refuse();
    }));
  document.querySelectorAll("[data-consent-open]").forEach((b) =>
    b.addEventListener("click", openPreferences));

  window.addEventListener("storage", (event) => {
    if (event.key === STORAGE_KEY || event.key === null) manager.sync(true);
  });
  listen();
  window.addEventListener("pagehide", () => {
    channel?.close();
    channel = null;
    if (manager.hasMarketingConsent()) manager.sync(true);
  });
  window.addEventListener("pageshow", (event) => {
    listen();
    manager.sync(event.persisted);
  });
  document.addEventListener("visibilitychange", () => {
    if (!channel && document.hidden && manager.hasMarketingConsent()) manager.sync(true);
    if (!document.hidden) manager.sync();
  });
  syncBanner();
})(typeof window !== "undefined" ? window : globalThis);
