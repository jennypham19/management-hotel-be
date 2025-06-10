// models/user.js
'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class User extends Model {
    static associate(models) {
      User.hasMany(models.GroupTask, {
        foreignKey: 'assigned_by_id',
        as: 'createdTasks',
      });
      User.hasMany(models.GroupTask, {
        foreignKey: 'assigned_to_id',
        as: 'assignedTasks',
      });
      User.hasMany(models.Report, {
        foreignKey: 'reported_by_id',
        as: 'reports', 
      });
    }
  }
  User.init(
    {
      username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: { notEmpty: true, min: 3 },
      },
      password_hash: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      full_name: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: { notEmpty: true },
      },
      sex:{
        type: DataTypes.STRING,
        allowNull:true,
      },
      date_of_birth:{
        type: DataTypes.DATE,
        allowNull:true,
      },
      position:{
        type: DataTypes.STRING,
        allowNull:true,
      },
      address_work:{
        type: DataTypes.TEXT,
        allowNull:true,
      },
      email:{
        type: DataTypes.STRING,
        allowNull:true,
        unique: true,
      },
      address:{
        type: DataTypes.TEXT,
        allowNull:true,
      },
      role: {
        type: DataTypes.STRING,
        allowNull: false,
        validate: {
          isIn: {
            args: [['manager', 'staff']],
            msg: "Role must be 'manager' or 'staff'",
          },
        },
      },
      avatar_url: DataTypes.STRING, 
      phone_number: {
        type: DataTypes.STRING,
        unique: true, 
        allowNull: true, 
      },
      employee_code: {
        type: DataTypes.STRING,
        unique: true,
      },
    },
    {
      sequelize,
      modelName: 'User',
      tableName: 'Users',
    }
  );
  return User;
};