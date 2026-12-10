const reports = require('../models/reportModel');

exports.revenue = async (req, res) => res.json(await reports.revenue());
exports.topCustomers = async (req, res) => res.json(await reports.topCustomers());
exports.unusedServices = async (req, res) => res.json(await reports.unusedServices());
