'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Rooms', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      room_number: { type: Sequelize.STRING, allowNull: false, unique: true },
      floor_id: { 
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Floors', key: 'id'},
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      description: { type: Sequelize.TEXT },
      status: { type: Sequelize.STRING, allowNull: false, defaultValue: 'used' },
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
    await queryInterface.addConstraint('Rooms', {
      fields: ['status'],
      type: 'check',
      where: { status: ['used','clean', 'dirty', 'in_progress', 'maintenance'] },
      name: 'rooms_status_check_constraint',
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.removeConstraint('Rooms', 'rooms_status_check_constraint');
    await queryInterface.dropTable('Rooms');
  },
};