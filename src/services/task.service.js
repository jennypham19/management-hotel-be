const { StatusCodes } = require('http-status-codes');
const ApiError = require('../utils/ApiError');
const { Task, Room, Sequelize, Floor } = require('../../models');


const createTask = async(taskBody) => {
    const room = await Room.findByPk(taskBody.room_id);
    if(!room) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại phòng");
    try {
        const task = await Task.create(taskBody);
        const newTask = await Task.findByPk(task.id,{
            include: [
                {
                    model: Room,
                    as: 'room',
                    include: [
                        {
                            model:Floor,
                            as: 'floor'
                        }
                    ]
                }
            ]
        })
        const formattedData = {
            ...newTask.toJSON(),
            roomName: `Phòng ` + newTask?.room?.room_number,
            floorName: newTask?.room?.floor.name
        }

        return formattedData;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Create task is failed "  + error.message)
    }
 
}

const getPaginatedTasks = async({page = 0, limit = 10}) => {
    try {
        const offset = page * limit;
        
        //Đếm tổng số Task
        const totalCount = await Task.count();
        const tasks = await Task.findAll({
            limit,
            offset,
            order:[[ 'createdAt', 'DESC']],
            include: [
                {
                    model: Room,
                    as: 'room',
                    include: [
                        {
                            model:Floor,
                            as: 'floor'
                        }
                    ]
                }
            ]
        });
        const totalPages = Math.ceil(totalCount /limit);
        const formattedData = tasks.map(task => {
            const newTask = task.toJSON();
            return {
                ...newTask,
                roomName: `Phòng ` + task.room.room_number,
                floorName: task.room.floor.name
            }

        })
        return {
            totalCount,
            totalPages,
            currentPage: page,
            pageSize:limit,
            data:formattedData
        }
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Get list tasks is failed"  + error.message)
    }

}


module.exports = {
    createTask,
    getPaginatedTasks
}