const router = require('express').Router();
const c = require('../controllers/pointController');
const { protect, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const s = require('../validators/schemas');

router.use(protect);

router.get('/review', requireRole('manager'), validate(s.reviewQuery, 'query'), c.review);
router.route('/').get(validate(s.pointQuery, 'query'), c.list).post(requireRole('manager'), validate(s.pointCreate), c.create);
router.post('/:id/responses', validate(s.pointResponse), c.respond);
// Intentionally no PUT/PATCH/DELETE: the ledger is append-only.

module.exports = router;
