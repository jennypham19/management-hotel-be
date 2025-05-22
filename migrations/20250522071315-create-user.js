'use strict';
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('Users', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      username: { type: Sequelize.STRING, allowNull: false, unique: true },
      password_hash: { type: Sequelize.STRING, allowNull: false },
      full_name: { type: Sequelize.STRING, allowNull: false },
      role: { type: Sequelize.STRING, allowNull: false }, // Sẽ thêm CHECK constraint
      avatar_url: { type: Sequelize.STRING },
      phone_number: {
        type: Sequelize.STRING,
        unique: true, // Quan trọng
        allowNull: true, // Hoặc false
      },
      employee_code: { type: Sequelize.STRING, unique: true },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });
    await queryInterface.addConstraint('Users', {
      fields: ['role'],
      type: 'check',
      where: { role: ['manager', 'staff'] },
      name: 'users_role_check_constraint',
    });
  },
  async down(queryInterface, Sequelize) {
    await queryInterface.removeConstraint('Users', 'users_role_check_constraint');
    await queryInterface.dropTable('Users');
  },
};