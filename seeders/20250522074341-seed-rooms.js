'use strict';
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('Rooms', [
      {
        room_number: '101',
        floor: 1,
        description: 'Standard room with city view',
        status: 'clean',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '102',
        floor: 1,
        description: 'Standard room, garden view',
        status: 'dirty',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '201',
        floor: 2,
        description: 'Deluxe room, larger space',
        status: 'maintenance',
        createdAt: new Date(),
        updatedAt: new Date()
      },
    ], {});
  },

  async down (queryInterface, Sequelize) {
     await queryInterface.bulkDelete('Rooms', null, {});
  }
};