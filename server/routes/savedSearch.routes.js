const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { getSavedSearches, createSavedSearch, deleteSavedSearch } = require('../controllers/savedSearch.controller');

router.use(protect);
router.get('/', getSavedSearches);
router.post('/', createSavedSearch);
router.delete('/:id', deleteSavedSearch);

module.exports = router;
