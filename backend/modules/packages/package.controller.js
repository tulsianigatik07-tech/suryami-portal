const packageService = require('./package.service');

async function listPackages(req, res) {
  try {
    const packages = await packageService.listActivePackages();
    return res.status(200).json(packages);
  } catch (err) {
    console.error('listPackages error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch packages' });
  }
}

module.exports = { listPackages };
