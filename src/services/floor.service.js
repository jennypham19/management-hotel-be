const { StatusCodes } = require('http-status-codes');
const bcrypt = require('bcryptjs');
const { Floor } = require('../../models');
const ApiError = require('../utils/ApiError');

const getAllFloor = async () => {
    try {
        const floors = await Floor.findAll({
            order:[['floor_number', 'ASC']]
        })
        return floors;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Get all list floor is failed")
    }
}

module.exports = {
    getAllFloor,
};