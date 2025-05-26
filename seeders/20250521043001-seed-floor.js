'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('Floors',[
      {
        floor_number: 1,
        name:"Tầng 1",
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        floor_number: 2,
        name:"Tầng 2",
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        floor_number: 3,
        name:"Tầng 3",
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        floor_number: 4,
        name:"Tầng 4",
        createdAt: new Date(),
        updatedAt: new Date()
      },
    ])
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Floors', null, {})
  }
};
