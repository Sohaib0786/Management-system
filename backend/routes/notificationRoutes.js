const router = require('express').Router();
const c = require('../controllers/notificationController');
const { protect, requireRole } = require('../middleware/auth');

router.use(protect);

router.get('/', c.list);
router.post('/read-all', c.markAllRead);
router.patch('/:id/read', c.markRead);
router.post('/:id/ack', requireRole('staff'), c.acknowledge);

module.exports = router;
