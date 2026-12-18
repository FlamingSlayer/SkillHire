const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { apiResponse } = require('../utils/helpers');

const UPLOAD_DIR = path.resolve(__dirname, '../uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif',
  '.pdf', '.zip', '.txt', '.md', '.json', '.csv',
]);

const IMAGE_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif']);

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
  'text/markdown',
  'application/json',
  'text/csv',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(file.mimetype)) {
    const err = new Error('Unsupported file type. Allowed: images (PNG/JPG/WEBP/GIF), PDF, ZIP, TXT, MD, JSON, CSV.');
    err.statusCode = 400;
    return cb(err);
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },
});

const handleUpload = (req, res) => {
  if (!req.file) {
    return apiResponse(res, 400, false, 'Please attach a file under the "file" field.');
  }

  const ext = path.extname(req.file.filename).toLowerCase();
  const isImage = IMAGE_EXTENSIONS.has(ext);
  const url = `/api/uploads/${req.file.filename}`;

  apiResponse(res, 201, true, 'File uploaded successfully', {
    file: {
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      isImage,
      url,
    },
  });
};

const serveUpload = (req, res) => {
  const rawName = req.params.filename || '';
  const safeName = path.basename(rawName);
  if (!safeName || safeName !== rawName || safeName.includes('..')) {
    return apiResponse(res, 400, false, 'Invalid filename');
  }

  const filePath = path.join(UPLOAD_DIR, safeName);
  if (!filePath.startsWith(UPLOAD_DIR) || !fs.existsSync(filePath)) {
    return apiResponse(res, 404, false, 'File not found');
  }

  const ext = path.extname(safeName).toLowerCase();
  res.setHeader('X-Content-Type-Options', 'nosniff');
  if (!IMAGE_EXTENSIONS.has(ext)) {
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}"`);
  }
  res.sendFile(filePath);
};

module.exports = {
  upload,
  handleUpload,
  serveUpload,
};
