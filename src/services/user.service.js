const path = require('path');
const fs = require('fs/promises');
const { v4: uuidv4}  = require('uuid');
const ApiError = require('../utils/ApiError');
const { StatusCodes } = require('http-status-codes');
const { User,Room,GroupTask, Sequelize } = require('../../models');
const { STATUS_CODES } = require('http');
const { Op, fn, col, where } = require('sequelize');

const AVATAR_DIR = path.join(__dirname, '..','..', 'uploads');

const uploadAvatar = async(file) => {
    
    if(!file) throw ApiError(StatusCodes.NOT_FOUND, "Image is empty");
    const contentType = file.mimetype;
    if(!['image/png', 'image/jpeg', 'image/jpg'].includes(contentType)){
        throw new ApiError(StatusCodes.ACCEPTED, "Only PNG, JPG or JPEG images accepted")
    }

    // const ext = path.extname(file.name);
    const fileName = `${uuidv4()}_${file.originalname}`;
    const savePath = path.join(AVATAR_DIR, fileName);

    await fs.mkdir(AVATAR_DIR, { recursive: true});
    await fs.writeFile(savePath, file.buffer);
    return `uploads/${fileName}`;
}

const updateProfile = async(userId, profileData, file) => {
    if(file){
        const fileSize = file.size;
        const maxSize = 10 * 1024 * 1024;
        if( fileSize > maxSize){
            throw new ApiError(StatusCodes.BAD_REQUEST, "Image size exceeds 10MB limit")
        }
        const avatarUrl = await uploadAvatar(file);
        profileData.avatar_url = avatarUrl
    }

    try {
        const [updated] = await User.update(profileData, {
            where: { id: userId}
        })  
        if(updated.length === 0) throw new ApiError(StatusCodes.NOT_FOUND, "User not found or nothing updated");
        const updatedUser = await User.findByPk(userId);
        return updatedUser;
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, "Updated profile is faild " + error.message)
    }
}

const getUserCreateTaskAttachedRoom = async(roomId) =>{
    const room = await Room.findByPk(roomId);
    if(!room) throw new ApiError(STATUS_CODES.NOT_FOUND, "Không tồn tại phòng");
    try{
        const userFromDB = await User.findOne({
            include:[{
                model: GroupTask,
                as: 'assignedBy', // alias định nghĩa tring User -> GroupTask
                include: [
                    { 
                        model: Room, 
                        as: 'groupTaskByRoom', // alias định nghĩa tring GroupTask -> Room
                        where:{
                            id: roomId
                        }
                    }
                ]
            }]
        })
        const userInstance = userFromDB.toJSON();
        const formatedUser = {
            id: userInstance.id,
            username: userInstance.username,
            full_name: userInstance.full_name,
            sex: userInstance.sex,
            date_of_birth: userInstance.date_of_birth,
            address_work: userInstance.address_work,
            email: userInstance.email,
            address: userInstance.address,
            role: userInstance.role,
            avatar_url: userInstance.avatar_url,
            phone_number: userInstance.phone_number
        }
        return formatedUser;
    }catch(error){
        throw new ApiError(STATUS_CODES.INTERNAL_SERVER_ERROR, "Lấy thông tin người tạo thất bại "+ error.message);
    }
}

const checkoutWhenFinishTask = async(roomId, date) => {
    const roomInfo = await Room.findByPk(roomId);
    if(!roomInfo){
        throw new ApiError(STATUS_CODES.NOT_FOUND, "Không tồn tại phòng mà bạn muốn tìm");
    }
    try {
        const existingGroupTasks = await GroupTask.findAll({ where: { room_id: roomId, due_date: date } });
        if (existingGroupTasks.length === 0) {
            throw new ApiError(404, "Không có GroupTask nào cho phòng này");
        }

        const [affectedRows] = await GroupTask.update(
            { is_checkout: 1},
            { where: 
                {
                    room_id: roomId,
                    due_date: date,
                    is_checkout: {
                        [Op.not]: 1
                    }
                },
            }
        );

        if (affectedRows === 0) {
            throw new ApiError(STATUS_CODES.NOT_FOUND, "Không có dòng nào được cập nhật, có thể phòng chưa có GroupTask.");
        }
        const updatedGroupTasks = await GroupTask.findOne({
            where:{
                room_id: roomId,
                due_date: date,
                is_checkout: 1
            }
        });
        return updatedGroupTasks;
    } catch (error) {
        throw new ApiError(STATUS_CODES.INTERNAL_SERVER_ERROR, "Chấm công thất bại "+ error.message);
    }
}
const getUserAttachedGroupTask = async(date) => {
    try {
        const userFromDB = await User.findAll({
            include: [
                {
                    model: GroupTask,
                    as: 'assignedTo',
                    where:{
                        due_date: date
                    },
                    include: [
                        { model: Room, as: 'groupTaskByRoom'}
                    ]
                }
            ]
        })
        const formatedUser = userFromDB.map(user => {
            const newUser = user.toJSON();
            const roomMap = new Map();
            newUser.assignedTo.forEach((task) => {
                const roomId = task.room_id;
                const isCheckout = task.is_checkout;
                const start = task.started_at ? new Date(task.started_at) : null;
                const end = task.completed_at ? new Date(task.completed_at) : null;
                const duration = start && end ? Math.round((end - start) / 60000) : 0;
                if(!roomMap.has(roomId)){
                    roomMap.set(roomId,{
                        roomId,
                        isCheckout,
                        ...(duration > 0 && { totalMinutes: duration})
                    });
                }else{
                    const existing = roomMap.get(roomId);
                    existing.isCheckout ||= isCheckout;
                    if (duration > 0) {
                        existing.totalMinutes = (existing.totalMinutes || 0) + duration;
                    }
                    roomMap.set(roomId, existing);
                }
            })
            return {
                id: newUser.id,
                fullName: newUser.full_name,
                records: Array.from(roomMap.values())
            }
        })
        return formatedUser
    } catch (error) {
        throw new ApiError(STATUS_CODES.INTERNAL_SERVER_ERROR, "Lấy danh sách thất bại "+ error.message);
    }
}

