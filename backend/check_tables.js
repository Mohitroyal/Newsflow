const { Pool } = require("pg");
require("dotenv").config({ path: ".env" });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function check() {
  const res = await pool.query(`SELECT COUNT(*) FROM published_articles`);
  console.log("PUBLISHED ARTICLES COUNT:", res.rows[0].count);
  
  const settings = await pool.query(`SELECT * FROM site_settings`);
  console.log("SETTINGS:", settings.rows);
  process.exit(0);
}

check();
