'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Tasks', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      title: { type: Sequelize.STRING, allowNull: false },
      group_task_id: {
        type: Sequelize.INTEGER,
        references: { model: 'GroupTasks', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      status: { type: Sequelize.STRING, allowNull: false, defaultValue: 'pending' },
      order_in_process: {
        type: Sequelize.INTEGER,
        allowNull: true, 
      },
      due_date: { type: Sequelize.DATEONLY }, // DATEONLY
      started_at: { type: Sequelize.DATE }, // TIMESTAMP
      completed_at: { type: Sequelize.DATE }, // TIMESTAMP
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });
    await queryInterface.addConstraint('Tasks', {
      fields: ['status'],
      type: 'check',
      where: { status: ['pending', 'in_progress', 'completed', 'cancelled'] },
      name: 'tasks_status_check_constraint',
    });
  },
  async down(queryInterface, Sequelize) {
    // await queryInterface.removeConstraint('Tasks', 'tasks_status_check_constraint');
    await queryInterface.dropTable('Tasks');
  },
};