const getRoomAndTaskAreDoneByStaff = async(staffId) => {
    try {
        const taskFromDB = await GroupTask.findAll({
            where: {
                completed_at: {
                [Op.ne]: null, // chỉ lấy task đã hoàn thành
                },
            },
            include: [
                {
                    model: User,
                    as: 'assignedTo',
                    where:{
                        id: staffId
                    }
                },
                {
                    model: Room,
                    as: 'groupTaskByRoom'
                }
            ]
        })

        //Map dữ liệu theo từng ngày
        const dateByDate = new Map();
        for (const task of taskFromDB){
            const taskJson  = task.toJSON();
            const date = taskJson.due_date;
            if(!dateByDate.has(date)){
                dateByDate.set(date, new Map());
            }
            const room = taskJson.groupTaskByRoom;
            if(!room || taskJson.is_checkout !== 1) continue;
            const roomId  = room.id;
            const roomNumber  = room.room_number;
            const isCheckout = taskJson.is_checkout;
            const start = task.started_at ? new Date(task.started_at) : null;
            const end = task.completed_at ? new Date(task.completed_at) : null;
            const duration = start && end ? Math.round((end - start) / 60000) : 0;  
            const roomMap = dateByDate.get(date);
            if(!roomMap.has(roomId)){
                roomMap.set(roomId,{
                    id: roomId,
                    room_number: roomNumber,
                    isCheckout,
                    ...(duration > 0 && { totalMinutes: duration})
                });
            }else{
                const existing = roomMap.get(roomId);
                existing.isCheckout ||= isCheckout;
                existing.totalMinutes += duration > 0 ? duration : 0;
                roomMap.set(roomId, existing);

                    
            } 
            
        }
        const formatedTask = Array.from(dateByDate.entries()).map(([date, roomMap]) => ({
            date,
            rooms: Array.from(roomMap.values()).map((room) => ({
                id: room.id,
                room_number: room.room_number,
                isCheckout: room.isCheckout,
                total: `${room.totalMinutes || 0} phút`,
            }))
        }))
        return formatedTask
    } catch (error) {
        throw new ApiError(STATUS_CODES.INTERNAL_SERVER_ERROR, "Lấy danh sách thất bại "+ error.message);
    }
}

const getTotalRoomsAndMinutesDoneByStaff = async({ month, year }) => {
    try {
        const userFromDB = await User.findAll({
            include: [
                {
                    model: GroupTask,
                    as: 'assignedTo',
                    where: {
                        [Op.and]: [
                            where(fn('date_part', 'month', col('assignedTo.due_date')), month),
                            where(fn('date_part', 'year', col('assignedTo.due_date')), year),
                            {
                                completed_at: {
                                    [Op.ne]: null
                                }
                            }
                        ]
                    },
                    include: [
                        { model: Room, as: 'groupTaskByRoom'}
                    ]
                }
            ]
        });
        // Xử lý dữ liệu để tạo cleaningStats
        const cleaningStats = userFromDB.map(user => {
            const stats = {};
            user.assignedTo.forEach(task => {
                const date = task.due_date;
                const start = task.started_at ? new Date(task.started_at) : null;
                const end = task.completed_at ? new Date(task.completed_at) : null;
                const duration = start && end ? Math.round((end - start) / 60000) : 0; 
                if(!stats[date]){
                    stats[date] = {
                        date,
                        roomCount: 0,
                        totalMinutes: 0,
                    }
                }
                stats[date].roomCount += 1;
                stats[date].totalMinutes += duration || 0;
            })

            return {
                staffId: user.id,
                stats 
            }
        });
        
        return cleaningStats;

    } catch (error) {
        throw new ApiError(STATUS_CODES.INTERNAL_SERVER_ERROR, "Lấy danh sách thất bại " + error.message);
    }
}

const getListUser = async({ page, size}) => {
    try {
        const offset = page * size;
        const { count, rows: listUsers } = await User.findAndCountAll({
            order:[[ 'id', 'ASC']],
            where:{
                role: 'staff',
            },
            limit: size,
            offset,
        })
        const totalPages = Math.ceil(count/size);
        return {
            totalCount: count,
            totalPages,
            currentPage: page,
            pageSize: size,
            data: listUsers,
        }
    } catch (error) {
        throw new ApiError(StatusCodes.INTERNAL_SERVER_ERROR, " Get all list users is failed " + error.message);
    }
}

module.exports = {
    uploadAvatar,
    updateProfile, 
    getUserCreateTaskAttachedRoom,
    checkoutWhenFinishTask,
    getUserAttachedGroupTask,
    getRoomAndTaskAreDoneByStaff,
    getListUser,
    getTotalRoomsAndMinutesDoneByStaff
}