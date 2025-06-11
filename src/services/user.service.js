const path = require('path');
const fs = require('fs/promises');
const { v4: uuidv4}  = require('uuid');
const ApiError = require('../utils/ApiError');
const { StatusCodes } = require('http-status-codes');
const { User,Room,GroupTask, Sequelize } = require('../../models');
const { STATUS_CODES } = require('http');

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

module.exports = {
    uploadAvatar,
    updateProfile, 
    getUserCreateTaskAttachedRoom
}