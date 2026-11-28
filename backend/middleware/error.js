const { ZodError } = require('zod');
const multer = require('multer');
const { nodeEnv } = require('../config/env');

const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Something went wrong';
  let errors;

  if (err instanceof ZodError) {
    status = 400;
    message = 'Please fix the highlighted fields';
    errors = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  } else if (err.name === 'ValidationError' && err.errors) {
    status = 400;
    message = 'Please fix the highlighted fields';
    errors = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid identifier';
  } else if (err.code === 11000) {
    status = 409;
    message = 'That value is already in use';
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Photo is too large (5 MB max)' : err.message;
  } else if (err.message === 'Not allowed by CORS') {
    status = 403;
  }

  if (status >= 500) console.error(err);
  res.status(status).json({
    message: status >= 500 && nodeEnv === 'production' ? 'Something went wrong' : message,
    ...(errors ? { errors } : {}),
    ...(err.details ? { details: err.details } : {}),
  });
};

module.exports = { notFound, errorHandler };
