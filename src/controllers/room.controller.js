const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const roomService = require('../services/room.service');

const getRoomsByFloor = catchAsync (async(req, res) => {
    const floorId = parseInt(req.params.floorId);
    if (isNaN(floorId)) {
        return res.status(400).json({statusCode:StatusCodes.NOT_FOUND, success: false, message: 'Invalid floor ID' });
    }
    const rooms = await roomService.getRoomsByFloor(floorId)
    res.status(StatusCodes.OK).send({
        statusCode: StatusCodes.OK,
        success: true,
        message: "List rooms fetched successfully",
        data: rooms
    })
});

const getRooms = catchAsync (async(req, res) => {
    const page = parseInt(req.query.page) || 0;
    const size = parseInt(req.query.size) || 8;
    const rooms = await roomService.getListRoom(page, size);
    res.status(StatusCodes.OK).send({
        statusCode: StatusCodes.OK,
        success: true,
        message: "List rooms fetched successfully",
        data: rooms
    })
})

module.exports = {
    getRoomsByFloor,
    getRooms
};