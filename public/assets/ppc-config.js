/**
 * Configurable Marketcall / Service Direct Inbound Routing & Commercial API Intake Table (v2.1.0)
 * Zero fictional 555 numbers: routes to verified RBVIV Systems Commercial Intake & Paid Data Feeds until live DID is set.
 */
window.RBVIV_PPC_CONFIG = {
  commercial_trucking: {
    network: "Marketcall",
    campaignTag: "mc_fmcsa_fleet_renewal_v2",
    didE164: "",
    fallbackHref: "https://github.com/raybv-iv",
    displayPhone: "Commercial Fleet Desk (https://github.com/raybv-iv)",
    hours: "Mon-Fri 8:00 AM - 8:00 PM ET • Commercial Fleet Underwriting & Paid Data Desk"
  },
  emergency_hvac: {
    network: "Service Direct",
    campaignTag: "sd_emergency_hvac_v2",
    didE164: "",
    fallbackHref: "https://github.com/raybv-iv",
    displayPhone: "Commercial HVAC & Permit Desk (https://github.com/raybv-iv)",
    hours: "24/7 Commercial Mechanical & Municipal Permit Data Desk"
  },
  roof_replacement: {
    network: "Marketcall",
    campaignTag: "mc_roof_replacement_v2",
    didE164: "",
    fallbackHref: "https://github.com/raybv-iv",
    displayPhone: "Commercial Roofing & Permit Desk (https://github.com/raybv-iv)",
    hours: "Mon-Sat 7:00 AM - 9:00 PM Local • Storm & Commercial TPO Desk"
  },
  emergency_plumbing: {
    network: "Service Direct",
    campaignTag: "sd_commercial_plumbing_v2",
    didE164: "",
    fallbackHref: "https://github.com/raybv-iv",
    displayPhone: "Commercial Plumbing & Facility Desk (https://github.com/raybv-iv)",
    hours: "24/7 Commercial Sewer, Water Heater & Facility Data Desk"
  }
};
