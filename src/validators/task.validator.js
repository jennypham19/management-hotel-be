const Joi = require('joi');

const createTask = {
    body: Joi.object({
        title: Joi.string().required(),
        notes: Joi.string().required(),
        quantity: Joi.string().required(),
        floor_id: Joi.string().required(),
        room_id: Joi.string().required()
    })
};

module.exports = {
    createTask,
};