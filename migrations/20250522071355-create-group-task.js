'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.createTable('GroupTasks', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      room_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Rooms', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE', // Hoặc SET NULL tùy nghiệp vụ
      },
      assigned_by_id: {
        type: Sequelize.INTEGER,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      assigned_to_id: {
        type: Sequelize.INTEGER,
        references: { model: 'Users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
      },
      name: { type: Sequelize.STRING, allowNull: false },
      quantity: {type: Sequelize.INTEGER, allowNull: true},
      notes: { type: Sequelize.TEXT },
      qr_code_url: { type: Sequelize.STRING }, // STRING cho URL
      status: { type: Sequelize.STRING, allowNull: false, defaultValue: 'pending' },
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
    await queryInterface.addConstraint('GroupTasks', {
      fields: ['status'],
      type: 'check',
      where: { status: ['pending', 'in_progress', 'completed', 'cancelled'] },
      name: 'group_tasks_status_check_constraint',
    });
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.dropTable('GroupTasks');
  }
};
