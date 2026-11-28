const router = require('express').Router();
const c = require('../controllers/attendanceController');
const { protect, requireRole } = require('../middleware/auth');
const { photoUpload } = require('../middleware/upload');
const validate = require('../middleware/validate');
const s = require('../validators/schemas');

router.use(protect);

router.get('/today', requireRole('staff'), c.today);
router.post('/check-in', requireRole('staff'), ...photoUpload, c.checkIn);
router.post('/check-out', requireRole('staff'), ...photoUpload, c.checkOut);
router.get('/hours', validate(s.hoursQuery, 'query'), c.hours);
router.get('/photo/:filename', c.photo);

module.exports = router;
