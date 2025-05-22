// src/middlewares/validate.js
const Joi = require('joi');
const { StatusCodes } = require('http-status-codes');
const ApiError = require('../utils/ApiError');
const { pick } = require('../utils/pick'); // Sẽ tạo pick.js

const validate = (schema) => (req, res, next) => {
  const validSchema = pick(schema, ['params', 'query', 'body']);
  const objectToValidate = pick(req, Object.keys(validSchema));
  const { value, error } = Joi.compile(validSchema)
    .prefs({ errors: { label: 'key' }, abortEarly: false })
    .validate(objectToValidate);

  if (error) {
    const errorMessage = error.details.map((details) => details.message).join(', ');
    return next(new ApiError(StatusCodes.BAD_REQUEST, errorMessage));
  }
  Object.assign(req, value); // Gán dữ liệu đã validate (và có thể đã được cast) vào req
  return next();
};

module.exports = validate;