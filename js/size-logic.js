"use strict";

/*
 * Logica pura do seletor de tamanho, da atribuicao do checkout e da
 * protecao contra cliques repetidos (Missao 02).
 *
 * Faixas oficiais por peso (proprietario/product-data.js):
 *   P ate 55 kg | M 56-70 kg | G 71-85 kg | XG acima de 85 kg (sem teto).
 * Intervalos decimais entre faixas inteiras (55,1-55,9 e 70,1-70,9) NAO
 * tem orientacao oficial: recommendSize devolve status "gap", sem
 * recomendacao apresentada como comprovada; a escolha e manual.
 * Nenhuma medida em cm e usada: nao ha tabela oficial de circunferencia.
 */
(function (global) {
  const RANGES = Object.freeze([
    Object.freeze({ id: "P", minKg: null, maxKg: 55 }),
    Object.freeze({ id: "M", minKg: 56, maxKg: 70 }),
    Object.freeze({ id: "G", minKg: 71, maxKg: 85 }),
    Object.freeze({ id: "XG", minKg: 85, maxKg: null })
  ]);
  const ATTRIBUTION_PARAMS = Object.freeze([
    "fbclid", "utm_source", "utm_medium", "utm_campaign",
    "utm_content", "utm_term", "utm_id"
  ]);
  const CHECKOUT_HOSTS = Object.freeze(["pay.kaiross.com.br"]);
  const CHECKOUT_PATHS = Object.freeze(["/COhsyLdnViMS", "/zpYnhqzxnGom", "/RzWVLV2mYqFU", "/7pQyavwDFKn9"]);
  const MAX_PARAM_LENGTH = 512;
  const CONTROL_CHARS = /[\u0000-\u001f\u007f]/;

  function parseWeight(weightKg) {
    if (typeof weightKg === "number") return weightKg;
    if (typeof weightKg !== "string") return NaN;
    const text = weightKg.trim();
    if (!/^\d+(?:[.,]\d+)?$/.test(text)) return NaN;
    return Number(text.replace(",", "."));
  }

  function recommendSize(weightKg) {
    const weight = parseWeight(weightKg);
    if (!Number.isFinite(weight) || weight <= 0) {
      return Object.freeze({ status: "invalid", id: null, weightKg: null });
    }
    const ok = (id, largerId) => {
      const range = RANGES.find((r) => r.id === id);
      const nearUpperBoundary = range.maxKg !== null && weight > range.maxKg - 1;
      return Object.freeze({
        status: "ok", id, weightKg: weight, nearUpperBoundary,
        largerId: nearUpperBoundary ? largerId : null
      });
    };
    const gap = (lowerId, upperId) => Object.freeze({
      status: "gap", id: null, weightKg: weight,
      lowerId, upperId, nearUpperBoundary: false, largerId: null
    });
    if (weight <= 55) return ok("P", "M");
    if (weight < 56) return gap("P", "M");
    if (weight <= 70) return ok("M", "G");
    if (weight < 71) return gap("M", "G");
    if (weight <= 85) return ok("G", "XG");
    return ok("XG", null);
  }

  // Rejeita destinos ambíguos, credenciais, portas alternativas e paths
  // não autorizados; o retorno nulo nunca deve ser convertido em href.
  function validateCheckout(checkoutUrl) {
    try {
      const url = new URL(checkoutUrl);
      if (url.protocol !== "https:" || !CHECKOUT_HOSTS.includes(url.hostname) ||
          url.port || url.username || url.password || url.hash ||
          !CHECKOUT_PATHS.includes(url.pathname)) return null;
      const keys = new Set();
      for (const [key, value] of url.searchParams) {
        if (keys.has(key) || !ATTRIBUTION_PARAMS.includes(key) || !safeAttributionValue(value)) return null;
        keys.add(key);
      }
      return url.href;
    } catch (_) { return null; }
  }

  // Allowlist não garante anonimato. Filtra também indicadores usuais
  // de email, documento, telefone, URL e dados rotulados; nomes livres
  // ou identificadores opacos não podem ser identificados com garantia.
  function safeAttributionValue(value) {
    if (!value || value.length > MAX_PARAM_LENGTH || CONTROL_CHARS.test(value)) return false;
    if (/@|https?:|mailto:|(?:cpf|cnpj|email|e-mail|telefone|phone|nome|address)\s*[:=]/i.test(value)) return false;
    if (/\b\d{3}[. ]?\d{3}[. ]?\d{3}[- ]?\d{2}\b|\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/.test(value)) return false;
    if (/^(?:\+?55[ -]?)?\(?\d{2}\)?[ -]?\d{4,5}[- ]?\d{4}$/.test(value.trim())) return false;
    return true;
  }

  function withAttribution(checkoutUrl, pageSearch) {
    const validated = validateCheckout(checkoutUrl);
    if (!validated) return null;
    const url = new URL(validated);
    const incoming = new URLSearchParams(pageSearch || "");
    for (const param of ATTRIBUTION_PARAMS) {
      const value = incoming.get(param);
      if (safeAttributionValue(value) && !url.searchParams.has(param)) {
        url.searchParams.set(param, value);
      }
    }
    return url.href;
  }

  /* Guarda unica anti-clique-repetido para TODOS os CTAs de checkout. */
  function createCheckoutGuard() {
    let navigating = false;
    return Object.freeze({
      tryNavigate() {
        if (navigating) return false;
        navigating = true;
        return true;
      },
      reset() { navigating = false; },
      isNavigating() { return navigating; }
    });
  }

  const api = Object.freeze({
    recommendSize, parseWeight, validateCheckout, withAttribution, createCheckoutGuard,
    ATTRIBUTION_PARAMS, CHECKOUT_HOSTS, RANGES
  });
  global.FLEXTECH_SIZE = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
