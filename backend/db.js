const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes("supabase.c") 
        ? { rejectUnauthorized: false } 
        : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

pool.on('error', (err, client) => {
  console.error('❌ Unexpected error on idle client', err.message);
});

// Connection test and initialization is now handled by pool.initializeDatabase

async function initializeDatabase() {
  const tables = [
    `CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      email VARCHAR(191) NOT NULL UNIQUE,
      phone VARCHAR(20),
      password VARCHAR(255) NOT NULL,
      role VARCHAR(50) DEFAULT 'user',
      layout_preferences TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS news_submissions (
      id SERIAL PRIMARY KEY,
      phone VARCHAR(20) NOT NULL,
      message TEXT NOT NULL,
      has_image BOOLEAN DEFAULT FALSE,
      status VARCHAR(20) DEFAULT 'pending'
        CHECK (status IN ('pending', 'published', 'reverted', 'archived')),
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS images (
      id SERIAL PRIMARY KEY,
      submission_id INTEGER NOT NULL,
      image_url TEXT NOT NULL,
      caption TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS published_articles (
      id SERIAL PRIMARY KEY,
      submission_id INTEGER,
      headline VARCHAR(500) NOT NULL,
      content TEXT NOT NULL,
      category VARCHAR(100) DEFAULT 'సాధారణ',
      image_url TEXT,
      published_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      status VARCHAR(20) DEFAULT 'active'
        CHECK (status IN ('active', 'archived'))
    )`,

    `CREATE TABLE IF NOT EXISTS news (
      id SERIAL PRIMARY KEY,
      title VARCHAR(500) NOT NULL,
      content TEXT NOT NULL,
      author_id INTEGER,
      image_url TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS admin_actions (
      id SERIAL PRIMARY KEY,
      admin_id VARCHAR(50) DEFAULT 'system',
      action_type VARCHAR(50) NOT NULL,
      submission_id INTEGER,
      article_id INTEGER,
      details TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS newspaper_editions (
      id SERIAL PRIMARY KEY,
      edition_date DATE NOT NULL UNIQUE,
      title VARCHAR(500) NOT NULL,
      status VARCHAR(20) DEFAULT 'draft'
        CHECK (status IN ('draft', 'published', 'archived')),
      generated_at TIMESTAMP,
      published_at TIMESTAMP,
      prompt TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,

    `CREATE TABLE IF NOT EXISTS site_settings (
      setting_key VARCHAR(50) PRIMARY KEY,
      setting_value TEXT NOT NULL,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`,
  ];

  const tableNames = [
    "users", "news_submissions", "images", "published_articles", 
    "news", "admin_actions", "newspaper_editions", "site_settings"
  ];

  const indexes = [
    "CREATE INDEX IF NOT EXISTS idx_submissions_status ON news_submissions(status)",
    "CREATE INDEX IF NOT EXISTS idx_submissions_phone ON news_submissions(phone)",
    "CREATE INDEX IF NOT EXISTS idx_images_submission ON images(submission_id)",
    "CREATE INDEX IF NOT EXISTS idx_articles_category ON published_articles(category)",
    "CREATE INDEX IF NOT EXISTS idx_articles_date ON published_articles(published_date)",
    "CREATE INDEX IF NOT EXISTS idx_news_author ON news(author_id)",
    "CREATE INDEX IF NOT EXISTS idx_actions_type ON admin_actions(action_type)",
    "CREATE INDEX IF NOT EXISTS idx_editions_date ON newspaper_editions(edition_date)",
  ];

  try {
    const client = await pool.connect();
    console.log("✅ PostgreSQL Connected");
    client.release();
  } catch (err) {
    console.error("❌ PostgreSQL Error:", err.message);
    throw err;
  }

  for (let i = 0; i < tables.length; i++) {
    const tName = tableNames[i];
    try {
      await pool.query(tables[i]);
      console.log(`✅ ${tName} table ready`);
    } catch (err) {
      console.error(`❌ Failed creating ${tName} table:`, err);
      throw err; // Fail loudly
    }
  }

  for (const idx of indexes) {
    try {
      await pool.query(idx);
    } catch (err) {
      // Silently skip index errors — they're non-critical
    }
  }
}

pool.initializeDatabase = initializeDatabase;

module.exports = pool;