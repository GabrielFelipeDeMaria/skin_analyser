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
  },

  async getCriteria() {
    const { skinScoutCriteria } = await chrome.storage.local.get("skinScoutCriteria");
    return { ...this.defaultCriteria, ...(skinScoutCriteria || {}) };
  },

  // Recebe preço do leilão e dados de mercado (CSFloat);
  // devolve { label: 'bom'|'neutro'|'ruim', discountPct, estimatedProfit }
  async classify({ auctionPrice, marketPrice }) {
    const c = await this.getCriteria();

    if (marketPrice == null || marketPrice <= 0) {
      return { label: "sem-dados", discountPct: null, estimatedProfit: null };
    }

    const discountPct = ((marketPrice - auctionPrice) / marketPrice) * 100;
    const estimatedProfit = marketPrice - auctionPrice;

    let label = "ruim";
    if (discountPct >= c.minDiscountGoodPct) {
      label = "bom";
    } else if (discountPct >= c.minDiscountNeutralPct) {
      label = "neutro";
    }

    return { label, discountPct, estimatedProfit };
  },
};

window.SkinScoutScoring = SkinScoutScoring;
