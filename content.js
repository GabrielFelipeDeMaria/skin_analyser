// ==========================================================================
// content.js
// Roda dentro da página de mercado/leilão da CSGOEmpire. Só LÊ a página e
// injeta badges visuais. Não clica em nada, não dá lance, não interage com
// formulários.
// ==========================================================================

const cache = new Map(); // marketHashName+float -> dados de mercado (CSFloat)

function text(el) {
  return el ? el.textContent.trim() : null;
}

function parsePrice(str) {
  if (!str) return null;
  const cleaned = str.replace(/\./g, "").replace(",", ".").replace(/[^\d.]/g, "");
  const val = parseFloat(cleaned);
  return Number.isFinite(val) ? val : null;
}

function parseDiscountPct(str) {
  // "-32%" -> 32 ; "-3.98%" -> 3.98
  if (!str) return null;
  const match = str.match(/-?([\d.]+)%/);
  return match ? parseFloat(match[1]) : null;
}

function isAuctionItem(itemEl) {
  return itemEl.innerHTML.includes(SKIN_SCOUT_CONFIG.auctionMarker);
}

// Coins da CSGOEmpire não têm câmbio fixo (varia conforme o preço pago),
// então convertemos pro valor em R$ configurado no popup. O preço do
// CSFloat é assumido já em BRL — configure a moeda da sua conta CSFloat
// pra BRL em csfloat.com para a comparação fazer sentido (ver aviso abaixo
// se estiver configurado diferente).
let warnedNonBrlCsfloat = false;

async function getFxSettings() {
  const { skinScoutFx } = await chrome.storage.local.get("skinScoutFx");
  return {
    coinToBrl: 1,
    csfloatCurrency: "BRL",
    ...(skinScoutFx || {}),
  };
}

// Extrai o float (~0.018) que fica no mesmo bloco flex da qualidade,
// como terceiro <p> (qualidade | float)
function extractFloat(itemEl) {
  const qualityEl = itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.quality);
  if (!qualityEl) return null;
  const container = qualityEl.parentElement;
  if (!container) return null;
  const paragraphs = container.querySelectorAll("p");
  for (const p of paragraphs) {
    const t = p.textContent.trim();
    const match = t.match(/~?(0\.\d+)/);
    if (match) return parseFloat(match[1]);
  }
  return null;
}

function buildMarketHashName(itemEl, quality) {
  const type = text(itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.type));
  const name = text(itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.name));
  if (!type || !name) return null;
  // Aproximação do market_hash_name da Steam: "Tipo | Nome (Qualidade)"
  return quality ? `${type} | ${name} (${quality})` : `${type} | ${name}`;
}

function makeBadge(result) {
  const badge = document.createElement("div");
  badge.className = `skin-scout-badge skin-scout-${result.label}`;

  const labelMap = {
    bom: "🟢 BOM",
    neutro: "🟡 NEUTRO",
    ruim: "🔴 RUIM",
    "sem-dados": "⚪ SEM DADOS",
  };

  let detail;
  if (result.overrideReason) {
    detail = result.overrideReason;
  } else if (result.estimatedProfit != null) {
    detail = `Lucro est.: R$ ${result.estimatedProfit.toFixed(2)} (${result.discountPct.toFixed(1)}% abaixo do mercado)`;
  } else if (result.siteDiscountPct != null) {
    detail = `Desconto do site: ${result.siteDiscountPct}% (sem dado de liquidez/float)`;
  } else {
    detail = "Sem dado de mercado suficiente";
  }

  badge.innerHTML = `
    <span class="skin-scout-label">${labelMap[result.label]}</span>
    <span class="skin-scout-detail">${detail}</span>
  `;
  return badge;
}

