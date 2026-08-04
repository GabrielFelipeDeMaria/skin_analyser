// ==========================================================================
// csfloat.js
// Wrapper simples para a API pública do CSFloat.
// Crie sua chave gratuita em https://csfloat.com/api antes de usar.
// A chave fica salva localmente via chrome.storage (definida no popup).
// ==========================================================================

const CSFloatAPI = {
  baseUrl: "https://csfloat.com/api/v1",

  async getApiKey() {
    const { csfloatApiKey } = await chrome.storage.local.get("csfloatApiKey");
    return csfloatApiKey || null;
  },

  // Busca listagens/histórico para estimar preço de mercado por float e
  // liquidez (contagem de vendas recentes). Ajuste o endpoint/params
  // conforme a documentação oficial atual da API (ela evolui com o tempo:
  // https://csfloat.com/api/docs).
  async getMarketData({ marketHashName, floatValue }) {
    const apiKey = await this.getApiKey();
    if (!apiKey) {
      throw new Error("CSFloat API key não configurada. Abra o popup da extensão e salve sua chave.");
    }

    const params = new URLSearchParams({
      market_hash_name: marketHashName,
      sort_by: "lowest_price",
      limit: "20",
    });

    const resp = await fetch(`${this.baseUrl}/listings?${params.toString()}`, {
      headers: { Authorization: apiKey },
    });

    if (!resp.ok) {
      throw new Error(`CSFloat API retornou ${resp.status}`);
    }

    const data = await resp.json();

    // A CSFloat retorna uma lista de listagens ativas. Usamos isso como
    // proxy de "preço de mercado" (menor preço ativo próximo do float alvo)
    // e "liquidez" (quantidade de listagens ativas naquela faixa de float).
    const listings = Array.isArray(data) ? data : data.data || [];

    const nearFloat = listings.filter((l) => {
      if (floatValue == null || l.item?.float_value == null) return true;
      return Math.abs(l.item.float_value - floatValue) < 0.01;
    });

    const prices = nearFloat.map((l) => l.price / 100); // centavos -> unidade
    const marketPrice = prices.length ? Math.min(...prices) : null;

    return {
      marketPrice,
      liquidityCount: nearFloat.length,
      rawListingsCount: listings.length,
    };
  },
};

// Exposto globalmente para content.js
window.SkinScoutCSFloat = CSFloatAPI;
