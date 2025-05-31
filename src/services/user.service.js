const path = require('path');
const fs = require('fs/promises');
const { v4: uuidv4}  = require('uuid');
const ApiError = require('../utils/ApiError');
const { StatusCodes } = require('http-status-codes');

const AVATAR_DIR = path.join(__dirname, '..', 'uploads');

const uploadAvatar = async(file) => {
    if(!file) throw ApiError(StatusCodes.NOT_FOUND, "Image is empty");
    const contentType = file.type;
    if(!['image/png', 'image/jpeg', 'image/jpg'].includes(contentType)){
        throw new ApiError(StatusCodes.ACCEPTED, "Only PNG, JPG or JPEG images accepted")
    }

    const ext = path.extname(file.name);
    const fileName = `${uuidv4()}_${file.originalname}`;
    const savePath = path.join(AVATAR_DIR, fileName);

    await fs.mkdir(AVATAR_DIR, { recursive: true});
    await fs.writeFile(savePath, file.buffer);
    return `/uploads/${fileName}`;
}

module.exports = {
    uploadAvatar
}