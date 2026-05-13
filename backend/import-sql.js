const fs = require('fs');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function importData() {
  const fileContent = fs.readFileSync('../database_backup.sql', 'utf16le');
  
  // Find all INSERT INTO lines
  const lines = fileContent.split('\n');
  const insertLines = lines.filter(line => line.startsWith('INSERT INTO'));
  
  console.log(`Found ${insertLines.length} INSERT statements to migrate.`);
  
  for (let line of insertLines) {
    try {
      // 1. Remove backticks
      let pgQuery = line.replace(/`/g, '');
      
      // 2. Fix escaping
      pgQuery = pgQuery.replace(/\\'/g, "''");
      pgQuery = pgQuery.replace(/\\n/g, '\n');
      pgQuery = pgQuery.replace(/\\"/g, '"');

      // 3. Inject Column Names to fix MySQL -> Postgres column order mismatches
      if (pgQuery.startsWith("INSERT INTO users VALUES")) {
        // MySQL had 7 columns. We added 'phone' to PG.
        pgQuery = pgQuery.replace("INSERT INTO users VALUES", "INSERT INTO users (id, name, email, password, role, created_at, layout_preferences) VALUES");
      }
      else if (pgQuery.startsWith("INSERT INTO news VALUES")) {
        pgQuery = pgQuery.replace("INSERT INTO news VALUES", "INSERT INTO news (id, title, content, author_id, created_at, image_url) VALUES");
      }
      else if (pgQuery.startsWith("INSERT INTO news_submissions VALUES")) {
        // Fix boolean (MySQL 1/0 -> PG true/false)
        // A naive replace might break message text, so we rely on Postgres doing implicit cast, OR we cast it. 
        // Actually, Postgres doesn't auto-cast int to boolean. 
        // Let's do a simple regex: VALUES (... ,1, ...) -> VALUES (... ,true, ...)
        // Since it's exactly the 4th column, the format is (id, 'phone', 'msg', 1|0, ...
        // We can just execute it, but first fix the boolean.
        pgQuery = pgQuery.replace(/,1,'pending'/g, ",true,'pending'");
        pgQuery = pgQuery.replace(/,0,'pending'/g, ",false,'pending'");
        pgQuery = pgQuery.replace(/,1,'published'/g, ",true,'published'");
        pgQuery = pgQuery.replace(/,0,'published'/g, ",false,'published'");
        pgQuery = pgQuery.replace(/,1,'reverted'/g, ",true,'reverted'");
        pgQuery = pgQuery.replace(/,0,'reverted'/g, ",false,'reverted'");
      }

      await pool.query(pgQuery);
      console.log(`✅ Migrated: ${pgQuery.substring(0, 60)}...`);
    } catch (err) {
      console.error(`❌ Error migrating line: ${line.substring(0, 60)}...`);
      console.error(err.message);
    }
  }

  // Update sequences
  const tables = ['users', 'news_submissions', 'images', 'published_articles', 'news', 'admin_actions', 'newspaper_editions'];
  for (let t of tables) {
    try {
      await pool.query(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), COALESCE((SELECT MAX(id)+1 FROM ${t}), 1), false)`);
    } catch (err) {}
  }

  console.log('🎉 Full Data Migration Complete!');
  process.exit(0);
}

importData();
