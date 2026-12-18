const express = require('express');
const router = express.Router();
const {
  getChallenges,
  getChallengeById,
  executeChallenge,
} = require('../controllers/practicalChallenge.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.use(protect);

router.get('/', getChallenges);
router.get('/:id', getChallengeById);
router.post('/:id/execute', authorize('worker', 'admin'), executeChallenge);

module.exports = router;
