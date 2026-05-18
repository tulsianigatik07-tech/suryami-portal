const walletService = require('./wallet.service');
const { topupSchema } = require('./wallet.validation');

async function getWallet(req, res) {
  try {
    const wallet = await walletService.getWallet(req.user.userId);
    return res.status(200).json(wallet);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

async function topupMock(req, res) {
  try {
    const { error, value } = topupSchema.validate(req.body);
    if (error) {
      return res.status(400).json({ error: error.details[0].message });
    }

    const result = await walletService.topupMock(req.user.userId, value.amount);
    return res.status(200).json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

module.exports = { getWallet, topupMock };