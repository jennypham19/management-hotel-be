const Joi = require('joi');

const createTask = {
    body: Joi.object({
        name: Joi.string().required(),
        notes: Joi.string().required(),
        quantity: Joi.number().required(),
        room: Joi.string().required(),
        floor: Joi.string().required(),
        status: Joi.string().valid('pending', 'in_progress', 'completed', 'cancelled').optional(),
        assigned_by_id: Joi.number().optional(),
        due_date: Joi.date().optional(),
        groupTask: Joi.array().optional(),
    })
};

const updateTask = {
  body: Joi.object({
    group_task_id: Joi.number().optional(),
    id: Joi.number().required(),
    name: Joi.string().required(),
    notes: Joi.string().required(),
    quantity: Joi.number().required(),
    status: Joi.string().valid('pending', 'in_progress', 'completed', 'cancelled').optional(),
    due_date: Joi.date().optional(),
    assigned_by_id: Joi.number().optional(),
    groupTask: Joi.array().items(
      Joi.object({
        title: Joi.string().required(),
        order_in_process: Joi.number().required(),
        status: Joi.string().valid('pending', 'in_progress', 'completed', 'cancelled').required(),
        due_date: Joi.date().optional(),
        group_task_id: Joi.number().optional()
      }).unknown(true) // 👈 Cho phép các field như id, group_task_id, ...
    ).optional()
  }).unknown(true) // 👈 Cho phép field như groupTaskByRoom, roomName, ...
};

const deleteTask = {
  params: Joi.object().keys({
    id: Joi.number().integer().required()
  })
}

module.exports = {
    createTask,
    updateTask,
    deleteTask
};