// models/report.js
'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Report extends Model {
    static associate(models) {
      console.log('[DEBUG Report.associate] typeof models.User:', typeof models.User);
      console.log('[DEBUG Report.associate] typeof models.Room:', typeof models.Room);
      console.log('[DEBUG Report.associate] typeof models.Task:', typeof models.Task);
      Report.belongsTo(models.User, {
        foreignKey: 'reported_by_id',
        as: 'reporter', // Người báo cáo
        allowNull: false,
      });
      Report.belongsTo(models.Room, {
        foreignKey: 'room_id',
        as: 'room', // Phòng liên quan (có thể null)
      });
      Report.belongsTo(models.Task, {
        foreignKey: 'task_id',
        as: 'task', // Task liên quan (có thể null)
      });
    }
  }
  Report.init(
    {
      reported_by_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      room_id: DataTypes.INTEGER, // Nullable
      task_id: DataTypes.INTEGER, // Nullable
      title: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { notEmpty: true },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: { notEmpty: true },
      },
      image_url: DataTypes.STRING, // Nullable
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'new',
        validate: {
          isIn: {
            args: [['new', 'seen', 'resolved']],
            msg: 'Invalid report status',
          },
        },
      },
      date_today:{
        type: DataTypes.DATEONLY,
        allowNull: false,
      }
    },
    {
      sequelize,
      modelName: 'Report',
      tableName: 'Reports',
    }
  );
  return Report;
};