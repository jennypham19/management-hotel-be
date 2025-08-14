const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const taskService = require('../services/task.service');
const ApiError = require('../utils/ApiError');

const createTask = catchAsync(async(req, res) =>{
    const task = await taskService.createTask(req.body);  
    res.status(StatusCodes.CREATED).send({
        success: true,
        message:"Tạo công việc thành công. Vui lòng vào Trang chủ để tạo link cho phòng đã được tạo công việc",
        data: { task }
    })
})
const updateTask = catchAsync(async(req, res) =>{
    const taskId = parseInt(req.params.groupTaskId)
    const task = await taskService.updateTask(taskId,req.body);  
    res.status(StatusCodes.CREATED).send({
        success: true,
        message:"Cập nhật công việc thành công",
        data: { task }
    })
})

const deleteTask = catchAsync(async (req, res) => {
    await taskService.deleteTask(req.params.id);
    res.status(StatusCodes.OK).send({ success: true, message: 'Xóa công việc thành công'})
})

const generateLink = catchAsync(async(req, res) => {
    const { room, id } = req.body;
    if(!id){
        throw new ApiError(StatusCodes.BAD_REQUEST, 'idGroupTask là bắt buộc')
    }
    if(!room){
        throw new ApiError(StatusCodes.BAD_REQUEST, 'room là bắt buộc')
    }

    const link = await taskService.generateLink(id, room);
    res.status(StatusCodes.OK).send({
        success: true,
        message: 'Link trang cho phòng được tạo/ cập nhật thành công.',
        data: link
    })
})

const getListGroupTask = catchAsync(async(req, res) => {
    const page = parseInt(req.query.page);
    const size = parseInt(req.query.size);
    const dateQuery = req.query.dueDate;
    const searchTerm = req.query.searchTerm;
    const status = req.query.status;
    let date;
    if (dateQuery) {
        // Kiểm tra chuỗi hợp lệ theo định dạng YYYY-MM-DD
        const dateRegex  = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex .test(dateQuery)) {
            throw new ApiError(StatusCodes.BAD_REQUEST, "Định dạng ngày không hợp lệ. Vui lòng dùng YYYY-MM-DD.");
        }
        date = dateQuery;
    }
    const result = await taskService.getPaginatedListGroupTask({ page, size, date, searchTerm, status});
    res.status(StatusCodes.OK).send({
        success:true,
        message:"Lấy danh sách công việc thành công",
        data: { result }
    })
})

const getTasksByGroupTask = catchAsync(async(req, res) => {
    const page = parseInt(req.query.page);
    const size = parseInt(req.query.size);
    const groupTaskId = req.query.groupTaskId ? parseInt(req.query.groupTaskId) : '';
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

    const result = await taskService.getPaginatedTasksByGroupTask({ page, size, groupTaskId, date });
    res.status(StatusCodes.OK).send({
        success:true,
        message:"Lấy danh sách công việc thành công",
        data: { result }
    })
})

const getDetailTask = catchAsync(async(req, res) => {
    const id = req.query.id ? parseInt(req.query.id): '';
    const result = await taskService.getDetailTask(id);
    res.status(StatusCodes.OK).send({
        success: true,
        message: "Lấy chi tiết danh sách công việc thành công",
        data: result
    })

})

const getListTaskByGroupTaskAndRoomPerformedStaff = async (req, res, next) => {
    try {
        const roomId = req.query.roomId;
        const dateQuery = req.query.date;
        const page = parseInt(req.query.page) || 0;
        const size = parseInt(req.query.size) || 10; 
        const staffId = parseInt(req.query.staffId);
        const searchTerm = req.query.searchTerm;
        const statusParam  = req.query.is_reported;
        let status;

        if (statusParam !== undefined && statusParam !== null && statusParam !== '') {
        status = Number(statusParam);
        if (Number.isNaN(status)) {
            throw new ApiError(StatusCodes.BAD_REQUEST, "Invalid is_reported value");
        }
        } else {
        status = undefined; // hoặc null tùy logic
        }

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

        const lisTasksData = await taskService.getPaginatedListTaskByGroupTaskAndRoomPerformedStaff({ roomId, date, page, size, staffId, searchTerm, status });

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Lấy danh sách công việc chi tiết trong ngày thành công.",
            data: lisTasksData
        });
    } catch (error) {
        next(error);
    }
};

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

const getTasksAndRoomPerformedStaff = async (req, res, next) => {
    try {
        const staffId = parseInt(req.query.staffId);
        const dateQuery = req.query.date;
        const page = parseInt(req.query.page) || 0;
        const size = parseInt(req.query.size) || 10; 

        let date;
        if(dateQuery){
            // Kiểm tra chuỗi hợp lệ theo định dạng YYYY-MM-DD
            const dateRegex  = /^\d{4}-\d{2}-\d{2}$/;
            if (!dateRegex .test(dateQuery)) {
                throw new ApiError(StatusCodes.BAD_REQUEST, "Định dạng ngày không hợp lệ. Vui lòng dùng YYYY-MM-DD.");
            }
            date = dateQuery;    
        }

        const taskAndRoomPerformedStaff = await taskService.getTaskAndRoomPerformedStaff({ page, size, date, staffId });

        res.status(StatusCodes.OK).json({
            success: true,
            message: "Lấy danh sách công việc chi tiết trong ngày thành công.",
            data: taskAndRoomPerformedStaff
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
    getListGroupTask,
    getRoomProcessSteps,
    getDetailedDailyTasks,
    runRolloverTasks: runRolloverTasksController,
    runDeleteOldTasks: runDeleteOldTasksController,
    updateTaskStatus: updateTaskStatusController,
    getDetailTask,
    getTasksByGroupTask,
    updateTask,
    getListTaskByGroupTaskAndRoomPerformedStaff,
    getTasksAndRoomPerformedStaff,
    generateLink,
    deleteTask
}