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
    const page = parseInt(req.query.page) || 0;
    const size = parseInt(req.query.size) || 10;

    const result = await taskService.getPaginatedTasks({ page, size });
    res.status(StatusCodes.OK).send({
        success:true,
        message:"Lấy danh sách công việc thành công",
        data: { result }
    })
})

module.exports = {
    createTask,
    getTask
}