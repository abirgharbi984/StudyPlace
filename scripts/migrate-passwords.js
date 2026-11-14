const pool = require('../backend/config/db'); 
const bcrypt = require('bcryptjs');

async function migratePasswords() {
  const [users] = await pool.query('SELECT id, mot_de_passe FROM utilisateur');

  for (const user of users) {
    const alreadyHashed = user.mot_de_passe.startsWith('$2');
    if (!alreadyHashed) {
      const hashed = await bcrypt.hash(user.mot_de_passe, 10);
      await pool.query('UPDATE utilisateur SET mot_de_passe = ? WHERE id = ?', [hashed, user.id]);
      console.log(`✅ Migré : utilisateur ${user.id}`);
    } else {
      console.log(`⏭️  Déjà hashé : utilisateur ${user.id}`);
    }
  }

  console.log('✅ Migration terminée.');
  process.exit(0);
}

migratePasswords().catch(console.error);