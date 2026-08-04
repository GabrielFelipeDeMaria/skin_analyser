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

function buildMarketHashName(itemEl) {
  const type = text(itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.type));
  const name = text(itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.name));
  const quality = text(itemEl.querySelector(SKIN_SCOUT_CONFIG.fields.quality));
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
  if (result.estimatedProfit != null) {
    detail = `Lucro est.: ${result.estimatedProfit.toFixed(2)} (${result.discountPct.toFixed(1)}% abaixo do mercado)`;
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
  const marketHashName = buildMarketHashName(itemEl);

  if (auctionPrice == null || !marketHashName) {
    itemEl.dataset.skinScoutProcessed = "skip-no-data";
    return;
  }

  let result;
  try {
    const cacheKey = `${marketHashName}|${floatValue}`;
    let marketData = cache.get(cacheKey);
    if (!marketData) {
      marketData = await window.SkinScoutCSFloat.getMarketData({
        marketHashName,
        floatValue,
      });
      cache.set(cacheKey, marketData);
    }

    result = await window.SkinScoutScoring.classify({
      auctionPrice,
      marketPrice: marketData.marketPrice,
      liquidityCount: marketData.liquidityCount,
      tradeLockDays: null, // não disponível no DOM, ver config.js
    });
  } catch (err) {
    console.warn("[Skin Scout] CSFloat indisponível, usando só desconto do site:", err.message);
    // Fallback: usa o desconto que a própria CSGOEmpire já mostra
    result = {
      label: siteDiscountPct >= 15 ? "bom" : siteDiscountPct >= 5 ? "neutro" : "ruim",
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
