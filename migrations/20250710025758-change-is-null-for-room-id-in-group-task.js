'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
  const tableInfo = await queryInterface.describeTable('Tasks');
  if(tableInfo.room_id){
    await queryInterface.changeColumn('GroupTasks', 'room_id', {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'Rooms', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE', // Hoặc SET NULL tùy nghiệp vụ
    })
  }
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.changeColumn('GroupTasks', 'room_id', {
      type: Sequelize.INTEGER,
      allowNull: true
    });
  }
};
