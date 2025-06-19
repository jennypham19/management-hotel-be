const { StatusCodes } = require('http-status-codes');
const { Room, Floor, Sequelize, GroupTask, User } = require('../../models');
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

const generateLink = async (roomIdToGenerate) => { 

    try {
        const new_link_web = `/room/${roomIdToGenerate}`;

        const [numberOfAffectedRows] = await Room.update(
            { link_web: new_link_web }, 
            {
                where: {
                    id: roomIdToGenerate 
                }
            }
        );

        if (numberOfAffectedRows === 0) {
            throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy phòng để tạo link.");
        }

        // Lấy lại thông tin phòng đã cập nhật để trả về
        const updatedRoom = await Room.findByPk(roomIdToGenerate, {
            include: [
                {
                    model: Floor,
                    as: 'floor'
                }
            ]
        });

        if (!updatedRoom) { // Kiểm tra lại phòng có tồn tại sau khi update không (dù ít khả năng)
             throw new ApiError(StatusCodes.NOT_FOUND, "Không tìm thấy phòng sau khi tạo link.");
        }

        const plainRoom = updatedRoom.toJSON();
        const formattedData = {
            ...plainRoom,
            floorName: plainRoom.floor ? plainRoom.floor.name : 'N/A'
        };
        return formattedData;

    } catch (error) {
        if (error instanceof ApiError) throw error;
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Tạo Link thất bại: " + error.message);
    }
};

const getListRoomHasTask = async ({page, size, date}) => {
    try {
        const offset = page * size;
        const { count, rows: listRooms } = await Room.findAndCountAll({
            limit: size,
            offset,
            where: Sequelize.literal(`EXISTS (SELECT 1 FROM "GroupTasks" WHERE "GroupTasks"."room_id" = "Room"."id")`),
            order:[['room_number', 'ASC']],
            include:[
                {
                    model: Floor,
                    as: 'floor'
                },                
                {
                    model: GroupTask,
                    where:{
                        due_date: date
                    },
                    as: 'groupTaskByRoom',
                    include:[{ model: User, as: 'assignedTo'}]
                },
            ],
        })

        const totalPages = Math.ceil(count/size);
        const rooms = listRooms.map(room => {
            const newRoom = room.toJSON();
            if(room.groupTaskByRoom.assignedTo?.id){
                return{
                    ...newRoom,
                    floorName: room.floor.name,
                    taskName: room.groupTaskByRoom.name,
                    due_date: room.groupTaskByRoom.due_date,
                    started_at: room.groupTaskByRoom.started_at,
                    completed_at: room.groupTaskByRoom.completed_at,
                    statusTask: room.groupTaskByRoom.status,
                    idGroupTask: room.groupTaskByRoom.id,
                    staffName: room.groupTaskByRoom.assignedTo.full_name,
                    avatarUrlStaff: room.groupTaskByRoom.assignedTo.avatar_url,
                    floor:undefined,
                    groupTaskByRoom: undefined
                }
            }
            return {
                ...newRoom,
                    floorName: room.floor.name,
                    taskName: room.groupTaskByRoom.name,
                    due_date: room.groupTaskByRoom.due_date,
                    started_at: room.groupTaskByRoom.started_at,
                    completed_at: room.groupTaskByRoom.completed_at,
                    statusTask: room.groupTaskByRoom.status,
                    idGroupTask: room.groupTaskByRoom.id,
                    floor:undefined,
                    groupTaskByRoom: undefined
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