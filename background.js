// ==========================================================================
// background.js
// Service worker da extensão. Só existe pra fazer as chamadas à API do
// CSFloat — content scripts rodando dentro da aba da CSGOEmpire são
// bloqueados por CORS (o CSFloat não libera Access-Control-Allow-Origin
// para outras origens). Um background service worker, com host_permissions
// para csfloat.com, ignora essa restrição.
// ==========================================================================

const CSFLOAT_BASE_URL = "https://csfloat.com/api/v1";

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type !== "SKIN_SCOUT_CSFLOAT_FETCH") return false;

  (async () => {
    try {
      const { marketHashName, apiKey } = message.payload;

      const params = new URLSearchParams({
        market_hash_name: marketHashName,
        sort_by: "lowest_price",
        limit: "20",
      });

      const resp = await fetch(`${CSFLOAT_BASE_URL}/listings?${params.toString()}`, {
        headers: { Authorization: apiKey },
      });

      if (!resp.ok) {
        sendResponse({ ok: false, error: `CSFloat API retornou ${resp.status}` });
        return;
      }

      const data = await resp.json();
      sendResponse({ ok: true, data });
    } catch (err) {
      sendResponse({ ok: false, error: err.message });
    }
  })();

  return true; // mantém o canal aberto pra resposta assíncrona
});
