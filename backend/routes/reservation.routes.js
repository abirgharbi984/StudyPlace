const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/reservation.controller');
const { verifyToken } = require('../middleware/auth.middleware');

router.get( '/mes-reservations',  verifyToken, ctrl.getMesReservations);
router.post('/',                  verifyToken, ctrl.createReservation);
router.patch('/:id/annuler',      verifyToken, ctrl.annulerReservation);
router.patch('/:id/checkin',      verifyToken, ctrl.checkin);

module.exports = router;