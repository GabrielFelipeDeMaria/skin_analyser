async function load() {
  const { csfloatApiKey, skinScoutCriteria } = await chrome.storage.local.get([
    "csfloatApiKey",
    "skinScoutCriteria",
  ]);

  if (csfloatApiKey) document.getElementById("apiKey").value = csfloatApiKey;

  const c = skinScoutCriteria || {};
  document.getElementById("minDiscountGood").value = c.minDiscountGoodPct ?? 15;
  document.getElementById("minDiscountNeutral").value = c.minDiscountNeutralPct ?? 5;
  document.getElementById("minLiquidityGood").value = c.minLiquidityGood ?? 5;
  document.getElementById("minLiquidityNeutral").value = c.minLiquidityNeutral ?? 2;
  document.getElementById("maxTradeLock").value = c.maxTradeLockDaysGood ?? 7;
}

async function save() {
  const apiKey = document.getElementById("apiKey").value.trim();
  const criteria = {
    minDiscountGoodPct: parseFloat(document.getElementById("minDiscountGood").value),
    minDiscountNeutralPct: parseFloat(document.getElementById("minDiscountNeutral").value),
    minLiquidityGood: parseFloat(document.getElementById("minLiquidityGood").value),
    minLiquidityNeutral: parseFloat(document.getElementById("minLiquidityNeutral").value),
    maxTradeLockDaysGood: parseFloat(document.getElementById("maxTradeLock").value),
  };

  await chrome.storage.local.set({ csfloatApiKey: apiKey, skinScoutCriteria: criteria });

  const status = document.getElementById("status");
  status.textContent = "Salvo ✓";
  setTimeout(() => (status.textContent = ""), 1500);
}

document.getElementById("save").addEventListener("click", save);
load();
