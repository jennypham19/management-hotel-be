const Joi = require('joi');

const createTask = {
    body: Joi.object({
        name: Joi.string().required(),
        notes: Joi.string().required(),
        quantity: Joi.number().required(),
        room_id: Joi.number().required(),
        status: Joi.string().valid('pending', 'in_progress', 'completed', 'cancelled').optional(),
        assigned_by_id: Joi.number().optional(),
        due_date: Joi.date().optional(),
        groupTask: Joi.array().optional(),
    })
};

module.exports = {
    createTask,
};