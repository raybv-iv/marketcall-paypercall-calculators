const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../public/assets/engine.js");

test("FMCSA Commercial Trucking 49 CFR 387.9 minimums, new-venture surcharge & 60-day checklist", () => {
  const est = E.calculateCommercialTrucking({
    powerUnits: 3,
    truckStatedValueUsd: 95000,
    cargoClass: "general_dry_van",
    authorityAge: "established_3plus",
    radius: "long_haul",
    mvrTier: "clean",
    region: "southeast"
  });
  const newVenture = E.calculateCommercialTrucking({
    powerUnits: 3,
    truckStatedValueUsd: 95000,
    cargoClass: "general_dry_van",
    authorityAge: "new_venture",
    radius: "long_haul",
    mvrTier: "clean",
    region: "southeast"
  });

  assert.equal(est.cargo.fmcsaMinLiabilityUsd, 750000);
  assert.ok(newVenture.medianPerTruckAnnualUsd > est.medianPerTruckAnnualUsd);
  assert.equal(est.renewalChecklist.length, 5);
  assert.equal(est.ppcSlot.tcpaMode, "INBOUND_CLICK_TO_CALL_ONLY");
  assert.match(est.ppcSlot.telHref, /^https:\/\/github\.com\/raybv\-iv/);

  const hazmat = E.calculateCommercialTrucking({ cargoClass: "hazmat_bulk", powerUnits: 1 });
  assert.equal(hazmat.cargo.fmcsaMinLiabilityUsd, 5000000);
});

test("Regional multipliers & emergency HVAC, roof replacement, and plumbing estimators", () => {
  const seHvac = E.calculateHomeAndCommercialService({
    serviceVertical: "emergency_hvac",
    region: "southeast",
    scaleUnit: 3.5,
    materialOrTier: "standard",
    isEmergencyAfterHours: false
  });
  const wcHvac = E.calculateHomeAndCommercialService({
    serviceVertical: "emergency_hvac",
    region: "west_coast",
    scaleUnit: 3.5,
    materialOrTier: "standard",
    isEmergencyAfterHours: true
  });
  assert.ok(wcHvac.medianEstimateUsd > seHvac.medianEstimateUsd);

  const roof = E.calculateHomeAndCommercialService({
    serviceVertical: "roof_replacement",
    region: "midwest",
    scaleUnit: 25,
    materialOrTier: "premium",
    isEmergencyAfterHours: false
  });
  assert.ok(roof.medianEstimateUsd > 18000);
  assert.equal(roof.ppcSlot.network, "Marketcall");

  const plumbing = E.calculateHomeAndCommercialService({
    serviceVertical: "emergency_plumbing",
    region: "northeast",
    scaleUnit: 10,
    materialOrTier: "premium",
    isEmergencyAfterHours: true
  });
  assert.equal(plumbing.ppcSlot.network, "Service Direct");
  assert.match(plumbing.ppcSlot.telHref, /^https:\/\/github\.com\/raybv\-iv/);
});

test("Dynamic Marketcall / Service Direct DID override sanitizes tel: URI", () => {
  const slot = E.resolveInboundPpcSlot("commercial_trucking", {
    commercial_trucking: { network: "Marketcall", didE164: "+1 (800) 999-8877", displayPhone: "1-800-999-8877" }
  });
  assert.equal(slot.telHref, "tel:+18009998877");
});
