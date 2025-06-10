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

  const logout = catchAsync(async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(StatusCodes.BAD_REQUEST).send({ success: false, message: 'Refresh token is required' });
    }
    await authService.logout(refreshToken);
    res.status(StatusCodes.OK).send({ success: true, message: 'Logout successful' });
  });

  const getMe = catchAsync(async (req, res) => {
    res.status(StatusCodes.OK).send({
      statusCode: StatusCodes.OK,
      success: true,
      message: "User profile fetched successfully",
      data: req.user
    });
  });

const refreshTokens = catchAsync(async (req, res) => {
  const { refreshToken } = req.body; // Lấy refreshToken từ body
  // Validator Joi sẽ kiểm tra sự tồn tại của refreshToken
  console.log("refreshToken: ",refreshToken);
  

  const newTokens = await authService.refreshAuthTokens(refreshToken);

  res.status(StatusCodes.OK).send({
    success: true,
    message: 'Tokens refreshed successfully',
    data: newTokens, // Trả về cặp access token mới và refresh token mới
  });
});

module.exports = {
  register,
  registerWithPhoneNumber,
  login,
  getMe,
  logout,
  refreshTokens,
};