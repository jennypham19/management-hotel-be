// src/controllers/auth.controller.js
const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const authService = require('../services/auth.service');
const tokenService = require('../services/token.service');

const register = catchAsync(async (req, res) => {
  const user = await authService.register(req.body);
  res.status(StatusCodes.CREATED).send({
    success: true,
    message: 'Đăng ký tài khoản thành công. Vui lòng đăng nhập.',
    data: { user },
  });
});

const registerWithPhoneNumber = catchAsync(async (req, res) => {
  const user = await authService.registerWithPhoneNumber(req.body);
  res.status(StatusCodes.CREATED).send({
    success: true,
    message: 'Đăng ký bằng số điện thoại thành công. Vui lòng đăng nhập.',
    data: { user },
  });
});

const login = catchAsync(async (req, res) => {
    const { identifier, password } = req.body;
    const userInstance = await authService.loginUserWithIdentifierAndPassword(identifier, password);

    const tokens = await tokenService.generateAuthTokens(userInstance);

    const userJson = userInstance.toJSON();
    delete userJson.password_hash;

    res.status(StatusCodes.OK).send({
      success: true,
      message: 'Login successful',
      data: { user: userJson, tokens },
    });
  });


const getMe = catchAsync(async (req, res) => {
  // req.user được gán bởi middleware protect
  res.send(req.user);
});

// Thêm các controller khác: logout, refreshTokens, ...

module.exports = {
  register,
  registerWithPhoneNumber,
  login,
  getMe,
};