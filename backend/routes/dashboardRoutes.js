const router = require('express').Router();
const { manager } = require('../controllers/dashboardController');
const { protect, requireRole } = require('../middleware/auth');

router.get('/manager', protect, requireRole('manager'), manager);

module.exports = router;
