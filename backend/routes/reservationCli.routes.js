// backend/routes/reservation.routes.js

const express                = require('express');
const router                 = express.Router();
const reservationController  = require('../controllers/reservation.controller');
const { verifyToken }        = require('../middleware/auth.middleware');

// Toutes les routes sont protégées : JWT requis (étudiant connecté)
router.get(   '/salles',        verifyToken, reservationController.getSalles);
router.get(   '/places',        verifyToken, reservationController.getPlacesDisponibles);
router.get(   '/',              verifyToken, reservationController.getMesReservations);
router.post(  '/',              verifyToken, reservationController.creerReservation);
router.patch( '/:id/checkin',  verifyToken, reservationController.confirmerArrivee);
router.delete('/:id',          verifyToken, reservationController.annulerReservation);

module.exports = router;