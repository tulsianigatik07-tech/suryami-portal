const refundService = require('./refund.service');
const {
  listRefundsQuerySchema,
  approveRefundSchema,
  rejectRefundSchema,
} = require('./refund.validation');

async function listRefunds(req, res) {
  try {
    const { error, value } = listRefundsQuerySchema.validate(req.query);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await refundService.listRefundRequests(value);
    return res.status(200).json(result);
  } catch (err) {
    console.error('listRefunds error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch refund requests' });
  }
}

async function getRefund(req, res) {
  try {
    const refund = await refundService.getRefundRequestById(req.params.id);
    return res.status(200).json({ refund });
  } catch (err) {
    console.error('getRefund error:', err.message);
    if (err.message === 'Refund request not found') {
      return res.status(404).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to fetch refund request' });
  }
}

async function approveRefund(req, res) {
  try {
    const { error, value } = approveRefundSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await refundService.approveRefund(
      req.params.id,
      req.user.userId,
      value
    );

    return res.status(200).json({
      message: 'Refund approved and wallet credited.',
      refund: result.refund,
      booking: result.booking,
      wallet: { balance: result.wallet.balance },
      transaction: result.transaction,
    });
  } catch (err) {
    console.error('approveRefund error:', err.message);
    if (err.message === 'Refund request not found' || err.message === 'Agent wallet not found') {
      return res.status(404).json({ error: err.message });
    }
    if (err.message.includes('Cannot approve') || err.message.includes('cannot be negative')) {
      return res.status(409).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to approve refund' });
  }
}

async function rejectRefund(req, res) {
  try {
    const { error, value } = rejectRefundSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await refundService.rejectRefund(
      req.params.id,
      req.user.userId,
      value
    );

    return res.status(200).json({
      message: 'Refund rejected. Booking marked cancelled, no wallet credit.',
      refund: result.refund,
      booking: result.booking,
    });
  } catch (err) {
    console.error('rejectRefund error:', err.message);
    if (err.message === 'Refund request not found') {
      return res.status(404).json({ error: err.message });
    }
    if (err.message.includes('Cannot reject')) {
      return res.status(409).json({ error: err.message });
    }
    return res.status(500).json({ error: 'Failed to reject refund' });
  }
}

module.exports = {
  listRefunds,
  getRefund,
  approveRefund,
  rejectRefund,
};
