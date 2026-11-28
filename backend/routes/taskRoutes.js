const router = require('express').Router();
const c = require('../controllers/taskController');
const { protect, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const s = require('../validators/schemas');

router.use(protect);

router.get('/my/plan', requireRole('staff'), c.myPlan);
router.route('/').get(validate(s.taskQuery, 'query'), c.list).post(requireRole('manager'), validate(s.taskCreate), c.create);
router
  .route('/:id')
  .get(c.get)
  .put(requireRole('manager'), validate(s.taskUpdate), c.update)
  .delete(requireRole('manager'), c.remove);
router.patch('/:id/status', requireRole('staff'), validate(s.taskStatus), c.updateStatus);

module.exports = router;
