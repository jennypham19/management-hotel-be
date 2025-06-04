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

const generateLink = async (roomIdToGenerate) => { // Đổi tên tham số để rõ ràng
    // Không cần tìm room trước nếu bạn chỉ cần roomId để tạo link
    // const room = await Room.findByPk(roomIdToGenerate);
    // if(!room) throw new ApiError(StatusCodes.NOT_FOUND, "Không tồn tại phòng");

    try {
        // Tạo link dựa trên roomIdToGenerate (là ID của phòng)
        // Và theo cấu trúc URL của frontend /display-remote/room/:roomId
        const new_link_web = `/display-remote/room/${roomIdToGenerate}`; // <<<< THAY ĐỔI Ở ĐÂY

        const [numberOfAffectedRows] = await Room.update(
            { link_web: new_link_web }, // Dữ liệu cần cập nhật
            {
                where: {
                    id: roomIdToGenerate // Điều kiện cập nhật
                }
            }
        );

        if (numberOfAffectedRows === 0) {
            // Nếu không có dòng nào được cập nhật, có nghĩa là phòng với ID đó không tồn tại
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