async function processItem(itemEl) {
  if (itemEl.dataset.skinScoutProcessed) return;

  const isAuction = isAuctionItem(itemEl);
  if (!isAuction && !SKIN_SCOUT_CONFIG.processNonAuctionItems) {
    itemEl.dataset.skinScoutProcessed = "skip-not-auction";
    return;
  }

  itemEl.dataset.skinScoutProcessed = "pending";

  const priceText = text(itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.price));
  const discountText = text(itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.discountTag));
  const auctionPrice = parsePrice(priceText);
  const siteDiscountPct = parseDiscountPct(discountText);
  const floatValue = extractFloat(itemEl);
  const qualityText = text(itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.quality));
  const marketHashName = buildMarketHashName(itemEl, qualityText);

  if (auctionPrice == null || !marketHashName) {
    itemEl.dataset.skinScoutProcessed = "skip-no-data";
    return;
  }

  let result;
  try {
    const fx = await getFxSettings();
    const auctionPriceBRL = auctionPrice * fx.coinToBrl;

    if (fx.csfloatCurrency !== "BRL" && !warnedNonBrlCsfloat) {
      warnedNonBrlCsfloat = true;
      console.warn(
        `[Skin Scout] Sua conta CSFloat está configurada em ${fx.csfloatCurrency}, não BRL. ` +
          "O preço de mercado NÃO está sendo convertido — desconto/lucro estimado vai ficar " +
          "incorreto. Mude a moeda da conta em csfloat.com para BRL."
      );
    }

    const cacheKey = `${marketHashName}|${floatValue}`;
    let marketData = cache.get(cacheKey);
    if (!marketData) {
      marketData = await window.SkinScoutCSFloat.getMarketData({
        marketHashName,
        floatValue,
      });
      cache.set(cacheKey, marketData);
      console.debug(
        `[Skin Scout] ${marketHashName} | float=${floatValue} | ` +
          `comparáveis=${marketData.comparableCount}/${marketData.rawListingsCount} | ` +
          `marketPrice=R$ ${marketData.marketPrice}`
      );
    }

    const marketPriceBRL = marketData.marketPrice;

    result = await window.SkinScoutScoring.classify({
      auctionPrice: auctionPriceBRL,
      marketPrice: marketPriceBRL,
    });

    // Override: se existe uma listagem ativa da mesma wear com float MELHOR
    // (menor) sendo vendida pelo mesmo preço do leilão ou menos, o leilão
    // nunca é um bom negócio — não importa o desconto calculado contra
    // itens de condição igual/pior.
    if (
      marketData.cheapestBetterFloatPrice != null &&
      marketData.cheapestBetterFloatPrice <= auctionPriceBRL
    ) {
      result = {
        ...result,
        label: "ruim",
        overrideReason: `Existe item de float melhor por R$ ${marketData.cheapestBetterFloatPrice.toFixed(2)} (mesmo preço ou menos que o leilão)`,
      };
    }
  } catch (err) {
    console.warn("[Skin Scout] CSFloat indisponível, usando só desconto do site:", err.message);
    // Fallback: usa o desconto que a própria CSGOEmpire já mostra, mas
    // respeitando os mesmos limiares salvos no popup (antes era 15/5 fixo,
    // ignorando o que o usuário configurasse).
    const criteria = await window.SkinScoutScoring.getCriteria();
    let label = "sem-dados";
    if (siteDiscountPct != null) {
      label =
        siteDiscountPct >= criteria.minDiscountGoodPct
          ? "bom"
          : siteDiscountPct >= criteria.minDiscountNeutralPct
          ? "neutro"
          : "ruim";
    }
    result = {
      label,
      siteDiscountPct,
      estimatedProfit: null,
      discountPct: null,
    };
  }

  const badge = makeBadge(result);
  const mount = itemEl.querySelector(SKIN_SCOUT_CONFIG.badgeMountSelector) || itemEl;
  mount.appendChild(badge);

  itemEl.dataset.skinScoutProcessed = "done";
}

function scanItems() {
  const items = document.querySelectorAll(SKIN_SCOUT_CONFIG.itemSelector);
  items.forEach(processItem);
}

const observer = new MutationObserver(() => scanItems());
observer.observe(document.body, { childList: true, subtree: true });

setInterval(scanItems, SKIN_SCOUT_CONFIG.rescanIntervalMs);

scanItems();
