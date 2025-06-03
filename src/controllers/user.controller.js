const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const userService = require('../services/user.service');

const handleUpdateProfile = catchAsync(async(req, res) => {
    
    const userId = req.params.id;
    const file = req.file;
    
    const {
        full_name, sex, date_of_birth, address_work, phone_number, email, address, avatar_url
    } = req.body;

    const updatedUser = await userService.updateProfile(userId, {
        full_name, sex, date_of_birth, address_work, phone_number, email, address, avatar_url
    }, file)
    res.status(StatusCodes.OK).send({
        statusCode: StatusCodes.OK,
        success: true,
        message: "Updated profile is successfully",
        data: updatedUser
    })
})

module.exports = {
    handleUpdateProfile
};