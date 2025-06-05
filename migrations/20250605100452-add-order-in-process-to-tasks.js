// Trong file YYYYMMDDHHMMSS-add-order-in-process-to-tasks.js
'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('Tasks', 'order_in_process', {
      type: Sequelize.INTEGER,
      allowNull: true,
      // defaultValue: ... // nếu có
      // after: 'tên_cột_khác' // nếu muốn chỉ định vị trí (tùy dialect)
    });
    console.log('Successfully added column order_in_process to Tasks table.');
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('Tasks', 'order_in_process');
    console.log('Successfully removed column order_in_process from Tasks table.');
  }
};