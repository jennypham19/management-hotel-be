// src/services/auth.service.js
const { StatusCodes } = require('http-status-codes');
const bcrypt = require('bcryptjs');
const { User, Sequelize } = require('../../models'); 
const tokenService = require('./token.service');
const ApiError = require('../utils/ApiError');

const register = async (userBody) => {
    if (await User.findOne({ where: { username: userBody.username } })) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Username already taken');
    }
    // Hash password trước khi tạo user
    const hashedPassword = await bcrypt.hash(userBody.password, 8); 
    const user = await User.create({ ...userBody, password_hash: hashedPassword });
    // Không trả về password_hash
    const userJson = user.toJSON();
    delete userJson.password_hash;
    return userJson;
};

const loginUserWithIdentifierAndPassword = async (identifier, password) => {
    const user = await User.findOne({
        where: {
            [Sequelize.Op.or]: [
                { username: identifier },
                { phone_number: identifier } // Tìm kiếm cả ở cột phone_number
            ]
        }
    });

    if (!user) {
        throw new ApiError(StatusCodes.UNAUTHORIZED, 'Incorrect phone number/username or password');
    }
    if (user.is_active === false) { // Quan trọng: Kiểm tra tài khoản có hoạt động không
        throw new ApiError(StatusCodes.UNAUTHORIZED, 'Your account has been deactivated. Please contact support.');
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordMatch) {
        throw new ApiError(StatusCodes.UNAUTHORIZED, 'Incorrect phone number/username or password');
    }
    return user; // Trả về Sequelize instance
};

// Thêm các service khác: logout, refreshAuth, resetPassword, ...

module.exports = {
    register,
    loginUserWithIdentifierAndPassword,
};