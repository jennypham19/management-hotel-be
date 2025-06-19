'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('GroupTasks');
    if(!tableDescription.is_checkout){
      await queryInterface.addColumn('GroupTasks', 'is_checkout',{
        type: Sequelize.INTEGER,
        allowNull: true,
        defaultValue:0
      })
    }
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('GroupTasks','is_checkout')
  }
};
