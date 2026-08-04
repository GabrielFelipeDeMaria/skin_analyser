async function load() {
  const { csfloatApiKey, skinScoutCriteria, skinScoutFx } = await chrome.storage.local.get([
    "csfloatApiKey",
    "skinScoutCriteria",
    "skinScoutFx",
  ]);

  if (csfloatApiKey) document.getElementById("apiKey").value = csfloatApiKey;

  const c = skinScoutCriteria || {};
  document.getElementById("minDiscountGood").value = c.minDiscountGoodPct ?? 15;
  document.getElementById("minDiscountNeutral").value = c.minDiscountNeutralPct ?? 5;

  const fx = skinScoutFx || {};
  document.getElementById("coinToBrl").value = fx.coinToBrl ?? "";
  document.getElementById("csfloatCurrency").value = fx.csfloatCurrency ?? "BRL";
}

async function save() {
  const apiKey = document.getElementById("apiKey").value.trim();
  const criteria = {
    minDiscountGoodPct: parseFloat(document.getElementById("minDiscountGood").value),
    minDiscountNeutralPct: parseFloat(document.getElementById("minDiscountNeutral").value),
  };
  const fx = {
    coinToBrl: parseFloat(document.getElementById("coinToBrl").value) || 1,
    csfloatCurrency: document.getElementById("csfloatCurrency").value,
  };

  await chrome.storage.local.set({
    csfloatApiKey: apiKey,
    skinScoutCriteria: criteria,
    skinScoutFx: fx,
  });

  const status = document.getElementById("status");
  status.textContent = "Salvo ✓";
  setTimeout(() => (status.textContent = ""), 1500);
}

document.getElementById("save").addEventListener("click", save);
load();
