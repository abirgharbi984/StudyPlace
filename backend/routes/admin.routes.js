const express = require('express');
const router = express.Router();
const adminController = require('../controllers/admin.controller');
const { verifyToken, isAdmin } = require('../middleware/auth.middleware');

router.get('/users', verifyToken, isAdmin, adminController.getUsers);
router.patch('/users/:id/block', verifyToken, isAdmin, adminController.blockUser);
router.delete('/users/:id', verifyToken, isAdmin, adminController.deleteUser);
router.get('/reservations', verifyToken, isAdmin, adminController.getReservations);
router.patch('/reservations/:id', verifyToken, isAdmin, adminController.updateReservation);
router.get('/dashboard', verifyToken, isAdmin, adminController.getDashboardStats); 

router.get('/historique', verifyToken, isAdmin, adminController.getHistorique);

module.exports = router;