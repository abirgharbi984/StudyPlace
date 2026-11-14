// backend/controllers/place.controller.js

const pool = require('../config/db');

// ── GET /api/admin/places  ─────────────────────────────────────────────────────
// Retourne toutes les places, avec jointure sur salle
// Query optionnels : ?salle_id=1  &statut=LIBRE
exports.getPlaces = async (req, res) => {
  try {
    const { salle_id, statut } = req.query;

    let query = `
      SELECT
        p.id,
        p.numero,
        p.statut,
        p.equipements,
        p.positionX,
        p.positionY,
        s.id        AS salle_id,
        s.nom       AS salle_nom,
        s.capacite  AS salle_capacite,
        s.etage     AS salle_etage
      FROM place p
      JOIN salle s ON p.salle_id = s.id
    `;
    const params = [];
    const conditions = [];

    if (salle_id) { conditions.push('p.salle_id = ?'); params.push(salle_id); }
    if (statut)   { conditions.push('p.statut = ?');   params.push(statut); }
    if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
    query += ' ORDER BY s.nom, p.numero';

    const [places] = await pool.query(query, params);
    res.json(places);
  } catch (err) {
    console.error('getPlaces:', err);
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── GET /api/admin/places/:id ──────────────────────────────────────────────────
exports.getPlaceById = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.*, s.nom AS salle_nom, s.etage AS salle_etage
      FROM place p
      JOIN salle s ON p.salle_id = s.id
      WHERE p.id = ?
    `, [req.params.id]);

    if (!rows.length) return res.status(404).json({ message: 'Place introuvable.' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── POST /api/admin/places ────────────────────────────────────────────────────
exports.createPlace = async (req, res) => {
  try {
    const {
      numero, salle_id,
      statut      = 'LIBRE',
      equipements = '',
      positionX   = 0,
      positionY   = 0
    } = req.body;

    if (!numero || !salle_id) {
      return res.status(400).json({ message: 'Le numéro et la salle sont obligatoires.' });
    }

    // Vérifie que la salle existe
    const [salle] = await pool.query('SELECT id FROM salle WHERE id = ?', [salle_id]);
    if (!salle.length) return res.status(404).json({ message: 'Salle introuvable.' });

    // Vérifie l'unicité du numéro dans la même salle
    const [existing] = await pool.query(
      'SELECT id FROM place WHERE numero = ? AND salle_id = ?',
      [numero, salle_id]
    );
    if (existing.length) {
      return res.status(409).json({ message: `La place "${numero}" existe déjà dans cette salle.` });
    }

    const [result] = await pool.query(
      `INSERT INTO place (numero, salle_id, statut, equipements, positionX, positionY)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [numero, salle_id, statut, equipements, positionX, positionY]
    );

    const [newPlace] = await pool.query(`
      SELECT p.*, s.nom AS salle_nom FROM place p
      JOIN salle s ON p.salle_id = s.id
      WHERE p.id = ?
    `, [result.insertId]);

    res.status(201).json(newPlace[0]);
  } catch (err) {
    console.error('createPlace:', err);
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── PUT /api/admin/places/:id ─────────────────────────────────────────────────
exports.updatePlace = async (req, res) => {
  try {
    const { id } = req.params;
    const { numero, salle_id, statut, equipements, positionX, positionY } = req.body;

    const [existing] = await pool.query('SELECT id FROM place WHERE id = ?', [id]);
    if (!existing.length) return res.status(404).json({ message: 'Place introuvable.' });

    // Vérifie unicité numéro dans la salle si changé
    if (numero && salle_id) {
      const [dup] = await pool.query(
        'SELECT id FROM place WHERE numero = ? AND salle_id = ? AND id != ?',
        [numero, salle_id, id]
      );
      if (dup.length) return res.status(409).json({ message: `Numéro "${numero}" déjà utilisé dans cette salle.` });
    }

    await pool.query(
      `UPDATE place SET
        numero      = COALESCE(?, numero),
        salle_id    = COALESCE(?, salle_id),
        statut      = COALESCE(?, statut),
        equipements = COALESCE(?, equipements),
        positionX   = COALESCE(?, positionX),
        positionY   = COALESCE(?, positionY)
       WHERE id = ?`,
      [
        numero      ?? null,
        salle_id    ?? null,
        statut      ?? null,
        equipements ?? null,
        positionX   !== undefined ? positionX : null,
        positionY   !== undefined ? positionY : null,
        id
      ]
    );

    const [updated] = await pool.query(`
      SELECT p.*, s.nom AS salle_nom FROM place p
      JOIN salle s ON p.salle_id = s.id WHERE p.id = ?
    `, [id]);

    res.json(updated[0]);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── DELETE /api/admin/places/:id ──────────────────────────────────────────────
exports.deletePlace = async (req, res) => {
  try {
    const [existing] = await pool.query('SELECT id, statut FROM place WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ message: 'Place introuvable.' });

    // Empêche la suppression si la place est OCCUPEE (réservation en cours)
    if (existing[0].statut === 'OCCUPEE') {
      return res.status(409).json({ message: 'Impossible de supprimer une place actuellement occupée.' });
    }

    await pool.query('DELETE FROM place WHERE id = ?', [req.params.id]);
    res.json({ message: 'Place supprimée avec succès.' });
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── PATCH /api/admin/places/:id/statut ───────────────────────────────────────
// Correspond à reserver(), liberer(), mettreHorsService() du diagramme
exports.updateStatut = async (req, res) => {
  try {
    const { statut } = req.body;
    const statutsValides = ['LIBRE', 'OCCUPEE', 'HORS_SERVICE'];

    if (!statutsValides.includes(statut)) {
      return res.status(400).json({ message: `Statut invalide. Valeurs acceptées : ${statutsValides.join(', ')}` });
    }

    const [existing] = await pool.query('SELECT id FROM place WHERE id = ?', [req.params.id]);
    if (!existing.length) return res.status(404).json({ message: 'Place introuvable.' });

    await pool.query('UPDATE place SET statut = ? WHERE id = ?', [statut, req.params.id]);
    res.json({ message: 'Statut mis à jour.', statut });
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};

// ── GET /api/admin/salles  (pour le select dans le formulaire) ────────────────
exports.getSalles = async (req, res) => {
  try {
    const [salles] = await pool.query(
      'SELECT id, nom, capacite, etage FROM salle ORDER BY nom'
    );
    res.json(salles);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.', error: err.message });
  }
};