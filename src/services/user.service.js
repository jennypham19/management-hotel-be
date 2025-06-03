const path = require('path');
const fs = require('fs/promises');
const { v4: uuidv4}  = require('uuid');
const ApiError = require('../utils/ApiError');
const { StatusCodes } = require('http-status-codes');
const { User, Sequelize } = require('../../models');

const AVATAR_DIR = path.join(__dirname, '..','..', 'uploads');

const uploadAvatar = async(file) => {
    console.log("file: ", file);
    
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

module.exports = {
    uploadAvatar,
    updateProfile
}