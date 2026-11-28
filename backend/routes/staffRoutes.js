const router = require('express').Router();
const c = require('../controllers/staffController');
const { protect, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const s = require('../validators/schemas');

router.use(protect, requireRole('manager'));

router.route('/').get(c.list).post(validate(s.staffCreate), c.create);
router.put('/:id', validate(s.staffUpdate), c.update);
router.patch('/:id/status', validate(s.staffStatus), c.setStatus);
router.post('/:id/reassign', validate(s.staffReassign), c.reassignOpenTasks);

module.exports = router;
