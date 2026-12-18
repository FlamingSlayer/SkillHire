const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth.middleware');
const { upload, handleUpload, serveUpload } = require('../controllers/upload.controller');

router.post('/', protect, upload.single('file'), handleUpload);
router.get('/:filename', serveUpload);

module.exports = router;
