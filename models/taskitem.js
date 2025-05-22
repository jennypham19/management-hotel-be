'use strict';
const {
  Model
} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class TaskItem extends Model {
    /**
     * Helper method for defining associations.
     * This method is not a part of Sequelize lifecycle.
     * The `models/index` file will call this method automatically.
     */
    static associate(models) {
      // define association here
    }
  }
  TaskItem.init({
    task_id: DataTypes.INTEGER,
    item_description: DataTypes.STRING,
    status: DataTypes.STRING,
    order_index: DataTypes.INTEGER
  }, {
    sequelize,
    modelName: 'TaskItem',
  });
  return TaskItem;
};