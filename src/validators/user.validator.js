const Joi = require('joi');

const updatedProfile = {
    body: Joi.object({
        full_name: Joi.string().required(),
        sex: Joi.string().required(),
        date_of_birth: Joi.string().required(),
        phone_number: Joi.string().required(),
        address_work: Joi.string().optional(),
        email: Joi.string().optional(),
        address: Joi.string().optional(),
        avatar_url: Joi.string().optional(),
    })
}

module.exports = {
    updatedProfile,
}