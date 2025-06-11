'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    await queryInterface.removeColumn('Tasks', 'room_id');
    await queryInterface.removeColumn('Tasks', 'assigned_by_id');
    await queryInterface.removeColumn('Tasks', 'assigned_to_id');
    await queryInterface.removeColumn('Tasks', 'quantity');
    await queryInterface.removeColumn('Tasks', 'qr_code_identifier');
    await queryInterface.removeColumn('Tasks', 'qr_code_url');
    await queryInterface.removeColumn('Tasks', 'notes');
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.addColumn("Tasks", "room_id", {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    await queryInterface.addColumn("Tasks", "assigned_by_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    await queryInterface.addColumn("Tasks", "assigned_to_id", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    await queryInterface.addColumn("Tasks", "quantity", {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    await queryInterface.addColumn("Tasks", "qr_code_identifier", {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true
    });

    await queryInterface.addColumn("Tasks", "qr_code_url", {
      type: Sequelize.STRING,
      allowNull: true,
      unique: true
    });

    await queryInterface.addColumn("Tasks", "notes", {
      type: Sequelize.TEXT,
      allowNull: true,
    });
  }
};
