const ApiError = require('../utils/ApiError');
const userService = require('../services/user.service');
const { Task, Report, Sequelize } = require('../../models');
const { StatusCodes } = require('http-status-codes');

const sendReport = async(reportData, file) => {
    const task = await Task.findByPk(reportData.task_id)
    if(!task) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại công việc");
    
    if(file){
        const fileSize = file.size;
        const maxSize = 10 * 1024 * 1024;
        if(fileSize > maxSize){
            throw new ApiError(StatusCodes.BAD_REQUEST,"Image size exceeds 10MB limit")
        }
        const imageUrl = await userService.uploadAvatar(file);
        reportData.image_url = imageUrl;
    }

    try {
        const created = await Report.create(reportData);
        await task.update({ is_reported: 1}) 
        const updatedTask = await Task.findByPk(task.id);
        return updatedTask;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Send report is failed "+ error.message)
    }
}

module.exports = {
    sendReport,
}