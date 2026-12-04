const mysql = require('mysql2/promise');
require('dotenv').config();

(async () => {
  try {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'Evo_base'
    });
    
    await pool.query("UPDATE users SET quiz_points = 9999 WHERE username = 'admin'");
    console.log('Updated admin points to 9999');
    
    // Add columns if they don't exist
    try {
      await pool.query("ALTER TABLE users ADD COLUMN inventory JSON DEFAULT NULL");
      console.log('Added inventory column');
    } catch(e) { if(e.code !== 'ER_DUP_FIELDNAME') console.error(e.message); }
    
    try {
      await pool.query("ALTER TABLE users ADD COLUMN unlocked_features JSON DEFAULT NULL");
      console.log('Added unlocked_features column');
    } catch(e) { if(e.code !== 'ER_DUP_FIELDNAME') console.error(e.message); }
    
    try {
      await pool.query("ALTER TABLE users ADD COLUMN creature_stats JSON DEFAULT NULL");
      console.log('Added creature_stats column');
    } catch(e) { if(e.code !== 'ER_DUP_FIELDNAME') console.error(e.message); }
    
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
})();
