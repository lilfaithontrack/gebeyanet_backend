// migrations/[timestamp]-add-delivery-boy-wallet.js
// Adds a wallet to delivery boys and a transaction ledger for admin payouts
// and delivery-boy withdrawal requests.
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('delivery_boys', 'wallet_balance', {
      type: Sequelize.FLOAT,
      allowNull: false,
      defaultValue: 0,
    });

    await queryInterface.createTable('delivery_boy_transactions', {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      delivery_boy_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'delivery_boys', key: 'id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      type: {
        type: Sequelize.ENUM('credit', 'withdrawal'),
        allowNull: false,
      },
      amount: {
        type: Sequelize.FLOAT,
        allowNull: false,
      },
      status: {
        type: Sequelize.ENUM('pending', 'approved', 'declined'),
        allowNull: false,
        defaultValue: 'pending',
      },
      note: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      receipt_reference: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      paid_at: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
      },
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('delivery_boy_transactions');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_delivery_boy_transactions_type";');
    await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_delivery_boy_transactions_status";');
    await queryInterface.removeColumn('delivery_boys', 'wallet_balance');
  },
};
