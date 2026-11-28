const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');
const { uploadDir } = require('../config/env');

fs.mkdirSync(uploadDir, { recursive: true });

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) =>
      cb(null, `${req.user._id}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${EXT[file.mimetype]}`),
  }),
  fileFilter: (req, file, cb) =>
    EXT[file.mimetype] ? cb(null, true) : cb(new ApiError(400, 'Only JPEG, PNG or WebP photos are allowed')),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

// The declared mimetype comes from the client, so also confirm the file's magic bytes.
const isImage = (buf) =>
  (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) || // JPEG
  buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) || // PNG
  (buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP'); // WebP

const verifyImage = (req, res, next) => {
  if (!req.file) return next();
  const fd = fs.openSync(req.file.path, 'r');
  const head = Buffer.alloc(12);
  fs.readSync(fd, head, 0, 12, 0);
  fs.closeSync(fd);
  if (isImage(head)) return next();
  fs.unlink(req.file.path, () => {});
  return next(new ApiError(400, 'That file is not a valid image'));
};

const discardUpload = (req) => {
  if (req.file) fs.unlink(req.file.path, () => {});
};

module.exports = { photoUpload: [upload.single("photo"), verifyImage], discardUpload };
