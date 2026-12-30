"use strict";

// A preferência de marketing controla apenas a atribuição no checkout.
(function (global) {
  const POLICY_VERSION = "2026-12-22.1";
  const STORAGE_KEY = "flextech-consent";
  function createConsentManager(env) {
    const storage = env.storage;
    const clearMarketingCookies = env.clearMarketingCookies || (() => {});
    const onChange = env.onChange || (() => {});
    let choice = readChoice().choice;
    let localOnly = false;
    function readChoice() {
      try {
        const raw = storage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : null;
        const valid = parsed && parsed.version === POLICY_VERSION &&
          typeof parsed.marketing === "boolean";
        return { readable: true, choice: valid ? parsed : null };
      } catch (_) { return { readable: false, choice: null }; }
    }

    function persist(marketing) {
      choice = { version: POLICY_VERSION, marketing, updatedAt: new Date().toISOString() };
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(choice));
        localOnly = false;
      } catch (_) { localOnly = true; }
    }

    const allowed = () => Boolean(choice && choice.marketing === true);
    function clearLegacyCookies() {
      try { clearMarketingCookies(); } catch (_) {}
    }

    function notify() {
      onChange({ marketing: allowed(), version: POLICY_VERSION });
    }
    function applyChoice(marketing) {
      persist(marketing);
      if (!marketing) clearLegacyCookies();
      notify();
      return choice;
    }
    function sync(external = false) {
      const result = readChoice();
      // Preferencia em memoria valida durante esta pagina se storage negado.
      // Nunca substituir recusa nao persistida por um aceite antigo.
      if (localOnly && (!external || !result.readable || result.choice?.marketing === true)) return;
      localOnly = false;
      const prior = allowed();
      const needed = choice === null;
      choice = result.choice;
      if (!allowed() && prior) clearLegacyCookies();
      if (prior !== allowed() || needed !== (choice === null)) notify();
    }

    return Object.freeze({
      getChoice: () => choice,
      hasMarketingConsent: allowed,
      needsChoice: () => choice === null,
      accept: () => applyChoice(true),
      refuse: () => applyChoice(false),
      revoke: () => applyChoice(false),
      sync,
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

  const manager = createConsentManager({
    storage: {
      getItem: (key) => window.localStorage.getItem(key),
      setItem: (key, value) => window.localStorage.setItem(key, value)
    },
    clearMarketingCookies,
    onChange(detail) {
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
  window.addEventListener("pageshow", () => manager.sync());
  syncBanner();
})(typeof window !== "undefined" ? window : globalThis);
