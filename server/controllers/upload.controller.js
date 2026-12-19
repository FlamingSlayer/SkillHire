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

const hasValidMagicBytes = (filePath, ext) => {
  const fd = fs.openSync(filePath, 'r');
  try {
    const header = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, header, 0, 12, 0);
    if (bytesRead === 0) return false;

    if (ext === '.png') {
      return bytesRead >= 8 && header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    }
    if (ext === '.jpg' || ext === '.jpeg') {
      return bytesRead >= 3 && header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    }
    if (ext === '.gif') {
      const sig = header.subarray(0, 6).toString('ascii');
      return sig === 'GIF87a' || sig === 'GIF89a';
    }
    if (ext === '.webp') {
      return bytesRead >= 12
        && header.subarray(0, 4).toString('ascii') === 'RIFF'
        && header.subarray(8, 12).toString('ascii') === 'WEBP';
    }
    if (ext === '.pdf') {
      return bytesRead >= 5 && header.subarray(0, 5).toString('ascii') === '%PDF-';
    }
    if (ext === '.zip') {
      return bytesRead >= 4 && header[0] === 0x50 && header[1] === 0x4b
        && (header[2] === 0x03 || header[2] === 0x05 || header[2] === 0x07);
    }
    // Text-based formats (.txt, .md, .json, .csv) cannot carry binary NUL bytes
    return !header.subarray(0, bytesRead).includes(0x00);
  } finally {
    fs.closeSync(fd);
  }
};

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
    fileSize: 10 * 1024 * 1024,
    files: 1,
  },
});

const handleUpload = (req, res) => {
  if (!req.file) {
    return apiResponse(res, 400, false, 'Please attach a file under the "file" field.');
  }

  const ext = path.extname(req.file.filename).toLowerCase();
  if (!hasValidMagicBytes(req.file.path, ext)) {
    fs.unlink(req.file.path, () => {});
    return apiResponse(res, 400, false, 'File content does not match its declared extension.');
  }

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

  const filePath = path.resolve(UPLOAD_DIR, safeName);
  if (!filePath.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(filePath)) {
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
