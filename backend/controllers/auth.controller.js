const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

// POST /api/auth/register
exports.register = async (req, res) => {
  const { nom, prenom, email, password } = req.body;

  try {
    // Vérifie si l'email existe déjà
    const [existing] = await pool.query(
      'SELECT id FROM utilisateur WHERE email = ?', [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Email déjà utilisé.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      `INSERT INTO utilisateur (nom, prenom, email, mot_de_passe, role)
       VALUES (?, ?, ?, ?, 'ETUDIANT')`,
      [nom, prenom, email, hashedPassword]
    );

    // Crée aussi l'entrée dans la table etudiant
    const userId = result.insertId;
    const numeroEtudiant = `ETU-${Date.now()}`;
    await pool.query(
      'INSERT INTO etudiant (id, numero_etudiant) VALUES (?, ?)',
      [userId, numeroEtudiant]
    );

    res.status(201).json({ message: 'Compte créé avec succès.' });
    // après res.status(201).json(...)
const io = req.app.get('io');
io.emit('notification', {
  type:    'register',
  message: `${prenom} ${nom} a rejoint la communauté`,
  time:    new Date().toISOString()
});

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;

  try {
    const [rows] = await pool.query(
      'SELECT * FROM utilisateur WHERE email = ?', [email]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Utilisateur non trouvé.' });
    }

    const user = rows[0];

    if (user.est_bloque) {
      return res.status(403).json({ message: 'Compte bloqué. Contactez un administrateur.' });
    }

const isMatch = await bcrypt.compare(password, user.mot_de_passe);
if (!isMatch) {
  return res.status(401).json({ message: 'Mot de passe incorrect.' });
}
    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        role: user.role
      }
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Erreur serveur.' });
  }
};