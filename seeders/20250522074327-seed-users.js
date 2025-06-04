'use strict';
const bcrypt = require('bcryptjs');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableName = 'Users';
    const saltRounds = 8; 

    const usersToSeed = [
      {
        username: 'main_manager',
        passwordPlain: 'managerPass123!', 
        full_name: 'Main Manager',
        role: 'manager',
      },
      {
        username: 'staff_cleaner_01',
        passwordPlain: 'staffPass123!',
        full_name: 'Cleaning Staff A',
        role: 'staff',
        phone_number: '0987654321',
      },
      {
        username: 'staff_cleaner_02',
        passwordPlain: 'anotherStaffPass!',
        full_name: 'Cleaning Staff B',
        role: 'staff',
        phone_number: '0912345675',
        employee_code: 'STF002',
      },
      {
        username: 'staff_cleaner_03',
        passwordPlain: 'staffPass123!',
        full_name: 'Cleaning Staff C',
        role: 'staff',
        phone_number: '0987654323',
      },
      {
        username: 'staff_cleaner_04',
        passwordPlain: 'anotherStaffPass!',
        full_name: 'Cleaning Staff D',
        role: 'staff',
        phone_number: '0912345672',
        employee_code: 'STF003',
      }
    ];

    const usersToInsert = [];

    for (const userData of usersToSeed) {
      const existingUser = await queryInterface.sequelize.query(
        `SELECT username FROM "${tableName}" WHERE username = :username LIMIT 1`,
        {
          replacements: { username: userData.username },
          type: Sequelize.QueryTypes.SELECT,
          plain: true
        }
      );

      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(userData.passwordPlain, saltRounds);
        // Loại bỏ passwordPlain trước khi chèn vào DB
        const { passwordPlain, ...userDataToInsert } = userData;

        usersToInsert.push({
          ...userDataToInsert,
          password_hash: hashedPassword, 
          createdAt: new Date(),
          updatedAt: new Date()
        });
      } else {
        console.log(`User with username ${userData.username} already exists. Skipping.`);
      }
    }

    if (usersToInsert.length > 0) {
      await queryInterface.bulkInsert(tableName, usersToInsert, {});
    } else {
      console.log('No new users to insert. Database is up to date with seed data for users.');
    }
  },

  async down(queryInterface, Sequelize) {
    const tableName = 'Users';
    const usernamesToDelete = ['main_manager', 'staff_cleaner_01', 'staff_cleaner_02', 'staff_cleaner_03', 'staff_cleaner_04'];
    await queryInterface.bulkDelete(tableName, {
      username: {
        [Sequelize.Op.in]: usernamesToDelete
      }
    }, {});
  }
};