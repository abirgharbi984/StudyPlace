// backend/controllers/reservation.controller.js

const pool = require('../config/db');

// ── Helpers ───────────────────────────────────────────────────────────────────

// Convertit une durée en minutes (ex: '30min' → 30, '2h' → 120)
function parseDuration(duration) {
  if (!duration) return 120; // défaut 2h
  if (duration.endsWith('min')) return parseInt(duration);
  if (duration.endsWith('h'))   return parseInt(duration) * 60;
  return 120;
}

// ── GET /api/client/places  ───────────────────────────────────────────────────
// Retourne les places disponibles avec les infos de salle (pour la carte)
exports.getPlacesDisponibles = async (req, res) => {
  try {
    const { salle_id } = req.query;

    let query = `
      SELECT
        p.id,
        p.numero,
        p.statut,
        p.equipements,
        p.positionX,
        p.positionY,
        s.id       AS salle_id,
        s.nom      AS salle_nom,
        s.capacite AS salle_capacite,
        s.etage    AS salle_etage,
        s.horaires AS salle_horaires
      FROM place p
      JOIN salle s ON p.salle_id = s.id
      WHERE s.est_active = 1
    `;
    const params = [];
    if (salle_id) { query += ' AND p.salle_id = ?'; params.push(salle_id); }
    query += ' ORDER BY s.nom, p.numero';

    const [places] = await pool.query(query, params);
    res.json(places);
  } catch (err) {
    console.error('getPlacesDisponibles:', err);
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── GET /api/client/salles  ───────────────────────────────────────────────────
// Retourne les salles actives (pour le filtre par salle)
exports.getSalles = async (req, res) => {
  try {
    const [salles] = await pool.query(
      'SELECT id, nom, capacite, etage, horaires FROM salle WHERE est_active = 1 ORDER BY nom'
    );
    res.json(salles);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── GET /api/client/reservations  ────────────────────────────────────────────
// Retourne les réservations actives de l'étudiant connecté
exports.getMesReservations = async (req, res) => {
  try {
    const userId = req.user.id;

    const [rows] = await pool.query(`
      SELECT
        r.id,
        r.place_id,
        r.date_debut,
        r.date_fin,
        r.statut,
        r.nb_prolongations,
        r.statut_checkin,
        r.date_limite_checkin,
        p.numero     AS place_numero,
        p.equipements,
        s.nom        AS salle_nom,
        s.etage      AS salle_etage
      FROM reservation r
      JOIN place p ON r.place_id  = p.id
      JOIN salle s ON p.salle_id  = s.id
      WHERE r.etudiant_id = ? AND r.statut = 'ACTIVE'
      ORDER BY r.date_debut DESC
    `, [userId]);

    res.json(rows);
  } catch (err) {
    console.error('getMesReservations:', err);
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── POST /api/client/reservations  ───────────────────────────────────────────
// Crée une nouvelle réservation
exports.creerReservation = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const userId   = req.user.id;
    const { place_id, heure_debut, duration } = req.body;

    if (!place_id || !heure_debut) {
      await conn.rollback();
      conn.release();
      return res.status(400).json({ message: 'place_id et heure_debut sont obligatoires.' });
    }

    // Vérifie que la place est LIBRE
    const [places] = await conn.query(
      'SELECT id, statut, numero FROM place WHERE id = ?',
      [place_id]
    );
    if (!places.length) {
      await conn.rollback(); conn.release();
      return res.status(404).json({ message: 'Place introuvable.' });
    }
    if (places[0].statut !== 'LIBRE') {
      await conn.rollback(); conn.release();
      return res.status(409).json({ message: `La place ${places[0].numero} n'est plus disponible.` });
    }

    // Vérifie que l'étudiant existe dans la table etudiant
    const [etudiants] = await conn.query(
      'SELECT id FROM etudiant WHERE id = ?',
      [userId]
    );
    if (!etudiants.length) {
      await conn.rollback(); conn.release();
      return res.status(403).json({ message: 'Compte étudiant introuvable.' });
    }

    // Calcul des dates
    const dateDebut  = new Date(heure_debut);
    const dureeMin   = parseDuration(duration || '2h');
    const dateFin    = new Date(dateDebut.getTime() + dureeMin * 60000);
    const dateLimite = new Date(Date.now() + 2 * 60000); // 30 min à partir de maintenant pour faire le check-in

    // Récupère la durée max depuis les paramètres
    const [parametres] = await conn.query('SELECT duree_max_reservation FROM parametres LIMIT 1');
    const dureeMax = parametres[0]?.duree_max_reservation ?? 120;
    if (dureeMin > dureeMax) {
      await conn.rollback(); conn.release();
      return res.status(400).json({ message: `Durée max autorisée : ${dureeMax} minutes.` });
    }

    // Insère la réservation
    const [result] = await conn.query(
      `INSERT INTO reservation
        (date_debut, date_fin, statut, nb_prolongations, statut_checkin, date_limite_checkin, etudiant_id, place_id)
       VALUES (?, ?, 'ACTIVE', 0, 'EN_ATTENTE', ?, ?, ?)`,
      [dateDebut, dateFin, dateLimite, userId, place_id]
    );

    // Passe la place en RESERVEE (check-in pas encore fait)
    await conn.query(
      "UPDATE place SET statut = 'RESERVEE' WHERE id = ?",
      [place_id]
    );

    await conn.commit();
    conn.release();

    // Retourne la réservation complète
    const [resa] = await pool.query(`
      SELECT
        r.id,
        r.date_debut,
        r.date_fin,
        r.statut,
        r.statut_checkin,
        r.date_limite_checkin,
        p.numero     AS place_numero,
        p.equipements,
        s.nom        AS salle_nom,
        s.etage      AS salle_etage
      FROM reservation r
      JOIN place p ON r.place_id = p.id
      JOIN salle s ON p.salle_id = s.id
      WHERE r.id = ?
    `, [result.insertId]);

    res.status(201).json(resa[0]);
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error('creerReservation:', err);
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── DELETE /api/client/reservations/:id  ─────────────────────────────────────
// Annule une réservation de l'étudiant connecté
exports.annulerReservation = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const userId = req.user.id;
    const { id } = req.params;

    const [rows] = await conn.query(
      `SELECT r.id, r.place_id, r.statut
       FROM reservation r
       JOIN etudiant e ON r.etudiant_id = e.id
       WHERE r.id = ? AND e.id = ?`,
      [id, userId]
    );

    if (!rows.length) {
      await conn.rollback(); conn.release();
      return res.status(404).json({ message: 'Réservation introuvable.' });
    }
    if (rows[0].statut !== 'ACTIVE') {
      await conn.rollback(); conn.release();
      return res.status(409).json({ message: 'Cette réservation ne peut plus être annulée.' });
    }

    // Annule la réservation
    await conn.query(
      "UPDATE reservation SET statut = 'ANNULEE' WHERE id = ?",
      [id]
    );

    // Libère la place
    await conn.query(
      "UPDATE place SET statut = 'LIBRE' WHERE id = ?",
      [rows[0].place_id]
    );

    await conn.commit();
    conn.release();

    res.json({ message: 'Réservation annulée avec succès.' });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error('annulerReservation:', err);
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};
// ── PATCH /api/client/reservations/:id/checkin  ───────────────────────────────
// Confirme l'arrivée physique de l'étudiant (check-in)
exports.confirmerArrivee = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const userId = req.user.id;
    const { id } = req.params;

    // Vérifie que la réservation appartient à cet étudiant et est EN_ATTENTE
    const [rows] = await conn.query(
      `SELECT r.id, r.place_id, r.statut, r.statut_checkin, r.date_limite_checkin
       FROM reservation r
       JOIN etudiant e ON r.etudiant_id = e.id
       WHERE r.id = ? AND e.id = ?`,
      [id, userId]
    );

    if (!rows.length) {
      await conn.rollback(); conn.release();
      return res.status(404).json({ message: 'Réservation introuvable.' });
    }

    const resa = rows[0];

    if (resa.statut !== 'ACTIVE') {
      await conn.rollback(); conn.release();
      return res.status(409).json({ message: 'Réservation non active.' });
    }

    if (resa.statut_checkin !== 'EN_ATTENTE') {
      await conn.rollback(); conn.release();
      return res.status(409).json({ message: 'Check-in déjà effectué ou réservation expirée.' });
    }

    // Vérifie que le délai de check-in n'est pas dépassé
    if (new Date() > new Date(resa.date_limite_checkin)) {
      await conn.rollback(); conn.release();
      return res.status(410).json({ message: 'Le délai de check-in (30 min) est dépassé.' });
    }

    // Met à jour le statut_checkin → CONFIRME
    await conn.query(
      "UPDATE reservation SET statut_checkin = 'CONFIRME' WHERE id = ?",
      [id]
    );

    // Check-in confirmé : la place passe en OCCUPEE (rouge)
    await conn.query(
      "UPDATE place SET statut = 'OCCUPEE' WHERE id = ?",
      [resa.place_id]
    );

    await conn.commit();
    conn.release();

    res.json({ message: 'Check-in confirmé avec succès.' });
  } catch (err) {
    await conn.rollback();
    conn.release();
    console.error('confirmerArrivee:', err);
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};