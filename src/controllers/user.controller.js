const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const userService = require('../services/user.service');

const handleUpdateProfile = catchAsync(async(req, res) => {
    
    const userId = req.params.id;
    const file = req.file;
    
    const {
        full_name, sex, date_of_birth, address_work, phone_number, email, address, avatar_url
    } = req.body;

    const updatedUser = await userService.updateProfile(userId, {
        full_name, sex, date_of_birth, address_work, phone_number, email, address, avatar_url
    }, file)
    res.status(StatusCodes.OK).send({
        statusCode: StatusCodes.OK,
        success: true,
        message: "Updated profile is successfully",
        data: updatedUser
    })
})

const getProfileUserCreateTaskAttachedRoom = catchAsync(async(req, res) => {
    const roomId = parseInt(req.query.roomId);
    const result = await userService.getUserCreateTaskAttachedRoom(roomId);
    res.status(StatusCodes.OK).send({
        statusCode: StatusCodes.OK,
        success: true,
        message: "Get information user is successfully",
        data: result
    })
})

const checkOut = catchAsync(async(req, res) => {
    const roomId = parseInt(req.query.roomId);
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
    const result = await userService.checkoutWhenFinishTask(roomId, date);
    res.status(StatusCodes.OK).send({
        success: true,
        message: "Check out is successfully",
        data: result
    })
})

const getUserAttachedGroupTaskAndRoom = catchAsync(async(req, res) => {
    const dateQuery = req.query.dateToday;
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
    const result = await userService.getUserAttachedGroupTask(date);
    res.status(StatusCodes.OK).send({
        success: true,
        message: "Get list user is successfully",
        data: result
    })
})

const getTaskAndRoomAreDoneByStaff = catchAsync(async(req, res) => {
    const staffId = parseInt(req.query.staffId);
    const result = await userService.getRoomAndTaskAreDoneByStaff(staffId);
    res.status(StatusCodes.OK).send({
        success: true,
        message: "Get list user is successfully",
        data: result
    })
})

const getListUser = catchAsync(async(req, res) => {
    const page = parseInt(req.query.page);
    const size = parseInt(req.query.size);
    const users = await userService.getListUser({page, size});
    res.status(StatusCodes.OK).send({
        success: true,
        message: "List users fetched successfully",
        data: users
    })
})

const getTotalRoomAndMinutesDoneByStaff = catchAsync(async(req, res) => {
    const month = parseInt(req.query.month); // eg: 6
    const year = parseInt(req.query.year);   // eg: 2025
    const totalRoomAndMinutes = await userService.getTotalRoomsAndMinutesDoneByStaff({month, year});
    res.status(StatusCodes.OK).send({
        success: true,
        message: "List fetched successfully",
        data: totalRoomAndMinutes
    })
})
module.exports = {
    handleUpdateProfile,
    getProfileUserCreateTaskAttachedRoom,
    checkOut,
    getUserAttachedGroupTaskAndRoom,
    getTaskAndRoomAreDoneByStaff,
    getListUser,
    getTotalRoomAndMinutesDoneByStaff
};