const Notification = require('../models/Notification');

const notify = (userId, data) => Notification.create({ user: userId, ...data });

module.exports = { notify };
