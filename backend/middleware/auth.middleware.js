// backend/middleware/auth.middleware.js
// REMPLACE le fichier existant par celui-ci (ajoute isAdmin)

const jwt = require('jsonwebtoken');

// ── Vérifie le token JWT ──────────────────────────────────────────────────────
const verifyToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ message: 'Token manquant.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Token invalide ou expiré.' });
  }
};

// ── Vérifie que l'utilisateur est ADMIN ──────────────────────────────────────
const isAdmin = (req, res, next) => {
  if (req.user?.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Accès refusé. Rôle ADMIN requis.' });
  }
  next();
};

module.exports = { verifyToken, isAdmin };