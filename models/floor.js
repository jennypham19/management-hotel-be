//model/floor.js
'use strict';
const { Model} = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class Floor extends Model{
        static associate(models){
            // Một Floor có nhiều phòng
            Floor.hasMany(models.Task, {
                foreignKey: 'floor_id',
                as: 'room'
            })
        }
    }

    Floor.init(
        {
            floor_number:{
                type: DataTypes.INTEGER,
                allowNull: false,
                unique: true,
                validate:{ notEmpty: true },
            },
            name:{
                type: DataTypes.STRING,
                allowNull: false,
            }
        },
        {
            sequelize,
            modelName:'Floor',
            tableName: "Floors"
        }
    );
    return Floor;
}