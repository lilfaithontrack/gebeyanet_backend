const { DataTypes } = require('sequelize');
const sequelize = require('../db/dbConnect.js');

// Tracks both admin payouts to a delivery boy ("credit") and the delivery
// boy's own withdrawal requests ("withdrawal"), each with a receipt once
// money has actually moved (credit is immediate, withdrawal on approval).
const DeliveryBoyTransaction = sequelize.define('DeliveryBoyTransaction', {
  delivery_boy_id: {
    type: DataTypes.INTEGER,
    allowNull: false,
    references: { model: 'delivery_boys', key: 'id' },
    onDelete: 'CASCADE',
    onUpdate: 'CASCADE',
  },
  type: {
    type: DataTypes.ENUM('credit', 'withdrawal'),
    allowNull: false,
  },
  amount: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('pending', 'approved', 'declined'),
    allowNull: false,
    defaultValue: 'pending',
  },
  note: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  receipt_reference: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  paid_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'delivery_boy_transactions',
  timestamps: true,
});

module.exports = DeliveryBoyTransaction;
