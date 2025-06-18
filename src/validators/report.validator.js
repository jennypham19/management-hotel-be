const Joi = require('joi');

const reportTask = {
    body: Joi.object({
        reported_by_id: Joi.string().optional(),
        room_id: Joi.string().optional(),
        task_id: Joi.string().optional(),
        title: Joi.string().optional(),
        description: Joi.string().required(),
        image_url: Joi.string().optional(),
        date_today: Joi.string().optional(),
    })
}

module.exports = {
    reportTask,
}