// models/room.js
'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Room extends Model {
    static associate(models) {
      // Một Room có thể có nhiều Tasks theo thời gian
      Room.hasMany(models.Task, {
        foreignKey: 'room_id',
        as: 'tasks',
      });
      // Một Room có thể có nhiều Reports
      Room.hasMany(models.Report, {
        foreignKey: 'room_id',
        as: 'reports',
      });
    }
  }
  Room.init(
    {
      room_number: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: { notEmpty: true },
      },
      floor: DataTypes.INTEGER, // Nullable
      description: DataTypes.TEXT, // Nullable
      status: {
        type: DataTypes.STRING, // Hoặc ENUM
        allowNull: false,
        defaultValue: 'dirty',
        validate: {
          isIn: {
            args: [['clean', 'dirty', 'in_progress', 'maintenance']],
            msg: 'Invalid room status',
          },
        },
      },
    },
    {
      sequelize,
      modelName: 'Room',
      tableName: 'Rooms',
    }
  );
  return Room;
};