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
    // Preço em Coins. OBS: dentro do card do item o valor NÃO tem
    // data-testid="currency-amount" (isso só existe no saldo do topo) — o
    // número fica no segundo <span> dentro de [data-testid="currency-value"],
    // então pegamos o container inteiro (o primeiro <span> vem vazio).
    price: '[data-testid="item-card-next-offer-price"] [data-testid="currency-value"]',
    // Desconto já calculado pela própria CSGOEmpire vs. preço de mercado ("-32%")
    discountTag: '[data-testid="real-price-percent"]',
    // Link para a página do item (usado para montar URL, não para clicar)
    itemLink: 'a[href^="/item/"]',
  },

  // Marcador de texto usado para detectar se o card tem o ícone de leilão.
  // NÃO É CONFIÁVEL sozinho: esse ícone (com contador) só aparece quando o
  // leilão já recebeu pelo menos 1 lance. Um leilão sem lance ainda fica
  // visualmente idêntico a um item de mercado normal — não há nenhum outro
  // atributo/classe que diferencie os dois no card. Por isso não dá mais
  // para usar isso como filtro; mantido aqui só de referência.
  auctionMarker: 'icon-auction_svg',

  // Se true, a extensão processa e mostra badge em TODOS os itens visíveis
  // na tela, sem tentar adivinhar se é leilão ou não pelo card.
  // Pressuposto: você aplica o filtro "Somente leilões" do próprio site
  // (painel Filtros) antes de usar a extensão — assim, tudo que aparece na
  // tela já é garantidamente leilão. Se navegar sem esse filtro, a extensão
  // vai badgear itens de mercado normal também (não é um problema grave,
  // já que ela é só informativa, mas o rótulo "leilão" na UI perde sentido).
  processNonAuctionItems: true,

  // Margem de float acima do nosso item, usada na comparação com o CSFloat
  // (ver csfloat.js). O range de comparação vai do limite INFERIOR da wear
  // (ex: 0.15 pra Field-Tested — nunca cruza pra uma wear melhor) até o
  // nosso float + essa margem (ex: item com 0.185 → vai até 0.194) — ou
  // seja, toda a parte "igual ou melhor" da wear, mais uma margem mínima
  // pra não perder comparáveis quase idênticos que ficaram um pouco piores.
  floatMarginForComparables: 0.009,

  rescanIntervalMs: 4000,
};
