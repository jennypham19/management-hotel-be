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

const generateLink = catchAsync(async(req, res) => {
    const { roomId } = req.body;
    const link = await roomService.generateLink(roomId);
    res.status(StatusCodes.CREATED).send({
        statusCode: StatusCodes.CREATED,
        success: true,
        message: "Link page by room created successfully",
        data: link,
    })
})

const getRoomsHasTask = catchAsync (async(req, res) => {
    const page = parseInt(req.query.page);
    const size = parseInt(req.query.size);
    const rooms = await roomService.getListRoomHasTask({page, size});
    res.status(StatusCodes.OK).send({
        statusCode: StatusCodes.OK,
        success: true,
        message: "List rooms fetched successfully",
        data: rooms
    })
})

const getListRooms = catchAsync (async(req, res) => {
    const page = parseInt(req.query.page);
    const size = parseInt(req.query.size);
    const rooms = await roomService.getListRoom({page, size});
    res.status(StatusCodes.OK).send({
        statusCode: StatusCodes.OK,
        success: true,
        message: "List rooms fetched successfully",
        data: rooms
    })
})

module.exports = {
    getRoomsByFloor,
    getRoomsHasTask,
    getListRooms,
    generateLink
};