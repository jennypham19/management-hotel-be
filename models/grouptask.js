'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
    class GroupTask extends Model {
        static associate(models) {
            GroupTask.hasMany(models.Task, {
                foreignKey: 'group_task_id',
                as: 'groupTask'
            })
            // GroupTask.belongsTo(models.Room,{
            //     foreignKey:'room_id',
            //     as:'groupTaskByRoom'
            // });
            GroupTask.belongsTo(models.User,{
                foreignKey:'assigned_by_id',
                as:'assignedBy'
            });
            GroupTask.belongsTo(models.User,{
                foreignKey:'assigned_to_id',
                as:'assignedTo'
            });
        }
    }
    GroupTask.init(
        {
            assigned_by_id: {
                type: DataTypes.INTEGER,
                allowNull:false,
            },
            assigned_to_id: {
                type: DataTypes.INTEGER,
                allowNull:true,
            },
            name: {
                type: DataTypes.STRING,
                allowNull:false,
            },
            quantity: {
                type: DataTypes.INTEGER,
                allowNull:false,
            },
            notes: {
                type: DataTypes.TEXT,
                allowNull:false,
            },
            qr_code_url: {
                type: DataTypes.STRING,
                allowNull:true,
            },
            status: {
                type: DataTypes.STRING,
                allowNull:false,
                defaultValue: 'pending',
                validate:{
                    isIn: {
                        args: [[ 'pending', 'in_progress', 'completed', 'cancelled']],
                        msg: 'Invalid task item status'
                    }
                }
            },
            due_date: {
                type: DataTypes.DATEONLY,
                allowNull:false,
            },
            started_at: {
                type: DataTypes.DATE,
                allowNull:true,
            },
            completed_at: {
                type: DataTypes.DATE,
                allowNull:true,
            },
            is_checkout: {
                type: DataTypes.INTEGER,
                allowNull:true,
                defaultValue:0
            },
            room: {
                type: DataTypes.STRING,
                allowNull:true,
            },
            floor: {
                type: DataTypes.STRING,
                allowNull:true,
            },
            link_url: {
                type: DataTypes.STRING,
                allowNull:true,
            }
        },
        {
            sequelize,
            modelName: 'GroupTask',
            tableName: 'GroupTasks',
        }
    );
    return GroupTask;
}