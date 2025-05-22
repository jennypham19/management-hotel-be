// models/taskitem.js
'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class TaskItem extends Model {
    static associate(models) {
      TaskItem.belongsTo(models.Task, {
        foreignKey: 'task_id',
        as: 'task',
        allowNull: false,
        onDelete: 'CASCADE', // ON DELETE CASCADE
      });
    }
  }
  TaskItem.init(
    {
      task_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      item_description: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { notEmpty: true },
      },
      status: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'pending',
        validate: {
          isIn: {
            args: [['pending', 'completed']],
            msg: 'Invalid task item status',
          },
        },
      },
      order_index: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: 'Task',
      tableName: 'Tasks',
    }
  );
  return TaskItem;
};