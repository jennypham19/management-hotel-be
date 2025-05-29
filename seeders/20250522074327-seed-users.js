'use strict';
const bcrypt = require('bcryptjs'); // Đảm bảo bạn đã cài đặt: npm install bcryptjs

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableName = 'Users';
    const saltRounds = 8; // Hoặc 10, 12 tùy bạn

    const usersToSeed = [
      {
        username: 'main_manager',
        passwordPlain: 'managerPass123!', // Lưu mật khẩu gốc ở đây để băm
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
        passwordPlain: 'staffPass123!', // Có thể dùng lại passwordPlain nếu muốn cùng pass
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
          password_hash: hashedPassword, // Đổi tên trường cho phù hợp với DB của bạn
          createdAt: new Date(),
          updatedAt: new Date()
        });
        console.log(`User with username ${userData.username} will be inserted.`);
      } else {
        console.log(`User with username ${userData.username} already exists. Skipping.`);
      }
    }

    if (usersToInsert.length > 0) {
      await queryInterface.bulkInsert(tableName, usersToInsert, {});
      console.log(`Successfully inserted ${usersToInsert.length} new users.`);
    } else {
      console.log('No new users to insert. Database is up to date with seed data for users.');
    }
  },

  async down(queryInterface, Sequelize) {
    const tableName = 'Users';
    // Xóa các user đã được seed dựa trên username
    const usernamesToDelete = ['main_manager', 'staff_cleaner_01', 'staff_cleaner_02', 'staff_cleaner_03', 'staff_cleaner_04'];
    await queryInterface.bulkDelete(tableName, {
      username: {
        [Sequelize.Op.in]: usernamesToDelete
      }
    }, {});
    console.log('Successfully deleted seeded users.');
  }
};