'use strict';
const bcrypt = require('bcryptjs'); // Đảm bảo bạn đã cài đặt: npm install bcryptjs

module.exports = {
  async up (queryInterface, Sequelize) {
    const saltRounds = 8; // Hoặc 10, 12 tùy bạn
    const managerPassword = await bcrypt.hash('managerPass123!', saltRounds);
    const staffPassword = await bcrypt.hash('staffPass123!', saltRounds);

    await queryInterface.bulkInsert('Users', [
      {
        username: 'main_manager',
        password_hash: managerPassword,
        full_name: 'Main Manager',
        role: 'manager',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'staff_cleaner_01',
        password_hash: staffPassword,
        full_name: 'Cleaning Staff A',
        role: 'staff',
        phone_number: '0987654321', 
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'staff_cleaner_02',
        password_hash: await bcrypt.hash('anotherStaffPass!', saltRounds),
        full_name: 'Cleaning Staff B',
        role: 'staff',
        phone_number: '0912345675',
        employee_code: 'STF002',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'staff_cleaner_03',
        password_hash: staffPassword,
        full_name: 'Cleaning Staff C',
        role: 'staff',
        phone_number: '0987654323', 
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'staff_cleaner_04',
        password_hash: await bcrypt.hash('anotherStaffPass!', saltRounds),
        full_name: 'Cleaning Staff D',
        role: 'staff',
        phone_number: '0912345672',
        employee_code: 'STF003',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    // Xóa tất cả user hoặc xóa theo điều kiện cụ thể nếu muốn
    await queryInterface.bulkDelete('Users', null, {});
  }
};