'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('Tasks');
    if(!tableDescription.is_reported){
      await queryInterface.addColumn('Tasks', 'is_reported', {
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue: 0
      })
    }
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('Tasks', 'is_reported');
  }
};
