const { StatusCodes } = require('http-status-codes');
const bcrypt = require('bcryptjs');
const { Room, Floor } = require('../../models');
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

const getListRoom = async () => {
    try {
        const listRooms = await Room.findAll({
            include:[
                {
                    model: Floor,
                    as: 'floor'
                }
            ]
        })
        const rooms = listRooms.map(room => {
            const newRoom = room.toJSON();
            return{
                ...newRoom,
                floorName: room.floor.name,
            }
        })
        return rooms;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, " Get all list room is failed" + error.message);
    }
}

module.exports = {
    getRoomsByFloor,
    getListRoom
};