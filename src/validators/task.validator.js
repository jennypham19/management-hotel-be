const Joi = require('joi');

const createTask = {
    body: Joi.object({
        title: Joi.string().required(),
        notes: Joi.string().required(),
        quantity: Joi.number().required(),
        order_in_process: Joi.number().required(),
        room_id: Joi.number().required(),
        status: Joi.string().valid('pending', 'in_progress', 'completed', 'cancelled').optional(),
        assigned_by_id: Joi.number().optional(),
        due_date: Joi.date().optional()
    })
};

module.exports = {
    createTask,
};