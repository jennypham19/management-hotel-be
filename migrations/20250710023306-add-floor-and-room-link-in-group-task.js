'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const tableDescription = await queryInterface.describeTable('GroupTasks');
    if(!tableDescription.floor){
      await queryInterface.addColumn('GroupTasks', 'floor', {
        type: Sequelize.STRING,
        allowNull: true,
      })
    };
    if(!tableDescription.room){
      await queryInterface.addColumn('GroupTasks', 'room', {
        type: Sequelize.STRING,
        allowNull: true,
      })
    };
    if(!tableDescription.link_url){
      await queryInterface.addColumn('GroupTasks', 'link_url', {
        type: Sequelize.STRING,
        allowNull: true,
      })
    };
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.removeColumn('GroupTasks', 'floor'),
    await queryInterface.removeColumn('GroupTasks', 'room'),
    await queryInterface.removeColumn('GroupTasks', 'link_url')
  }
};
