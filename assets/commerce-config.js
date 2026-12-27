// Public configuration only. No private API keys, JWT signing keys or admin tokens.
// A single commerce authority is selected per catalog. Leave disabled until
// the Medusa inventory, region and shipping/payment settings have been verified.
window.DERCOLE_COMMERCE_CONFIG = Object.freeze({
  soldOut: Object.freeze(["q1","q2","m1","m2","s1","s2","o1","o2"]),
  provider: "reservation",
  medusa: {
    baseUrl: "",
    publishableKey: "",
    regionId: "",
    salesChannelId: "",
    manualPayments: false,
    stripeTestPublishableKey: "",
    variants: {}
  }
});