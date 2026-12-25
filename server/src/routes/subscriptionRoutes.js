const express = require('express');
const validateObjectId = require('../middleware/validateObjectId');
const {
  getSubscriptions,
  getSummary,
  getSubscriptionById,
  createSubscription,
  updateSubscription,
  killSubscription,
  deleteSubscription,
} = require('../controllers/subscriptionController');

const router = express.Router();

// Note: /summary must be defined BEFORE /:id so Express doesn't treat "summary" as an ObjectId
router.get('/summary', getSummary);

router.route('/').get(getSubscriptions).post(createSubscription);

router
  .route('/:id')
  .get(validateObjectId, getSubscriptionById)
  .patch(validateObjectId, updateSubscription)
  .delete(validateObjectId, deleteSubscription);

router.patch('/:id/kill', validateObjectId, killSubscription);

module.exports = router;
