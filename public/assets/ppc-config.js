/**
 * Configurable Marketcall / Service Direct Inbound Click-to-Call Routing Table
 * Replace `didE164` / `displayPhone` per affiliate campaign or override via `?did=+1800...&network=Marketcall`
 * Zero outbound dialers or lead-capture phone inputs are used anywhere in this site.
 */
window.RBVIV_PPC_CONFIG = {
  commercial_trucking: {
    network: "Marketcall",
    campaignTag: "mc_fmcsa_fleet_renewal_v2",
    didE164: "+18445550191",
    displayPhone: "1-844-555-0191",
    hours: "Mon–Fri 8:00 AM – 8:00 PM ET • Licensed Commercial Trucking Insurance Desk"
  },
  emergency_hvac: {
    network: "Service Direct",
    campaignTag: "sd_emergency_hvac_v2",
    didE164: "+18445550192",
    displayPhone: "1-844-555-0192",
    hours: "24/7 Live Regional HVAC Dispatch"
  },
  roof_replacement: {
    network: "Marketcall",
    campaignTag: "mc_roof_replacement_v2",
    didE164: "+18445550193",
    displayPhone: "1-844-555-0193",
    hours: "Mon–Sat 7:00 AM – 9:00 PM Local • Storm & Full Replacement Desk"
  },
  emergency_plumbing: {
    network: "Service Direct",
    campaignTag: "sd_commercial_plumbing_v2",
    didE164: "+18445550194",
    displayPhone: "1-844-555-0194",
    hours: "24/7 Emergency Sewer, Water Heater & Commercial Plumbing Dispatch"
  }
};
