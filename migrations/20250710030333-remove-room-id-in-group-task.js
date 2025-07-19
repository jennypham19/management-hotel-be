'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable('GroupTasks');
    if (tableInfo.room_id) {
      await queryInterface.removeColumn('GroupTasks', 'room_id');
    }
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.addColumn("GroupTasks", "room_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
      references: {
        model: 'Rooms',
        key: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
  }
};
