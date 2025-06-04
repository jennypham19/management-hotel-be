const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const taskService = require('../services/task.service');
const ApiError = require('../utils/ApiError');

const createTask = catchAsync(async(req, res) =>{
    const task = await taskService.createTask(req.body);  
    res.status(StatusCodes.CREATED).send({
        success: true,
        message:"Tạo công việc thành công",
        data: { task }
    })
})

const getTask = catchAsync(async(req, res) => {
    const page = parseInt(req.query.page);
    const size = parseInt(req.query.size);
    const roomId = req.query.roomId ? parseInt(req.query.roomId) : '';

    const result = await taskService.getPaginatedTasks({ page, size, roomId });
    res.status(StatusCodes.OK).send({
        success:true,
        message:"Lấy danh sách công việc thành công",
        data: { result }
    })
})

const getRoomProcessSteps = async (req, res, next) => {
    try {
        const { roomId } = req.params;
        const dateQuery = req.query.date;
        let date;

        if (dateQuery) {
            const parsedDate = new Date(dateQuery);
            if (isNaN(parsedDate.getTime())) {
                throw new ApiError(StatusCodes.BAD_REQUEST, "Định dạng ngày không hợp lệ. Vui lòng dùng YYYY-MM-DD.");
            }
            date = parsedDate.toISOString().split('T')[0];
        } else {
            date = new Date().toISOString().split('T')[0];
        }

        const processDataForStepper = await taskService.getTasksAsStepsForRoom(roomId, date);

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Lấy các bước quy trình của phòng thành công.",
            data: processDataForStepper
        });
    } catch (error) {
        next(error);
    }
};

const getDetailedDailyTasks = async (req, res, next) => {
    try {
        const { roomId } = req.params;
        const dateQuery = req.query.date;
        const page = parseInt(req.query.page) || 0;
        const size = parseInt(req.query.size) || 1000; 

        let date;
        if (dateQuery) {
            const parsedDate = new Date(dateQuery);
            if (isNaN(parsedDate.getTime())) {
                throw new ApiError(StatusCodes.BAD_REQUEST, "Định dạng ngày không hợp lệ. Vui lòng dùng YYYY-MM-DD.");
            }
            date = parsedDate.toISOString().split('T')[0];
        } else {
            date = new Date().toISOString().split('T')[0];
        }

        const detailedTasksData = await taskService.getDetailedDailyTasksForRoom({ roomId, date, page, size });

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Lấy danh sách công việc chi tiết trong ngày thành công.",
            data: detailedTasksData
        });
    } catch (error) {
        next(error);
    }
};

const runRolloverTasksController = catchAsync(async (req, res) => {
    const today = new Date().toISOString().split('T')[0];
    const result = await taskService.rolloverOrRecreateTasksForToday(today);
    res.status(StatusCodes.OK).send({ success: true, message: `Triggered daily task rollover.`, data: result });
});
const runDeleteOldTasksController = catchAsync(async (req, res) => {
    const result = await taskService.deleteOldTasks(30);
    res.status(StatusCodes.OK).send({ success: true, message: `Triggered old tasks deletion.`, data: result });
});

const updateTaskStatusController = catchAsync(async (req, res) => {
    const { taskId } = req.params;
    // req.body có thể chứa { status: 'new_status' } hoặc { action: 'some_action' }
    const updatedTask = await taskService.updateTaskStatus(parseInt(taskId), req.body);
    res.status(StatusCodes.OK).send({
        success: true,
        message: "Cập nhật trạng thái công việc thành công.",
        data: updatedTask
    });
});

module.exports = {
    createTask,
    getTask,
    getRoomProcessSteps,
    getDetailedDailyTasks,
    runRolloverTasks: runRolloverTasksController,
    runDeleteOldTasks: runDeleteOldTasksController,
    updateTaskStatus: updateTaskStatusController,
}