// src/services/auth.service.js
const { StatusCodes } = require('http-status-codes');
const bcrypt = require('bcryptjs');
const { User, Sequelize } = require('../../models'); 
const tokenService = require('./token.service');
const ApiError = require('../utils/ApiError');

const register = async (userBody) => {
    const roleToRegister = userBody.role || 'staff';
    if (await User.findOne({ where: { username: userBody.username } })) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Tên đăng nhập đã được sử dụng');
    }

    if (userBody.phone_number && (await User.findOne({ where: { phone_number: userBody.phone_number } }))) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Số điện thoại đã được sử dụng');
    }
    const hashedPassword = await bcrypt.hash(userBody.password, 8);
      const user = await User.create({
        ...userBody,
        role: roleToRegister,
        password_hash: hashedPassword
    });
    const userJson = user.toJSON();
    delete userJson.password_hash;
    return userJson;
};


const registerWithPhoneNumber = async (userBody) => {
    const { phone_number, password } = userBody;
    const clientFullName = userBody.fullName;
    const defaultRole = 'staff'; 

    if (!clientFullName) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Họ và tên (fullName) là bắt buộc.');
    }
    if (!phone_number) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Số điện thoại là bắt buộc.');
    }
    if (!password) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Mật khẩu là bắt buộc.');
    }
    if (await User.findOne({ where: { phone_number } })) {
        throw new ApiError(StatusCodes.BAD_REQUEST, 'Số điện thoại đã được sử dụng');
    }

    const generatedUsername = `user_${phone_number}`;
    if (await User.findOne({ where: { username: generatedUsername } })) {
        throw new ApiError(StatusCodes.CONFLICT, 'Không thể tạo tên đăng nhập duy nhất. Vui lòng thử lại hoặc liên hệ hỗ trợ.');
    }

    const hashedPassword = await bcrypt.hash(password, 8);
    const user = await User.create({
        username: generatedUsername,
        password_hash: hashedPassword,
        full_name: clientFullName,
        role: defaultRole,
        phone_number,
    });

    const userJson = user.toJSON();
    delete userJson.password_hash;
    return userJson;
};

const loginUserWithIdentifierAndPassword = async (identifier, password) => {
    const user = await User.findOne({
        where: {
            [Sequelize.Op.or]: [
                { username: identifier },
                { phone_number: identifier }
            ]
        }
    });

    if (!user) {
        throw new ApiError(StatusCodes.UNAUTHORIZED, 'Incorrect phone number/username or password');
    }
    if (user.is_active === false) {
        throw new ApiError(StatusCodes.UNAUTHORIZED, 'Your account has been deactivated. Please contact support.');
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordMatch) {
        throw new ApiError(StatusCodes.UNAUTHORIZED, 'Incorrect phone number/username or password');
    }
    return user;
};

module.exports = {
    register,
    registerWithPhoneNumber,
    loginUserWithIdentifierAndPassword,
};