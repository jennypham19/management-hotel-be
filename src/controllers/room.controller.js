const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const roomService = require('../services/room.service');
const ApiError = require('../utils/ApiError');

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
    if (!roomId) {
        throw new ApiError(StatusCodes.BAD_REQUEST, "roomId là bắt buộc.");
    }
    const roomWithLink = await roomService.generateLink(roomId); 
    res.status(StatusCodes.OK).send({
        success: true,
        message: "Link trang cho phòng được tạo/cập nhật thành công.",
        data: roomWithLink,
    });
})

const getRoomsHasTask = catchAsync (async(req, res) => {
    const page = parseInt(req.query.page);
    const size = parseInt(req.query.size);
    const dateQuery = req.query.dueDate;
    let date;
    if (dateQuery) {
        // Kiểm tra chuỗi hợp lệ theo định dạng YYYY-MM-DD
        const dateRegex  = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex .test(dateQuery)) {
            throw new ApiError(StatusCodes.BAD_REQUEST, "Định dạng ngày không hợp lệ. Vui lòng dùng YYYY-MM-DD.");
        }
            date = dateQuery;
    } else {
            date = new Date().toISOString().split('T')[0];
    }
    const rooms = await roomService.getListRoomHasTask({page, size, date});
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