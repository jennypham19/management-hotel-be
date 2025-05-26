'use strict';
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.bulkInsert('Rooms', [
      {
        room_number: '101',
        floor_id: 1,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '102',
        floor_id: 1,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '103',
        floor_id: 1,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '104',
        floor_id: 1,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '105',
        floor_id: 1,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '106',
        floor_id: 1,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
            {
        room_number: '107',
        floor_id: 1,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '108',
        floor_id: 1,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
            {
        room_number: '109',
        floor_id: 1,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '110',
        floor_id: 1,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '201',
        floor_id: 2,
        description: 'Deluxe room, larger space',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '202',
        floor_id: 2,
        description: 'Deluxe room, larger space',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '203',
        floor_id: 2,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '204',
        floor_id: 2,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '205',
        floor_id: 2,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '206',
        floor_id: 2,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
            {
        room_number: '207',
        floor_id: 2,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '208',
        floor_id: 2,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
            {
        room_number: '209',
        floor_id: 2,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '210',
        floor_id: 2,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
            {
        room_number: '301',
        floor_id: 3,
        description: 'Deluxe room, larger space',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '302',
        floor_id: 3,
        description: 'Deluxe room, larger space',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '303',
        floor_id: 3,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '304',
        floor_id: 3,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '305',
        floor_id: 3,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '306',
        floor_id: 3,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
            {
        room_number: '307',
        floor_id: 3,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '308',
        floor_id: 3,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
            {
        room_number: '309',
        floor_id: 3,
        description: 'Standard room with city view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        room_number: '310',
        floor_id: 3,
        description: 'Standard room, garden view',
        status: 'used',
        createdAt: new Date(),
        updatedAt: new Date()
      },
    ], {});
  },

  async down (queryInterface, Sequelize) {
     await queryInterface.bulkDelete('Rooms', null, {});
  }
};