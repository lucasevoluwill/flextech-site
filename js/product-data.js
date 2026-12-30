"use strict";

// Source of truth for the guide, selector, FAQ and checkout destinations.
window.FLEXTECH_PRODUCT = Object.freeze({
  name: "Joelheira Flextech 3D com Fibra de Cobre (1 Unidade)",
  price: 147.90,
  currency: "BRL",
  installments: null,
  quantity: 1,
  // Identificadores de conteudo enviados pela PAGINA no ViewContent.
  // Divergencia conhecida (Missao 02): a Kaiross foi observada enviando
  // UUID de SKU no InitiateCheckout. Nao ha evidencia local de que os
  // UUIDs dos links sejam os IDs dos eventos da Meta; nao inventar SKUs.
  // Confirmar com a Kaiross/Gerenciador de Eventos e, se for o caso,
  // trocar SOMENTE estes valores (configuracao centralizada).
  contentIds: Object.freeze(["P", "M", "G", "XG"]),
  sizingWarning:
    "Confira a equivalência com o código da etiqueta antes de escolher.",
  sizes: Object.freeze([
    Object.freeze({ id: "P", range: "S", checkout: "https://pay.kaiross.com.br/COhsyLdnViMS" }),
    Object.freeze({ id: "M", range: "M", checkout: "https://pay.kaiross.com.br/zpYnhqzxnGom" }),
    Object.freeze({ id: "G", range: "L", checkout: "https://pay.kaiross.com.br/RzWVLV2mYqFU" }),
    Object.freeze({ id: "XG", range: "2XL", checkout: "https://pay.kaiross.com.br/7pQyavwDFKn9" })
  ])
});
