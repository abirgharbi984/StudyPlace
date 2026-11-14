const pool = require('../config/db');

// ── POST /api/reservations ─────────────────────────────────────────────────
exports.createReservation = async (req, res) => {
  try {
    const { place_id, date_debut, date_fin } = req.body;
    const etudiant_id = req.user.id;

    // Vérifie que la place est libre
    const [[place]] = await pool.query(
      'SELECT id, statut FROM place WHERE id = ?', [place_id]
    );
    if (!place) return res.status(404).json({ message: 'Place introuvable.' });
    if (place.statut !== 'LIBRE') {
      return res.status(409).json({ message: 'Place non disponible.' });
    }

    // Crée la réservation
    const date_limite_checkin = new Date(date_debut);
    const [result] = await pool.query(`
      INSERT INTO reservation
        (etudiant_id, place_id, date_debut, date_fin, statut, statut_checkin, date_limite_checkin)
      VALUES (?, ?, ?, ?, 'ACTIVE', 'EN_ATTENTE', ?)
    `, [etudiant_id, place_id, date_debut, date_fin, date_limite_checkin]);

    // Met la place en OCCUPEE
    await pool.query('UPDATE place SET statut = ? WHERE id = ?', ['OCCUPEE', place_id]);

    // Récupère infos pour la notification
    const [[user]]  = await pool.query('SELECT nom, prenom FROM utilisateur WHERE id = ?', [etudiant_id]);
    const [[placeInfo]] = await pool.query(`
      SELECT p.numero, s.nom AS salle
      FROM place p JOIN salle s ON s.id = p.salle_id
      WHERE p.id = ?
    `, [place_id]);

    // Émet la notification à l'admin
    const io = req.app.get('io');
    io.emit('notification', {
      type:    'reservation',
      message: `${user.prenom} ${user.nom} a réservé la place ${placeInfo.numero} (${placeInfo.salle})`,
      time:    new Date().toISOString()
    });

    res.status(201).json({ message: 'Réservation créée.', id: result.insertId });

  } catch (err) {
    console.error('createReservation:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// ── GET /api/reservations/mes-reservations ────────────────────────────────
exports.getMesReservations = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        r.id, r.date_debut, r.date_fin, r.statut, r.statut_checkin,
        p.numero AS place, s.nom AS salle
      FROM reservation r
      LEFT JOIN place p ON p.id = r.place_id
      LEFT JOIN salle s ON s.id = p.salle_id
      WHERE r.etudiant_id = ?
      ORDER BY r.date_debut DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// ── PATCH /api/reservations/:id/annuler ───────────────────────────────────
exports.annulerReservation = async (req, res) => {
  try {
    const { id } = req.params;
    const etudiant_id = req.user.id;

    const [[resa]] = await pool.query(
      'SELECT * FROM reservation WHERE id = ? AND etudiant_id = ?',
      [id, etudiant_id]
    );
    if (!resa) return res.status(404).json({ message: 'Réservation introuvable.' });
    if (resa.statut === 'ANNULEE') {
      return res.status(400).json({ message: 'Déjà annulée.' });
    }

    await pool.query(
      "UPDATE reservation SET statut = 'ANNULEE' WHERE id = ?", [id]
    );

    // Libère la place
    await pool.query(
      "UPDATE place SET statut = 'LIBRE' WHERE id = ?", [resa.place_id]
    );

    // Infos pour la notification
    const [[user]] = await pool.query(
      'SELECT nom, prenom FROM utilisateur WHERE id = ?', [etudiant_id]
    );
    const [[placeInfo]] = await pool.query(`
      SELECT p.numero, s.nom AS salle
      FROM place p JOIN salle s ON s.id = p.salle_id
      WHERE p.id = ?
    `, [resa.place_id]);

    const io = req.app.get('io');
    io.emit('notification', {
      type:    'annulation',
      message: `${user.prenom} ${user.nom} a annulé sa réservation (place ${placeInfo.numero} · ${placeInfo.salle})`,
      time:    new Date().toISOString()
    });

    res.json({ message: 'Réservation annulée.' });

  } catch (err) {
    console.error('annulerReservation:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// ── PATCH /api/reservations/:id/checkin ──────────────────────────────────
exports.checkin = async (req, res) => {
  try {
    const [[resa]] = await pool.query(
      'SELECT * FROM reservation WHERE id = ? AND etudiant_id = ?',
      [req.params.id, req.user.id]
    );
    if (!resa) return res.status(404).json({ message: 'Réservation introuvable.' });

    await pool.query(
      "UPDATE reservation SET statut_checkin = 'CONFIRME' WHERE id = ?",
      [req.params.id]
    );

    const [[user]] = await pool.query(
      'SELECT nom, prenom FROM utilisateur WHERE id = ?', [req.user.id]
    );

    const io = req.app.get('io');
    io.emit('notification', {
      type:    'checkin',
      message: `${user.prenom} ${user.nom} a effectué son check-in`,
      time:    new Date().toISOString()
    });

    res.json({ message: 'Check-in confirmé.' });

  } catch (err) {
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};