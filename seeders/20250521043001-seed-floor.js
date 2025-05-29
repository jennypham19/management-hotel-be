'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableName = 'Floors';

    const floorsToSeed = [
      { floor_number: 1, name: "Tầng 1" },
      { floor_number: 2, name: "Tầng 2" },
      { floor_number: 3, name: "Tầng 3" },
      { floor_number: 4, name: "Tầng 4" },
    ];

    const floorsToInsert = [];

    for (const floorData of floorsToSeed) {
      const existingFloor = await queryInterface.sequelize.query(
        `SELECT floor_number FROM "${tableName}" WHERE floor_number = :floor_number LIMIT 1`,
        {
          replacements: { floor_number: floorData.floor_number },
          type: Sequelize.QueryTypes.SELECT,
          plain: true 
        }
      );

      if (!existingFloor) {

        floorsToInsert.push({
          ...floorData,
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log(`Floor with floor_number ${floorData.floor_number} will be inserted.`);
      } else {
        console.log(`Floor with floor_number ${floorData.floor_number} already exists. Skipping.`);
      }
    }

    if (floorsToInsert.length > 0) {
      await queryInterface.bulkInsert(tableName, floorsToInsert, {});
      console.log(`Successfully inserted ${floorsToInsert.length} new floors.`);
    } else {
      console.log('No new floors to insert. Database is up to date with seed data for floors.');
    }
  },

  async down(queryInterface, Sequelize) {
    const tableName = 'Floors';
    await queryInterface.bulkDelete(tableName, {
      floor_number: [1, 2, 3, 4]
    }, {});
  }
};