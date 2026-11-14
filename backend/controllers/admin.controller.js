const pool = require('../config/db');

exports.getUsers = async (req, res) => {
  try {
    const [users] = await pool.query(`
      SELECT 
        u.id,
        u.nom,
        u.prenom,
        u.email,
        u.role,
        u.est_bloque,
        u.date_inscription,
        e.numero_etudiant,
        COUNT(r.id) AS reservations
      FROM utilisateur u
      LEFT JOIN etudiant e ON e.id = u.id
      LEFT JOIN reservation r ON r.etudiant_id = u.id
      GROUP BY u.id, u.nom, u.prenom, u.email, u.role, u.est_bloque, u.date_inscription, e.numero_etudiant
      ORDER BY u.date_inscription DESC
    `);
    res.json(users);
  } catch (err) {
    console.error('getUsers:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

exports.blockUser = async (req, res) => {
  const { id } = req.params;
  const { est_bloque } = req.body;
  await pool.query('UPDATE utilisateur SET est_bloque = ? WHERE id = ?', [est_bloque, id]);

  // récupère le nom pour la notification
  const [[user]] = await pool.query('SELECT nom, prenom FROM utilisateur WHERE id = ?', [id]);
  const io = req.app.get('io');
  io.emit('notification', {
    type:    'block',
    message: est_bloque
      ? `${user.prenom} ${user.nom} a été bloqué par un admin`
      : `${user.prenom} ${user.nom} a été débloqué`,
    time: new Date().toISOString()
  });

  res.json({ message: 'Statut mis à jour.' });
};

exports.deleteUser = async (req, res) => {
  await pool.query('DELETE FROM utilisateur WHERE id = ?', [req.params.id]);
  res.json({ message: 'Utilisateur supprimé.' });
};

exports.getReservations = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        r.id,
        r.date_debut,
        r.date_fin,
        r.statut,
        r.place_id,
        CONCAT(u.prenom, ' ', u.nom) AS etudiant,
        u.email,
        p.numero                     AS place_nom,
        s.nom                        AS zone
      FROM reservation r
      JOIN utilisateur u ON u.id = r.etudiant_id
      LEFT JOIN place p ON p.id = r.place_id
      LEFT JOIN salle s ON s.id = p.salle_id
      ORDER BY r.date_debut DESC
    `);
    res.json(rows);
  } catch (err) {
    console.error('getReservations:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};


  exports.updateReservation = async (req, res) => {
  try {
    const { statut } = req.body;
    await pool.query('UPDATE reservation SET statut = ? WHERE id = ?', [statut, req.params.id]);

    // ← query AVANT res.json
    const [[row]] = await pool.query(`
      SELECT CONCAT(u.prenom,' ',u.nom) AS etudiant, p.numero AS place
      FROM reservation r
      JOIN utilisateur u ON u.id = r.etudiant_id
      LEFT JOIN place p ON p.id = r.place_id
      WHERE r.id = ?
    `, [req.params.id]);

    const messages = {
      confirmee:  `Réservation de ${row?.etudiant} (${row?.place}) confirmée`,
      en_attente: `Réservation de ${row?.etudiant} (${row?.place}) mise en attente`,
      annulee:    `${row?.etudiant} a annulé sa réservation (${row?.place})`,
    };

    const io = req.app.get('io');
    io.emit('notification', {
      type:    statut === 'annulee' ? 'annulation' : 'reservation',
      message: messages[statut] ?? 'Réservation mise à jour',
      time:    new Date().toISOString()
    });

    res.json({ message: 'Réservation mise à jour.' }); // ← ici à la fin
  } catch (err) {
    console.error('updateReservation:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};
exports.getHistorique = async (req, res) => {
  try {
    // ── Historique réservations ──────────────────────────────────
    const [reservations] = await pool.query(`
      SELECT
        r.id,
        r.date_debut,
        r.date_fin,
        r.statut,
        r.statut_checkin,
        CONCAT(u.prenom,' ',u.nom) AS etudiant,
        u.email,
        p.numero                   AS place,
        s.nom                      AS salle
      FROM reservation r
      JOIN utilisateur u ON u.id = r.etudiant_id
      LEFT JOIN place p  ON p.id = r.place_id
      LEFT JOIN salle s  ON s.id = p.salle_id
      ORDER BY r.date_debut DESC
      LIMIT 100
    `);

    // ── Historique actions admin ─────────────────────────────────
    // Comptes bloqués
    const [bloques] = await pool.query(`
      SELECT
        'block'                    AS type,
        CONCAT(prenom,' ',nom)     AS cible,
        email,
        'Compte bloqué par admin'  AS detail,
        date_inscription           AS date
      FROM utilisateur
      WHERE est_bloque = 1
      ORDER BY date_inscription DESC
      LIMIT 50
    `);

    // Comptes créés
    const [inscrits] = await pool.query(`
      SELECT
        'register'               AS type,
        CONCAT(prenom,' ',nom)   AS cible,
        email,
        'Nouveau compte créé'    AS detail,
        date_inscription         AS date
      FROM utilisateur
      ORDER BY date_inscription DESC
      LIMIT 50
    `);

    const actions = [...bloques, ...inscrits]
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 100);

   


    // ── Historique places ────────────────────────────────────────
    const [places] = await pool.query(`
      SELECT
        p.id,
        p.numero,
        p.statut,
        p.equipements,
        s.nom   AS salle,
        s.etage AS etage
      FROM place p
      LEFT JOIN salle s ON s.id = p.salle_id
      ORDER BY s.nom, p.numero
    `);

    res.json({ reservations, actions, places });

  } catch (err) {
    console.error('getHistorique:', err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
  

  

};

exports.getDashboardStats = async (req, res) => {
  try {
    // ── Stat cards ──────────────────────────────────────────────
    const [[{ userCount }]] = await pool.query(
      `SELECT COUNT(*) AS userCount FROM utilisateur`
    );

    const [[{ reservationCount }]] = await pool.query(
      `SELECT COUNT(*) AS reservationCount FROM reservation`
    );

    const [[{ blockedCount }]] = await pool.query(
      `SELECT COUNT(*) AS blockedCount FROM utilisateur WHERE est_bloque = 1`
    );

    // Actifs aujourd'hui = utilisateurs ayant une réservation créée aujourd'hui
    const [[{ activeToday }]] = await pool.query(`
      SELECT COUNT(DISTINCT etudiant_id) AS activeToday
      FROM reservation
      WHERE DATE(date_debut) = CURDATE()
    `);

    // ── Graphique semaine (basé sur date_debut) ──────────────────
    const [weekRows] = await pool.query(`
      SELECT
        WEEKDAY(date_debut) AS dayIndex,
        COUNT(*)            AS reservations
      FROM reservation
      WHERE date_debut >= CURDATE() - INTERVAL 6 DAY
      GROUP BY dayIndex
      ORDER BY dayIndex
    `);

    const dayLabels = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
    const weekData = dayLabels.map((day, i) => {
      const found = weekRows.find(r => r.dayIndex === i);
      return { day, reservations: found ? Number(found.reservations) : 0 };
    });

    // ── Activité récente ─────────────────────────────────────────
    const [recentRows] = await pool.query(`
      (
        SELECT
          'register'              AS type,
          CONCAT(prenom,' ',nom)  AS user,
          'Nouveau compte créé'   AS detail,
          date_inscription        AS time
        FROM utilisateur
        ORDER BY date_inscription DESC
        LIMIT 5
      )
      UNION ALL
      (
        SELECT
          'reservation'                                              AS type,
          CONCAT(u.prenom,' ',u.nom)                                AS user,
          CONCAT('Réservation · ',
            DATE_FORMAT(r.date_debut,'%H:%i'),'–',
            DATE_FORMAT(r.date_fin,'%H:%i'))                        AS detail,
          r.date_debut                                              AS time
        FROM reservation r
        JOIN utilisateur u ON u.id = r.etudiant_id
        ORDER BY r.date_debut DESC
        LIMIT 5
      )
      UNION ALL
      (
        SELECT
          'block'                 AS type,
          CONCAT(prenom,' ',nom)  AS user,
          'Compte bloqué par admin' AS detail,
          date_inscription        AS time        
        FROM utilisateur
        WHERE est_bloque = 1
        ORDER BY date_inscription DESC
        LIMIT 5
      )
      ORDER BY time DESC
      LIMIT 10
    `);

    const formatTime = (date) => {
      const diff = Math.floor((Date.now() - new Date(date)) / 1000);
      if (diff < 60)    return `Il y a ${diff} s`;
      if (diff < 3600)  return `Il y a ${Math.floor(diff / 60)} min`;
      if (diff < 86400) return `Il y a ${Math.floor(diff / 3600)} h`;
      return `Il y a ${Math.floor(diff / 86400)} j`;
    };

    const recentActions = recentRows.map(r => ({
      type:   r.type,
      user:   r.user,
      detail: r.detail,
      time:   formatTime(r.time),
    }));

    res.json({ userCount, reservationCount, activeToday, blockedCount, weekData, recentActions });

  } catch (err) {
    console.error('getDashboardStats:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
};