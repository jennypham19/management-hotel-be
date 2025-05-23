// models/token.model.js
'use strict';
const { Model } = require('sequelize');
const { tokenTypes } = require('../src/config/tokens'); // Đường dẫn đúng

module.exports = (sequelize, DataTypes) => {
  class Token extends Model {
    static associate(models) {
      Token.belongsTo(models.User, {
        foreignKey: 'user_id', // Phải khớp với cột trong DB
        as: 'user',
      });
    }
  }
  Token.init(
    {
      token: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      user_id: { // Tên trường trong model
        type: DataTypes.INTEGER,
        allowNull: false,
        // Không cần 'references' ở đây nếu đã định nghĩa trong associate và migration
      },
      type: {
        type: DataTypes.ENUM(tokenTypes.REFRESH, tokenTypes.RESET_PASSWORD, tokenTypes.VERIFY_EMAIL),
        allowNull: false,
      },
      expires: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      blacklisted: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      sequelize,
      modelName: 'Token',
      tableName: 'Tokens', // Tên bảng trong DB
    }
  );
  return Token;
};