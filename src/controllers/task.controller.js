const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const taskService = require('../services/task.service');
const ApiError = require('../utils/ApiError');

const createTask = catchAsync(async(req, res) =>{
    try{
        const task = await taskService.createTask(req.body);
        console.log("Task trả về controller:", task);
        res.status(StatusCodes.CREATED).send({
            success: true,
            message:"Tạo công việc thành công",
            data: {task}
        })
    }catch(error){
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Create task is failed"  + error.message)
    }
})

module.exports = {
    createTask,
}