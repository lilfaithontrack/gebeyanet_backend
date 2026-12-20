const express = require('express');
const { createDeliveryBoy, loginDeliveryBoy, // Added login controller
  getAllDeliveryBoys, getDeliveryBoyById, updateDeliveryBoy, deleteDeliveryBoy,
  getMyWallet, requestWithdraw, payDeliveryBoy, getAllDeliveryBoyWithdrawals,
  updateDeliveryBoyWithdrawalStatus } = require('../controllers/deliveryBoyController.js');
const { verifyDeliveryBoy } = require('../middlewares/verifyDeliveryBoy.js');
const adminAuth = require('../middlewares/adminMiddleware.js');

const router = express.Router();

// Routes
router.post('/', createDeliveryBoy);          // Create a new delivery boy
router.post('/login', loginDeliveryBoy);     // Login for delivery boy

// Delivery boy's own wallet — must come before the '/:id' routes below
router.get('/wallet/me', verifyDeliveryBoy, getMyWallet);
router.post('/wallet/withdraw', verifyDeliveryBoy, requestWithdraw);

// Admin: pay a delivery boy / manage withdrawal requests
router.get('/wallet/withdrawals', adminAuth, getAllDeliveryBoyWithdrawals);
router.put('/wallet/withdrawals/:id', adminAuth, updateDeliveryBoyWithdrawalStatus);
router.post('/:id/wallet/pay', adminAuth, payDeliveryBoy);

router.get('/', getAllDeliveryBoys);          // Get all delivery boys
router.get('/:id', getDeliveryBoyById);      // Get a specific delivery boy by ID
router.put('/:id', updateDeliveryBoy);       // Update a specific delivery boy
router.delete('/:id', deleteDeliveryBoy);    // Delete a delivery boy by ID

module.exports = router;
