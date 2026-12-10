const services = require('../models/serviceModel');
const technicians = require('../models/technicianModel');

exports.listServices = async (req, res) => res.json(await services.findAll(req.query.device_type));
exports.listTechnicians = async (req, res) => res.json(await technicians.findAll(req.query.district));
