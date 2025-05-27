const { StatusCodes } = require('http-status-codes');
const ApiError = require('../utils/ApiError');
const { Task, Room, Sequelize } = require('../../models');

const createTask = async(taskBody) => {
    const room = await Room.findByPk(taskBody.room_id);
    if(!room) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại phòng");

    const task = await Task.create(taskBody,{ returning: false });

    const taskWithRoom = await Task.findOne({
        where: {id: task.id},
        include:[{
            model: Room,
            as: 'room',
            attributes: ['id', 'room_number', 'floor_id']
        }]
    })
    if (!taskWithRoom) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Không tìm thấy task vừa tạo");
      }
    return taskWithRoom;
}

module.exports = {
    createTask,
}