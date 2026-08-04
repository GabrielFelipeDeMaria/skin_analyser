// ==========================================================================
// csfloat.js
// Wrapper simples para a API pública do CSFloat.
// Crie sua chave gratuita em https://csfloat.com/api antes de usar.
// A chave fica salva localmente via chrome.storage (definida no popup).
//
// A chamada de rede em si NÃO acontece aqui: content scripts são bloqueados
// por CORS ao chamar fetch() para outra origem (o CSFloat não libera
// Access-Control-Allow-Origin pra csgoempire.com). Por isso repassamos o
// pedido pro background.js via mensagem — ele roda em contexto de extensão
// e ignora CORS graças aos host_permissions do manifest.
// ==========================================================================

// Faixas de wear padrão da Valve. A wear é SEMPRE derivada pelo float — de
// propósito não usamos o texto/campo "wear_name" que vem da CSGOEmpire ou
// do CSFloat, pra evitar qualquer divergência de fronteira/nomenclatura
// entre as duas fontes. Assim os dois lados da comparação usam exatamente
// o mesmo critério.
const WEAR_TIERS = [
  { name: "Factory New", min: 0, max: 0.07 },
  { name: "Minimal Wear", min: 0.07, max: 0.15 },
  { name: "Field-Tested", min: 0.15, max: 0.38 },
  { name: "Well-Worn", min: 0.38, max: 0.45 },
  { name: "Battle-Scarred", min: 0.45, max: 1 },
];

function getWearTier(float) {
  if (float == null) return null;
  return WEAR_TIERS.find((t) => float >= t.min && float < t.max) || WEAR_TIERS[WEAR_TIERS.length - 1];
}

function deriveWearName(float) {
  return getWearTier(float)?.name ?? null;
}

const CSFloatAPI = {
  async getApiKey() {
    const { csfloatApiKey } = await chrome.storage.local.get("csfloatApiKey");
    return csfloatApiKey || null;
  },

  // Busca listagens para estimar preço de mercado. Ajuste o endpoint/params
  // em background.js conforme a documentação oficial atual da API, se ela
  // mudar: https://csfloat.com/api/docs.
  //
  // OBS: a API gratuita do CSFloat só tem anúncios ATIVOS, não histórico de
  // vendas — então não existe "liquidez" de verdade (velocidade de venda)
  // aqui, só uma contagem de quantos anúncios comparáveis existem agora.
  async getMarketData({ marketHashName, floatValue }) {
    const apiKey = await this.getApiKey();
    if (!apiKey) {
      throw new Error("CSFloat API key não configurada. Abra o popup da extensão e salve sua chave.");
    }

    const response = await chrome.runtime.sendMessage({
      type: "SKIN_SCOUT_CSFLOAT_FETCH",
      payload: { marketHashName, apiKey },
    });

    if (!response) {
      throw new Error("Sem resposta do background da extensão (tente recarregar a extensão).");
    }
    if (!response.ok) {
      throw new Error(response.error || "Erro desconhecido ao consultar o CSFloat.");
    }

    const data = response.data;
    const listings = Array.isArray(data) ? data : data.data || [];

    const ourTier = getWearTier(floatValue);
    const ourWear = ourTier?.name ?? null;

    // Range explícito de comparação: do LIMITE INFERIOR da wear (ex: 0.15
    // pra Field-Tested — nunca abaixo disso, senão seria outra wear, tipo
    // Minimal Wear) até o nosso float + uma margem pequena pra cima (ex:
    // item com 0.185 → vai até 0.194 com margem padrão 0.009). Ou seja:
    // "toda a parte da wear que é igual ou MELHOR que a nossa condição,
    // mais uma margem mínima pra não perder comparáveis quase idênticos
    // que ficaram um pouco piores". Nunca ultrapassa pra uma wear melhor
    // nem pior.
    const margin = SKIN_SCOUT_CONFIG?.floatMarginForComparables ?? 0.009;
    const rangeMin = ourTier?.min ?? null;
    const rangeMax = floatValue != null ? floatValue + margin : null;

    const inRange = listings.filter((l) => {
      const f = l.item?.float_value;
      if (f == null) return ourWear == null; // sem float pra conferir: só deixa passar se a gente também não souber a wear
      if (rangeMin != null && f < rangeMin) return false;
      if (rangeMax != null && f > rangeMax) return false;
      return true;
    });

    // Se não achou nada nessa faixa estreita (ex: nosso float já é o pior
    // possível da wear, então não existe "melhor" nem "quase igual" acima
    // dele dentro do teto), cai pro resto da wear inteira em vez de ficar
    // sem dado nenhum.
    const sameWear = listings.filter((l) => deriveWearName(l.item?.float_value) === ourWear || ourWear == null);
    const comparableSet = inRange.length ? inRange : sameWear;

    const prices = comparableSet.map((l) => l.price / 100); // centavos -> unidade
    const marketPrice = prices.length ? Math.min(...prices) : null;

    // Sinal de alerta: existe alguma listagem ativa da MESMA wear com float
    // estritamente MELHOR (menor) que o nosso, sendo vendida mais barata?
    // Se sim, o item do leilão nunca é um bom negócio, não importa o
    // desconto calculado — quem quisesse essa skin compraria a de condição
    // melhor pelo mesmo preço ou menos. Quem decide o que fazer com isso é
    // quem chama getMarketData (compara contra o preço do leilão).
    const strictlyBetter = listings.filter((l) => {
      const f = l.item?.float_value;
      if (f == null || floatValue == null) return false;
      if (rangeMin != null && f < rangeMin) return false; // não conta wear melhor
      return f < floatValue;
    });
    const betterPrices = strictlyBetter.map((l) => l.price / 100);
    const cheapestBetterFloatPrice = betterPrices.length ? Math.min(...betterPrices) : null;

    return {
      marketPrice,
      comparableCount: comparableSet.length,
      rawListingsCount: listings.length,
      cheapestBetterFloatPrice,
    };
  },
};

// Exposto globalmente para content.js
window.SkinScoutCSFloat = CSFloatAPI;
