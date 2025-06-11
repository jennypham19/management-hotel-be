'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('Tasks');
    if (!tableDescription.order_in_process) {
      await queryInterface.addColumn('Tasks', 'order_in_process', {
        type: Sequelize.INTEGER,
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Tasks', 'order_in_process');
  }
};