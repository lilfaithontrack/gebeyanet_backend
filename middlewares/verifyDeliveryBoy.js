const jwt = require('jsonwebtoken');
const DeliveryBoy = require('../models/DeliveryBoy.js');

/**
 * Verify that the request has a valid delivery-boy JWT token and attach the
 * delivery boy to req.deliveryBoy.
 */
const verifyDeliveryBoy = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'No token provided.' });
    }

    const token = authHeader.split(' ')[1];

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your_jwt_secret');
        const deliveryBoy = await DeliveryBoy.findByPk(decoded.id, {
            attributes: { exclude: ['password'] },
        });

        if (!deliveryBoy) {
            return res.status(401).json({ message: 'Delivery boy not found.' });
        }

        req.deliveryBoy = deliveryBoy;
        next();
    } catch (err) {
        return res.status(403).json({ message: 'Invalid or expired token.' });
    }
};

module.exports = { verifyDeliveryBoy };
