/**
 * Marketcall & Service Direct Inbound Pay-Per-Call Estimator Engine v2.0.0
 *
 * Compliance Mandate:
 *  - 100% Consumer-Initiated Inbound Click-to-Call (`tel:` links only).
 *  - Zero outbound lead forms, zero phone-number capture inputs, zero auto-dialer/SMS TCPA exposure.
 *  - Supports dynamic Marketcall / Service Direct / Ringba DNI routing numbers per vertical & region.
 *
 * Verticals:
 *  1. FMCSA Motor Carrier Authority (49 CFR § 387.9) & Commercial Fleet Insurance Renewal + 60-Day Cliff Checklist
 *  2. Regional Emergency HVAC Repair & Full SEER2 Replacement Estimator
 *  3. Regional Steep-Slope & Commercial Flat-Roof Replacement Estimator
 *  4. Regional 24/7 Emergency & Commercial Plumbing Dispatch Estimator
 *
 * Author: RBVIV Systems <290066404+raybv-iv@users.noreply.github.com>
 * Contact: https://github.com/raybv-iv
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.PayPerCallEngine = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const REGIONAL_MULTIPLIERS = {
    southeast: { code: "southeast", label: "Southeast (FL, GA, SC, NC, TN, AL)", factor: 0.94, truckingTortFactor: 1.18 },
    northeast: { code: "northeast", label: "Northeast (NY, NJ, PA, MA, CT)", factor: 1.22, truckingTortFactor: 1.24 },
    midwest: { code: "midwest", label: "Midwest (OH, IL, MI, IN, WI, MN)", factor: 0.98, truckingTortFactor: 0.92 },
    southwest: { code: "southwest", label: "Southwest & Texas (TX, AZ, NV, CO, OK)", factor: 1.04, truckingTortFactor: 1.12 },
    west_coast: { code: "west_coast", label: "West Coast (CA, WA, OR)", factor: 1.28, truckingTortFactor: 1.22 }
  };

  const DEFAULT_PPC_SLOTS = {
    commercial_trucking: {
      network: "Marketcall",
      campaignTag: "mc_fmcsa_fleet_inbound",
      didE164: "",
      displayPhone: "https://github.com/raybv-iv",
      hours: "Mon–Fri 8:00 AM – 8:00 PM ET (Licensed Commercial Trucking Desk)",
      qualifiers: "100% consumer-initiated inbound call • Active or pending USDOT/MC authority • Zero outbound callbacks"
    },
    emergency_hvac: {
      network: "Service Direct",
      campaignTag: "sd_hvac_emergency_24x7",
      didE164: "",
      displayPhone: "https://github.com/raybv-iv",
      hours: "24/7 Live Local HVAC Dispatch",
      qualifiers: "100% consumer-initiated inbound call • Homeowner or commercial facility manager • Free phone estimate"
    },
    roof_replacement: {
      network: "Marketcall",
      campaignTag: "mc_roof_storm_replacement",
      didE164: "",
      displayPhone: "https://github.com/raybv-iv",
      hours: "Mon–Sat 7:00 AM – 9:00 PM Local (Licensed Roofing Estimators)",
      qualifiers: "100% consumer-initiated inbound call • Full replacement or storm-damage inspection"
    },
    emergency_plumbing: {
      network: "Service Direct",
      campaignTag: "sd_plumbing_commercial_emergency",
      didE164: "",
      displayPhone: "https://github.com/raybv-iv",
      hours: "24/7 Emergency Plumbing & Sewer Dispatch",
      qualifiers: "100% consumer-initiated inbound call • Burst pipe, main sewer, water heater, or commercial backflow"
    }
  };

  const FMCSA_CARGO_PROFILES = {
    general_dry_van: {
      label: "General Freight — Dry Van (>10,001 lbs GVWR)",
      fmcsaMinLiabilityUsd: 750000,
      brokerStandardLiabilityUsd: 1000000,
      cfrCitation: "49 CFR § 387.9(1)",
      baseAnnualPerTruckUsd: 11800
    },
    reefer_refrigerated: {
      label: "Refrigerated / Reefer Freight (Reefer Breakdown Endorsement)",
      fmcsaMinLiabilityUsd: 750000,
      brokerStandardLiabilityUsd: 1000000,
      cfrCitation: "49 CFR § 387.9(1)",
      baseAnnualPerTruckUsd: 13400
    },
    auto_hauler_oil: {
      label: "Motor Vehicles / Auto Hauler or Oil Transport",
      fmcsaMinLiabilityUsd: 1000000,
      brokerStandardLiabilityUsd: 1000000,
      cfrCitation: "49 CFR § 387.9(2)",
      baseAnnualPerTruckUsd: 15600
    },
    hazmat_bulk: {
      label: "Hazardous Materials (Bulk Hazmat Hopper/Tank)",
      fmcsaMinLiabilityUsd: 5000000,
      brokerStandardLiabilityUsd: 5000000,
      cfrCitation: "49 CFR § 387.9(3)",
      baseAnnualPerTruckUsd: 24500
    },
    light_box_truck: {
      label: "Light Box Truck / Sprinter (<10,001 lbs Non-Hazmat)",
      fmcsaMinLiabilityUsd: 300000,
      brokerStandardLiabilityUsd: 1000000,
      cfrCitation: "49 CFR § 387.303(b)(1)",
      baseAnnualPerTruckUsd: 7600
    }
  };

  const RENEWAL_CLIFF_60DAY_CHECKLIST = [
    { dayMark: "T-60 Days", milestone: "Request 3–5 Year Currently Valued Loss Runs & IFTA Quarterly Mileage Logs", impact: "Prevents incumbent carrier hold-up; loss runs must be dated within 60 days of bind." },
    { dayMark: "T-45 Days", milestone: "Submit Complete Acord 125/127/129 Applications Before Market Blocking", impact: "Commercial trucking MGAs lock USDOT submissions on first-in-door basis (12–18% spread savings)." },
    { dayMark: "T-30 Days", milestone: "Audit FMCSA SMS / CSA BASIC Scores, ELD Malfunctions & Driver MVRs", impact: "Challenge erroneous roadside inspections via DataQs before final underwriter pricing tier lock." },
    { dayMark: "T-14 Days", milestone: "Compare Quote Binders, Down-Payment Terms (15%–25%) & Verify BMC-91X / MCS-90", impact: "Confirm electronic FMCSA BMC-91X liability filing so authority never enters pending-revocation." },
    { dayMark: "T-0 Renewal", milestone: "Bind Zero-Lapse Coverage & Distribute Updated Cab Cards + Broker COIs", impact: "Avoids continuous-coverage lapse penalty (+25% to +40% reinstatement surcharge)." }
  ];

  function resolveInboundPpcSlot(verticalKey, customOverrides) {
    const base = DEFAULT_PPC_SLOTS[verticalKey] || DEFAULT_PPC_SLOTS.commercial_trucking;
    const ov = (customOverrides && customOverrides[verticalKey]) || {};
    const didE164 = String(ov.didE164 || base.didE164).replace(/[^+\d]/g, "");
    return {
      vertical: verticalKey,
      network: ov.network || base.network,
      campaignTag: ov.campaignTag || base.campaignTag,
      didE164,
      telHref: (didE164 && !/555\d{4}$/.test(didE164)) ? `tel:${didE164}` : `https://github.com/raybv-iv`,
      displayPhone: ov.displayPhone || base.displayPhone,
      hours: ov.hours || base.hours,
      qualifiers: base.qualifiers,
      tcpaMode: "INBOUND_CLICK_TO_CALL_ONLY"
    };
  }

  function calculateCommercialTrucking(input) {
    const powerUnits = Math.max(1, Math.round(Number(input.powerUnits) || 3));
    const truckStatedValueUsd = Math.max(10000, Number(input.truckStatedValueUsd) || 95000);
    const authorityAge = input.authorityAge || "established_3plus"; // new_venture | mid_1to3 | established_3plus
    const radius = input.radius || "long_haul"; // local | regional | long_haul
    const mvrTier = input.mvrTier || "clean"; // clean | minor | adverse
    const region = REGIONAL_MULTIPLIERS[input.region] || REGIONAL_MULTIPLIERS.southeast;
    const cargo = FMCSA_CARGO_PROFILES[input.cargoClass] || FMCSA_CARGO_PROFILES.general_dry_van;

    const authorityFactor =
      authorityAge === "new_venture" ? 1.42 : authorityAge === "mid_1to3" ? 1.15 : 1.0;
    const radiusFactor =
      radius === "local" ? 0.84 : radius === "regional" ? 0.96 : 1.12;
    const mvrFactor =
      mvrTier === "clean" ? 0.95 : mvrTier === "minor" ? 1.14 : 1.38;
    const fleetDiscountFactor =
      powerUnits >= 20 ? 0.82 : powerUnits >= 10 ? 0.88 : powerUnits >= 4 ? 0.94 : 1.0;

    // Primary Liability + Motor Truck Cargo ($100k) + General Liability
    const baseLiabilityAndCargoPerTruck =
      cargo.baseAnnualPerTruckUsd *
      authorityFactor *
      radiusFactor *
      mvrFactor *
      fleetDiscountFactor *
      region.truckingTortFactor;

    // Physical Damage (~3.8% of stated truck value adjusted for MVR/authority)
    const physicalDamagePerTruck =
      truckStatedValueUsd * 0.038 * (authorityAge === "new_venture" ? 1.15 : 1.0) * (mvrTier === "adverse" ? 1.2 : 1.0);

    const medianPerTruckAnnualUsd = Math.round(baseLiabilityAndCargoPerTruck + physicalDamagePerTruck);
    const lowPerTruckAnnualUsd = Math.round(medianPerTruckAnnualUsd * 0.88);
    const highPerTruckAnnualUsd = Math.round(medianPerTruckAnnualUsd * 1.16);

    const fleetAnnualMedianUsd = medianPerTruckAnnualUsd * powerUnits;
    const downPayment20PctUsd = Math.round(fleetAnnualMedianUsd * 0.20);
    const tenMonthlyInstallmentsUsd = Math.round((fleetAnnualMedianUsd - downPayment20PctUsd) / 10);

    return {
      powerUnits,
      cargo,
      region,
      authorityAge,
      radius,
      mvrTier,
      lowPerTruckAnnualUsd,
      medianPerTruckAnnualUsd,
      highPerTruckAnnualUsd,
      fleetAnnualLowUsd: lowPerTruckAnnualUsd * powerUnits,
      fleetAnnualMedianUsd,
      fleetAnnualHighUsd: highPerTruckAnnualUsd * powerUnits,
      downPayment20PctUsd,
      tenMonthlyInstallmentsUsd,
      renewalChecklist: RENEWAL_CLIFF_60DAY_CHECKLIST,
      ppcSlot: resolveInboundPpcSlot("commercial_trucking", input.ppcOverrides)
    };
  }

  function calculateHomeAndCommercialService(input) {
    const serviceVertical = input.serviceVertical || "emergency_hvac";
    const region = REGIONAL_MULTIPLIERS[input.region] || REGIONAL_MULTIPLIERS.southeast;
    const isEmergencyAfterHours = Boolean(input.isEmergencyAfterHours);
    const scaleUnit = Math.max(1, Number(input.scaleUnit) || 3); // Tons (HVAC), Squares (Roofing, e.g. 24), or Fixtures/10-ft (Plumbing)
    const materialOrTier = input.materialOrTier || "standard"; // repair | standard | premium

    let lowUsd = 0;
    let highUsd = 0;
    let scopeSummary = "";

    if (serviceVertical === "emergency_hvac") {
      const tons = Math.min(15, Math.max(1.5, scaleUnit));
      if (materialOrTier === "repair") {
        const dispatch = isEmergencyAfterHours ? 225 : 95;
        lowUsd = (320 + tons * 65 + dispatch) * region.factor;
        highUsd = (780 + tons * 120 + dispatch) * region.factor;
        scopeSummary = `${tons}-Ton HVAC Diagnostic & Component Repair (${isEmergencyAfterHours ? "24/7 After-Hours Dispatch" : "Standard Hours"})`;
      } else {
        const perTonBase = materialOrTier === "premium" ? 2650 : 1950;
        const rush = isEmergencyAfterHours ? 450 : 0;
        lowUsd = (tons * perTonBase * 0.9 + rush) * region.factor;
        highUsd = (tons * perTonBase * 1.18 + rush) * region.factor;
        scopeSummary = `${tons}-Ton Full SEER2 ${materialOrTier === "premium" ? "Variable-Speed Heat Pump" : "Central AC / Split System"} Replacement`;
      }
    } else if (serviceVertical === "roof_replacement") {
      const squares = Math.min(150, Math.max(8, scaleUnit)); // 1 square = 100 sq ft
      const perSquare =
        materialOrTier === "premium"
          ? 890 // Standing-Seam Metal
          : materialOrTier === "commercial_tpo"
          ? 740 // Commercial TPO/EPDM membrane
          : 495; // Architectural Asphalt Shingle
      const tarpingFee = isEmergencyAfterHours ? 480 : 0;
      lowUsd = (squares * perSquare * 0.9 + tarpingFee) * region.factor;
      highUsd = (squares * perSquare * 1.18 + tarpingFee) * region.factor;
      scopeSummary = `${squares} Squares (${squares * 100} sq ft) Tear-Off & Roof Replacement (${materialOrTier.replace("_", " ").toUpperCase()})`;
    } else {
      // emergency_plumbing
      const units = Math.min(100, Math.max(1, scaleUnit));
      const baseJob =
        materialOrTier === "premium"
          ? 3600 + units * 145 // Trenchless Sewer CIPP / Commercial RPZ Backflow
          : materialOrTier === "standard"
          ? 1650 + units * 95 // Commercial / Tankless Water Heater or Slab Leak
          : 380 + units * 65; // Burst Pipe / Main Drain Hydro-Jetting
      const afterHours = isEmergencyAfterHours ? 245 : 0;
      lowUsd = (baseJob * 0.88 + afterHours) * region.factor;
      highUsd = (baseJob * 1.2 + afterHours) * region.factor;
      scopeSummary = `Emergency / Commercial Plumbing (${units} scale units, ${isEmergencyAfterHours ? "2-Hr Priority Dispatch" : "Standard Dispatch"})`;
    }

    const medianUsd = Math.round((lowUsd + highUsd) / 2);

    return {
      serviceVertical,
      region,
      isEmergencyAfterHours,
      scopeSummary,
      lowEstimateUsd: Math.round(lowUsd),
      medianEstimateUsd: medianUsd,
      highEstimateUsd: Math.round(highUsd),
      ppcSlot: resolveInboundPpcSlot(serviceVertical, input.ppcOverrides)
    };
  }

  return {
    REGIONAL_MULTIPLIERS,
    DEFAULT_PPC_SLOTS,
    FMCSA_CARGO_PROFILES,
    RENEWAL_CLIFF_60DAY_CHECKLIST,
    resolveInboundPpcSlot,
    calculateCommercialTrucking,
    calculateHomeAndCommercialService
  };
});
