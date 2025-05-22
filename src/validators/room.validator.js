// src/validators/room.validator.js
const Joi = require('joi');
const { roomStatuses } = require('../config/constants'); // Sẽ tạo file này

const createRoom = {
  body: Joi.object().keys({
    room_number: Joi.string().required(),
    floor: Joi.number().integer().min(0),
    description: Joi.string().allow('', null),
    status: Joi.string().valid(...roomStatuses).default('dirty'),
    // Thêm các trường khác nếu bạn có cho RoomType hoặc các thông tin khác
  }),
};

const getRooms = {
  query: Joi.object().keys({
    status: Joi.string().valid(...roomStatuses),
    floor: Joi.number().integer(),
    sortBy: Joi.string(), // Ví dụ: 'room_number:asc' hoặc 'createdAt:desc'
    limit: Joi.number().integer().min(1),
    page: Joi.number().integer().min(1),
  }),
};

const getRoom = {
  params: Joi.object().keys({
    roomId: Joi.number().integer().required(),
  }),
};

const updateRoom = {
  params: Joi.object().keys({
    roomId: Joi.number().integer().required(),
  }),
  body: Joi.object()
    .keys({
      room_number: Joi.string(),
      floor: Joi.number().integer().min(0),
      description: Joi.string().allow('', null),
      status: Joi.string().valid(...roomStatuses),
    })
    .min(1), // Phải có ít nhất một trường để cập nhật
};

const deleteRoom = {
  params: Joi.object().keys({
    roomId: Joi.number().integer().required(),
  }),
};

module.exports = {
  createRoom,
  getRooms,
  getRoom,
  updateRoom,
  deleteRoom,
};