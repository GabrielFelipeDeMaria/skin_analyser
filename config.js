// ==========================================================================
// config.js
// Seletores baseados no HTML real da CSGOEmpire (/withdraw/steam/market).
// Usa atributos data-testid, que são muito mais estáveis que classes CSS
// (o site usa Tailwind + hashes de build que mudam a cada deploy).
// ==========================================================================

const SKIN_SCOUT_CONFIG = {
  // Cada card de item na listagem (mercado normal E leilão ficam juntos aqui)
  itemSelector: '[data-testid="item-card-enabled"]',

  // Onde injetar o badge dentro do card
  badgeMountSelector: '[data-testid="item-card-bottom-area"]',

  fields: {
    // "AK-47", "★ Huntsman Knife", "AWP" etc.
    type: '[data-testid="item-card-item-type"]',
    // "Redline", "Blue Steel", "Duality" etc.
    name: '[data-testid="item-card-item-name"]',
    // "Factory New", "Field-Tested" etc.
    quality: '[data-testid="item-card-quality"]',
    // Preço em Coins
    price: '[data-testid="item-card-next-offer-price"] [data-testid="currency-amount"]',
    // Desconto já calculado pela própria CSGOEmpire vs. preço de mercado ("-32%")
    discountTag: '[data-testid="real-price-percent"]',
    // Link para a página do item (usado para montar URL, não para clicar)
    itemLink: 'a[href^="/item/"]',
  },

  // Marcador de texto usado para detectar se o card tem o ícone de leilão
  // (a CSGOEmpire mistura itens de leilão com itens normais na mesma grade;
  // isso filtra só os que têm o ícone de martelo + contador de lances)
  auctionMarker: 'icon-auction_svg',

  // Se true, a extensão processa e mostra badge em TODOS os itens do mercado.
  // Se false, mostra badge só nos itens que estão em leilão (auctionMarker).
  processNonAuctionItems: false,

  // Trade lock: a página não expõe o valor numérico no DOM (só um ícone
  // colorido com tooltip on-hover). Deixamos null por enquanto — dá pra
  // tentar capturar via tooltip/hover futuramente se for essencial.
  tradeLockAvailable: false,

  rescanIntervalMs: 4000,
};
