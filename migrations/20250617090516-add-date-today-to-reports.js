'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('Reports');
    if(!tableDescription.date_today){
      await queryInterface.addColumn('Reports', 'date_today', {
        type: Sequelize.DATEONLY,
        allowNull: false,
      })
    }
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('Reports', 'date_today');
  }
};
