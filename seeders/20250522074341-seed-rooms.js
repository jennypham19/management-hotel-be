'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableName = 'Rooms';
    const roomsToSeed = [
      { room_number: '101', floor_id: 1, description: 'Standard room with city view', status: 'used'},
      { room_number: '102', floor_id: 1, description: 'Standard room, garden view', status: 'used'},
      { room_number: '103', floor_id: 1, description: 'Standard room with city view', status: 'used'},
      { room_number: '104', floor_id: 1, description: 'Standard room, garden view', status: 'used'},
      { room_number: '105', floor_id: 1, description: 'Standard room with city view', status: 'used'},
      { room_number: '106', floor_id: 1, description: 'Standard room, garden view', status: 'used'},
      { room_number: '107', floor_id: 1, description: 'Standard room with city view', status: 'used'},
      { room_number: '108', floor_id: 1, description: 'Standard room, garden view', status: 'used'},
      { room_number: '109', floor_id: 1, description: 'Standard room with city view', status: 'used'},
      { room_number: '110', floor_id: 1, description: 'Standard room, garden view', status: 'used'},
      { room_number: '201', floor_id: 2, description: 'Deluxe room, larger space', status: 'used'},
      { room_number: '202', floor_id: 2, description: 'Deluxe room, larger space', status: 'used'},
      { room_number: '203', floor_id: 2, description: 'Standard room with city view', status: 'used'},
      { room_number: '204', floor_id: 2, description: 'Standard room, garden view', status: 'used'},
      { room_number: '205', floor_id: 2, description: 'Standard room with city view', status: 'used'},
      { room_number: '206', floor_id: 2, description: 'Standard room, garden view', status: 'used'},
      { room_number: '207', floor_id: 2, description: 'Standard room with city view', status: 'used'},
      { room_number: '208', floor_id: 2, description: 'Standard room, garden view', status: 'used'},
      { room_number: '209', floor_id: 2, description: 'Standard room with city view', status: 'used'},
      { room_number: '210', floor_id: 2, description: 'Standard room, garden view', status: 'used'},
      { room_number: '301', floor_id: 3, description: 'Deluxe room, larger space', status: 'used'},
      { room_number: '302', floor_id: 3, description: 'Deluxe room, larger space', status: 'used'},
      { room_number: '303', floor_id: 3, description: 'Standard room with city view', status: 'used'},
      { room_number: '304', floor_id: 3, description: 'Standard room, garden view', status: 'used'},
      { room_number: '305', floor_id: 3, description: 'Standard room with city view', status: 'used'},
      { room_number: '306', floor_id: 3, description: 'Standard room, garden view', status: 'used'},
      { room_number: '307', floor_id: 3, description: 'Standard room with city view', status: 'used'},
      { room_number: '308', floor_id: 3, description: 'Standard room, garden view', status: 'used'},
      { room_number: '309', floor_id: 3, description: 'Standard room with city view', status: 'used'},
      { room_number: '310', floor_id: 3, description: 'Standard room, garden view', status: 'used'},
    ];

    const roomsToInsert = [];

    for (const roomData of roomsToSeed) {
      const existingRoom = await queryInterface.sequelize.query(
        `SELECT room_number FROM "${tableName}" WHERE room_number = :room_number LIMIT 1`,
        {
          replacements: { room_number: roomData.room_number },
          type: Sequelize.QueryTypes.SELECT,
          plain: true
        }
      );

      if (!existingRoom) {
        roomsToInsert.push({
          ...roomData,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log(`Room with room_number ${roomData.room_number} will be inserted.`);
      } else {
        console.log(`Room with room_number ${roomData.room_number} already exists. Skipping.`);
      }
    }

    if (roomsToInsert.length > 0) {
      await queryInterface.bulkInsert(tableName, roomsToInsert, {});
      console.log(`Successfully inserted ${roomsToInsert.length} new rooms.`);
    } else {
      console.log('No new rooms to insert. Database is up to date with seed data for rooms.');
    }
  },

  async down(queryInterface, Sequelize) {
    const tableName = 'Rooms';
    const roomNumbersToDelete = [
      '101', '102', '103', '104', '105', '106', '107', '108', '109', '110',
      '201', '202', '203', '204', '205', '206', '207', '208', '209', '210',
      '301', '302', '303', '304', '305', '306', '307', '308', '309', '310'
    ];
    await queryInterface.bulkDelete(tableName, {
      room_number: {
        [Sequelize.Op.in]: roomNumbersToDelete
      }
    }, {});
  }
};