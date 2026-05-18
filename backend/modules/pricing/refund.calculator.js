/**
 * Calculate refund based on time before pickup.
 *
 * Rules (per spec section 9):
 *   > 24 hours    → 100%
 *   12 to 24 hrs  → 75%
 *   6 to 12 hrs   → 50%
 *   < 6 hours     → 0%
 *
 * @param {Date} pickupDate - scheduled pickup time
 * @param {number} totalPrice - booking total
 * @returns {{ refundPercent, refundAmount, hoursRemaining, tier }}
 */
function calculateRefund(pickupDate, totalPrice) {
    const now = new Date();
    const pickup = new Date(pickupDate);
    const hoursRemaining = (pickup - now) / (1000 * 60 * 60);
  
    let refundPercent;
    let tier;
  
    if (hoursRemaining > 24) {
      refundPercent = 100;
      tier = 'FULL_REFUND';
    } else if (hoursRemaining >= 12) {
      refundPercent = 75;
      tier = 'PARTIAL_75';
    } else if (hoursRemaining >= 6) {
      refundPercent = 50;
      tier = 'PARTIAL_50';
    } else {
      refundPercent = 0;
      tier = 'NO_REFUND';
    }
  
    const total = parseFloat(totalPrice);
    const refundAmount = Math.round((total * refundPercent / 100) * 100) / 100;
  
    return {
      refundPercent,
      refundAmount,
      hoursRemaining: Math.round(hoursRemaining * 100) / 100,
      tier,
    };
  }
  
  /**
   * Check if a service complaint is within the 24h reporting window.
   * @param {Date} pickupDate - scheduled pickup time
   * @returns {boolean} true if within 24h, false if expired
   */
  function isWithinComplaintWindow(pickupDate) {
    const now = new Date();
    const pickup = new Date(pickupDate);
    const hoursSincePickup = (now - pickup) / (1000 * 60 * 60);
    return hoursSincePickup >= 0 && hoursSincePickup <= 24;
  }
  
  module.exports = { calculateRefund, isWithinComplaintWindow };