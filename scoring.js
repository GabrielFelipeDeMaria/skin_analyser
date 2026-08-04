// ==========================================================================
// scoring.js
// Classifica cada item do leilão em "bom" / "neutro" / "ruim" com base nos
// critérios definidos pelo usuário (salvos via popup, com defaults abaixo).
// ==========================================================================

const SkinScoutScoring = {
  defaultCriteria: {
    // Desconto mínimo (%) sobre o preço de mercado para ser considerado "bom"
    minDiscountGoodPct: 15,
    // Desconto mínimo (%) para ser "neutro" (abaixo disso = ruim)
    minDiscountNeutralPct: 5,
    // Liquidez mínima (nº de listagens/vendas próximas) para "bom"
    minLiquidityGood: 5,
    minLiquidityNeutral: 2,
    // Trade lock máximo (dias) aceitável sem penalizar o score
    maxTradeLockDaysGood: 7,
  },

  async getCriteria() {
    const { skinScoutCriteria } = await chrome.storage.local.get("skinScoutCriteria");
    return { ...this.defaultCriteria, ...(skinScoutCriteria || {}) };
  },

  // Recebe preço do leilão, dados de mercado (CSFloat) e trade lock;
  // devolve { label: 'bom'|'neutro'|'ruim', discountPct, estimatedProfit }
  async classify({ auctionPrice, marketPrice, liquidityCount, tradeLockDays }) {
    const c = await this.getCriteria();

    if (marketPrice == null || marketPrice <= 0) {
      return { label: "sem-dados", discountPct: null, estimatedProfit: null };
    }

    const discountPct = ((marketPrice - auctionPrice) / marketPrice) * 100;
    const estimatedProfit = marketPrice - auctionPrice;

    const liquidity = liquidityCount ?? 0;
    const lockOk = tradeLockDays == null || tradeLockDays <= c.maxTradeLockDaysGood;

    let label = "ruim";
    if (discountPct >= c.minDiscountGoodPct && liquidity >= c.minLiquidityGood && lockOk) {
      label = "bom";
    } else if (
      discountPct >= c.minDiscountNeutralPct &&
      liquidity >= c.minLiquidityNeutral
    ) {
      label = "neutro";
    }

    return { label, discountPct, estimatedProfit, liquidity };
  },
};

window.SkinScoutScoring = SkinScoutScoring;
