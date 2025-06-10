// models/room.js
'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Room extends Model {
    static associate(models) {
      // Một Room có 1 GroupTasks theo thời gian
      Room.hasOne(models.GroupTask, {
        foreignKey: 'room_id',
        as: 'groupTaskByRoom',
      });
      // Một Room có thể có nhiều Reports
      Room.hasMany(models.Report, {
        foreignKey: 'room_id',
        as: 'reports',
      });
      Room.belongsTo(models.Floor,{
        foreignKey:'floor_id',
        as:'floor',
      })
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
      floor_id: DataTypes.INTEGER,
      description: DataTypes.TEXT, // Nullable
      status: {
        type: DataTypes.STRING, // Hoặc ENUM
        allowNull: false,
        defaultValue: 'used',
        validate: {
          isIn: {
            args: [['used','clean', 'dirty', 'in_progress', 'maintenance']],
            msg: 'Invalid room status',
          },
        },
      },
      link_web:{
        type: DataTypes.TEXT,
        allowNull:true,
        unique:true
      }
    },
    {
      sequelize,
      modelName: 'Room',
      tableName: 'Rooms',
    }
  );
  return Room;
};