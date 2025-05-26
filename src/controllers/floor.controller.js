const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const floorService = require('../services/floor.service');

const getAllFloor = catchAsync (async(req, res) => {
    const floors = await floorService.getAllFloor()
    res.status(StatusCodes.OK).send({
        statusCode: StatusCodes.OK,
        success: true,
        message: "List floor fetched successfully",
        data: floors
    })
});

module.exports = {
    getAllFloor,
};