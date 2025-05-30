const { StatusCodes } = require('http-status-codes');
const { Room, Floor, Sequelize } = require('../../models');
const ApiError = require('../utils/ApiError');

const getRoomsByFloor = async (floorId) => {
    try {
        const rooms = await Room.findAll({
            where: {
                floor_id:floorId
            },
            order:[['room_number', 'ASC']]
        })
        if(!rooms || rooms.length === 0){
            throw new ApiError(StatusCodes.NOT_FOUND, "No room founded by id floor")
        }
        return rooms;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Get all list rooms is failed")
    }
}

const generateLink = async(roomId) => {
    const room = await Room.findByPk(roomId);
    if(!room) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại phòng");
    try{
        const link_web = `/room/${room.room_number}`;
        await Room.update({link_web},{
            where: {
                id: roomId
            }
        });
        const newRoom = await Room.findByPk(roomId,{
            include: [
                {
                    model: Floor,
                    as: 'floor'
                }
            ]
        })
        const formattedData = {
            ...newRoom.toJSON(),
            floorName: newRoom?.floor.name
        }
        return formattedData
    }catch(error){
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Generate Link is failed " + error.message);
    }
}

const getListRoomHasTask = async ({page, size}) => {
    try {
        const offset = page * size;
        const { count, rows: listRooms } = await Room.findAndCountAll({
            limit: size,
            offset,
            where: Sequelize.literal(`EXISTS (SELECT 1 FROM "Tasks" WHERE "Tasks"."room_id" = "Room"."id")`),
            order:[['room_number', 'ASC']],
            include:[
                {
                    model: Floor,
                    as: 'floor'
                },                
                // {
                //     model: Task,
                //     as: 'tasks',
                //     required:true,
                //     attributes: [],
                // },
            ],
        })

        const totalPages = Math.ceil(count/size);
        const rooms = listRooms.map(room => {
            const newRoom = room.toJSON();
            return{
                ...newRoom,
                floorName: room.floor.name,
            }
        })
        return {
            totalCount: count,
            totalPages,
            currentPage: page,
            pageSize: size,
            data: rooms,
        };
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, " Get all list room has task is failed " + error.message);
    }
}

const getListRoom = async ({page, size}) => {
    try {
        const offset = page * size;
        const { count, rows: listRooms } = await Room.findAndCountAll({
            order:[['room_number', 'ASC']],
            include:[
                {
                    model: Floor,
                    as: 'floor'
                },
            ],
            limit: size,
            offset,
        })

        const totalPages = Math.ceil(count/size);
        const rooms = listRooms.map(room => {
            const newRoom = room.toJSON();
            return{
                ...newRoom,
                floorName: room.floor.name,
            }
        })
        return {
            totalCount: count,
            totalPages,
            currentPage: page,
            pageSize: size,
            data: rooms,
        };
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, " Get all list room is failed " + error.message);
    }
}

module.exports = {
    getRoomsByFloor,
    getListRoomHasTask,
    getListRoom,
    generateLink
};