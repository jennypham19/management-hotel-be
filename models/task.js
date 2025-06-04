// models/task.js
'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Task extends Model {
    static associate(models) {
      Task.hasMany(models.TaskItem, {
        foreignKey: 'task_id',
        as: 'taskitem',
      });
      Task.belongsTo(models.Room,{
        foreignKey:'room_id',
        as:'room'
      });
      Task.belongsTo(models.User,{
        foreignKey:'assigned_by_id',
        as:'assignedBy'
      });
      Task.belongsTo(models.User,{
        foreignKey:'assigned_to_id',
        as:'assignedTo'
      });
    }
  }
  Task.init(
    {
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      assigned_to_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      qr_code_identifier: {
        type: DataTypes.STRING,
        unique: true, 
        allowNull:true,
      },
      qr_code_url: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'pending',
        validate: {
          isIn: {
            args: [['pending', 'in_progress', 'completed', 'cancelled']],
            msg: 'Invalid task item status',
          },
        },
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      order_in_process: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      due_date: {
        type: DataTypes.DATEONLY,
        allowNull: true,
      },
      started_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      completed_at: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      sequelize,
      modelName: 'Task',
      tableName: 'Tasks',
    }
  );

  return Task;
};