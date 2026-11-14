// backend/routes/place.routes.js

const express         = require('express');
const router          = express.Router();
const placeController = require('../controllers/place.controller');
const { verifyToken, isAdmin } = require('../middleware/auth.middleware');

// Toutes les routes sont protégées : JWT + rôle ADMIN
router.get(   '/salles',        verifyToken, isAdmin, placeController.getSalles);      // liste salles pour le select
router.get(   '/',              verifyToken, isAdmin, placeController.getPlaces);
router.get(   '/:id',          verifyToken, isAdmin, placeController.getPlaceById);
router.post(  '/',              verifyToken, isAdmin, placeController.createPlace);
router.put(   '/:id',          verifyToken, isAdmin, placeController.updatePlace);
router.delete('/:id',          verifyToken, isAdmin, placeController.deletePlace);
router.patch( '/:id/statut',   verifyToken, isAdmin, placeController.updateStatut);

module.exports = router;