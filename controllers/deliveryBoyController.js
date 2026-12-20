const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const DeliveryBoy = require('../models/DeliveryBoy.js');
const DeliveryBoyTransaction = require('../models/DeliveryBoyTransaction.js');

const MIN_WITHDRAWAL = 100;
const generateReceiptReference = () => `RCPT-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;

// Create a new delivery boy
const createDeliveryBoy = async (req, res) => {
  try {
    const { full_name, email, location, password } = req.body;

    // Validate input
    if (!full_name || !email || !location || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    // Check if email already exists
    const existingDeliveryBoy = await DeliveryBoy.findOne({ where: { email } });
    if (existingDeliveryBoy) {
      return res.status(400).json({ message: 'Email already in use.' });
    }

    // Hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create a new delivery boy
    const newDeliveryBoy = await DeliveryBoy.create({
      full_name,
      email,
      location,
      password: hashedPassword,
    });

    res.status(201).json({
      message: 'Delivery boy created successfully.',
      deliveryBoy: { id: newDeliveryBoy.id, full_name, email, location },
    });
  } catch (error) {
    console.error('Error creating delivery boy:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Login a delivery boy
const loginDeliveryBoy = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    // Find the delivery boy by email
    const deliveryBoy = await DeliveryBoy.findOne({ where: { email } });
    if (!deliveryBoy) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Compare passwords
    const isPasswordValid = await bcrypt.compare(password, deliveryBoy.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // Generate a JWT token. Long-lived like other roles (seller/buyer use 1y) —
    // a 1h token was silently logging delivery drivers out of the app.
    const token = jwt.sign(
      { id: deliveryBoy.id, email: deliveryBoy.email },
      process.env.JWT_SECRET || 'your_jwt_secret', // Replace with a secure environment variable
      { expiresIn: '1y' }
    );

    res.status(200).json({
      message: 'Login successful.',
      deliveryBoy: { id: deliveryBoy.id, full_name: deliveryBoy.full_name, email: deliveryBoy.email },
      token,
    });
  } catch (error) {
    console.error('Error during login:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Get all delivery boys
const getAllDeliveryBoys = async (req, res) => {
  try {
    const deliveryBoys = await DeliveryBoy.findAll();
    res.status(200).json({ deliveryBoys });
  } catch (error) {
    console.error('Error fetching delivery boys:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Get a single delivery boy by ID
const getDeliveryBoyById = async (req, res) => {
  try {
    const { id } = req.params;
    const deliveryBoy = await DeliveryBoy.findByPk(id);

    if (!deliveryBoy) {
      return res.status(404).json({ message: 'Delivery boy not found.' });
    }

    res.status(200).json({ deliveryBoy });
  } catch (error) {
    console.error('Error fetching delivery boy:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Update a delivery boy
const updateDeliveryBoy = async (req, res) => {
  try {
    const { id } = req.params;
    const { full_name, email, location, password } = req.body;

    const deliveryBoy = await DeliveryBoy.findByPk(id);
    if (!deliveryBoy) {
      return res.status(404).json({ message: 'Delivery boy not found.' });
    }

    // Hash the new password if provided
    let hashedPassword = deliveryBoy.password;
    if (password) {
      hashedPassword = await bcrypt.hash(password, 10);
    }

    // Update fields
    await deliveryBoy.update({
      full_name: full_name || deliveryBoy.full_name,
      email: email || deliveryBoy.email,
      location: location || deliveryBoy.location,
      password: hashedPassword,
    });

    res.status(200).json({ message: 'Delivery boy updated successfully.', deliveryBoy });
  } catch (error) {
    console.error('Error updating delivery boy:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// Delete a delivery boy
const deleteDeliveryBoy = async (req, res) => {
  try {
    const { id } = req.params;

    const deliveryBoy = await DeliveryBoy.findByPk(id);
    if (!deliveryBoy) {
      return res.status(404).json({ message: 'Delivery boy not found.' });
    }

    await deliveryBoy.destroy();
    res.status(200).json({ message: 'Delivery boy deleted successfully.' });
  } catch (error) {
    console.error('Error deleting delivery boy:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// ============================
//  DELIVERY BOY: wallet balance + transaction history
// ============================
const getMyWallet = async (req, res) => {
  try {
    const deliveryBoy = req.deliveryBoy;
    const transactions = await DeliveryBoyTransaction.findAll({
      where: { delivery_boy_id: deliveryBoy.id },
      order: [['createdAt', 'DESC']],
    });
    res.status(200).json({
      message: 'Wallet retrieved.',
      balance: parseFloat(deliveryBoy.wallet_balance) || 0,
      transactions,
    });
  } catch (error) {
    console.error('Error fetching delivery boy wallet:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// ============================
//  DELIVERY BOY: request a withdrawal
// ============================
const requestWithdraw = async (req, res) => {
  try {
    const deliveryBoy = req.deliveryBoy;
    const amount = parseFloat(req.body.amount);

    if (!amount || amount < MIN_WITHDRAWAL) {
      return res.status(400).json({ message: `Minimum withdrawal amount is ${MIN_WITHDRAWAL} ETB.` });
    }

    const balance = parseFloat(deliveryBoy.wallet_balance) || 0;
    if (balance < amount) {
      return res.status(400).json({ message: `Insufficient wallet balance. Available: ${balance.toFixed(2)} ETB.` });
    }

    const existingPending = await DeliveryBoyTransaction.findOne({
      where: { delivery_boy_id: deliveryBoy.id, type: 'withdrawal', status: 'pending' },
    });
    if (existingPending) {
      return res.status(400).json({ message: 'You already have a pending withdrawal request.' });
    }

    const withdrawal = await DeliveryBoyTransaction.create({
      delivery_boy_id: deliveryBoy.id,
      type: 'withdrawal',
      amount,
      status: 'pending',
    });

    res.status(201).json({ message: 'Withdrawal request submitted successfully.', withdrawal });
  } catch (error) {
    console.error('Error requesting delivery boy withdrawal:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// ============================
//  ADMIN: pay a delivery boy directly (generates a receipt immediately)
// ============================
const payDeliveryBoy = async (req, res) => {
  try {
    const { id } = req.params;
    const amount = parseFloat(req.body.amount);
    const { note } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'A valid positive amount is required.' });
    }

    const deliveryBoy = await DeliveryBoy.findByPk(id);
    if (!deliveryBoy) return res.status(404).json({ message: 'Delivery boy not found.' });

    const transaction = await DeliveryBoyTransaction.create({
      delivery_boy_id: deliveryBoy.id,
      type: 'credit',
      amount,
      status: 'approved',
      note: note || 'Payment from admin',
      receipt_reference: generateReceiptReference(),
      paid_at: new Date(),
    });

    await deliveryBoy.update({ wallet_balance: (parseFloat(deliveryBoy.wallet_balance) || 0) + amount });

    res.status(201).json({ message: 'Delivery boy paid successfully.', transaction });
  } catch (error) {
    console.error('Error paying delivery boy:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// ============================
//  ADMIN: list all delivery-boy withdrawal requests
// ============================
const getAllDeliveryBoyWithdrawals = async (req, res) => {
  try {
    const { status } = req.query;
    const where = { type: 'withdrawal' };
    if (status) where.status = status;

    const withdrawals = await DeliveryBoyTransaction.findAll({
      where,
      include: [{ model: DeliveryBoy, as: 'deliveryBoy', attributes: ['id', 'full_name', 'email', 'wallet_balance'] }],
      order: [['createdAt', 'DESC']],
    });

    res.status(200).json({ message: 'Withdrawals retrieved.', withdrawals });
  } catch (error) {
    console.error('Error fetching delivery boy withdrawals:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

// ============================
//  ADMIN: approve/decline a delivery-boy withdrawal (receipt on approval)
// ============================
const updateDeliveryBoyWithdrawalStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!['approved', 'declined'].includes(status)) {
      return res.status(400).json({ message: "Invalid status. Must be 'approved' or 'declined'." });
    }

    const withdrawal = await DeliveryBoyTransaction.findByPk(id);
    if (!withdrawal || withdrawal.type !== 'withdrawal') {
      return res.status(404).json({ message: 'Withdrawal request not found.' });
    }
    if (withdrawal.status !== 'pending') {
      return res.status(400).json({ message: `Withdrawal already ${withdrawal.status}.` });
    }

    if (status === 'approved') {
      const deliveryBoy = await DeliveryBoy.findByPk(withdrawal.delivery_boy_id);
      if (!deliveryBoy) return res.status(404).json({ message: 'Delivery boy not found.' });

      const balance = parseFloat(deliveryBoy.wallet_balance) || 0;
      if (balance < withdrawal.amount) {
        return res.status(400).json({ message: 'Delivery boy has insufficient balance for this withdrawal.' });
      }

      await deliveryBoy.update({ wallet_balance: balance - withdrawal.amount });
      await withdrawal.update({
        status: 'approved',
        receipt_reference: generateReceiptReference(),
        paid_at: new Date(),
      });
    } else {
      await withdrawal.update({ status: 'declined' });
    }

    res.status(200).json({ message: `Withdrawal ${status} successfully.`, withdrawal });
  } catch (error) {
    console.error('Error updating delivery boy withdrawal status:', error);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

module.exports = {
  createDeliveryBoy,
  loginDeliveryBoy,
  getAllDeliveryBoys,
  getDeliveryBoyById,
  updateDeliveryBoy,
  deleteDeliveryBoy,
  getMyWallet,
  requestWithdraw,
  payDeliveryBoy,
  getAllDeliveryBoyWithdrawals,
  updateDeliveryBoyWithdrawalStatus,
};
