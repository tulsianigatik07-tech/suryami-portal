const EXCHANGE_RATE_USD_TO_AED = 3.67;
const EXCHANGE_RATE_AED_TO_USD = 1 / EXCHANGE_RATE_USD_TO_AED;

function aedToUsd(amountAED) {
  return Math.round(amountAED * EXCHANGE_RATE_AED_TO_USD * 100) / 100;
}

function usdToAed(amountUSD) {
  return Math.round(amountUSD * EXCHANGE_RATE_USD_TO_AED * 100) / 100;
}

const DEFAULT_EXCHANGE_RATE = 3.67;
const SUPPORTED_CURRENCIES = ["AED", "USD"];

module.exports = {
  EXCHANGE_RATE_AED_TO_USD,
  EXCHANGE_RATE_USD_TO_AED,
  aedToUsd,
  usdToAed,
  DEFAULT_EXCHANGE_RATE,
  SUPPORTED_CURRENCIES,
};
