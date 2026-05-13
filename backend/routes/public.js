const express = require("express");
const router = express.Router();
const db = require("../db");

// ─── GET ALL PUBLISHED ARTICLES (Public) ──────────────────────────────────────
router.get("/all-published", async (req, res) => {
  try {
    const result = await db.query(`
      SELECT * FROM (
        SELECT
          pa.id,
          pa.submission_id,
          pa.headline,
          pa.content,
          pa.category,
          pa.image_url,
          pa.published_date,
          pa.status,
          ns.phone AS reporter_phone,
          ns.status AS submission_status,
          LENGTH(pa.content) AS content_length
        FROM published_articles pa
        LEFT JOIN news_submissions ns ON pa.submission_id = ns.id
        WHERE pa.status = 'active'

        UNION ALL

        SELECT
          (n.id + 1000000) AS id,
          NULL::integer AS submission_id,
          n.title AS headline,
          n.content,
          'సాధారణ' AS category,
          NULL::text AS image_url,
          n.created_at AS published_date,
          'active' AS status,
          'Web Dashboard' AS reporter_phone,
          'published' AS submission_status,
          LENGTH(n.content) AS content_length
        FROM news n
      ) AS combined_news
      ORDER BY published_date DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching published articles:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET SINGLE ARTICLE BY ID ─────────────────────────────────────────────────
router.get("/article/:id", async (req, res) => {
  const articleId = parseInt(req.params.id, 10);
  try {
    const result = await db.query(
      `SELECT * FROM (
        SELECT
          pa.id,
          pa.submission_id,
          pa.headline,
          pa.content,
          pa.category,
          pa.image_url,
          pa.published_date,
          pa.status,
          ns.phone AS reporter_phone,
          ns.status AS submission_status,
          LENGTH(pa.content) AS content_length
        FROM published_articles pa
        LEFT JOIN news_submissions ns ON pa.submission_id = ns.id
        WHERE pa.status = 'active'

        UNION ALL

        SELECT
          (n.id + 1000000) AS id,
          NULL::integer AS submission_id,
          n.title AS headline,
          n.content,
          'సాధారణ' AS category,
          NULL::text AS image_url,
          n.created_at AS published_date,
          'active' AS status,
          'Web Dashboard' AS reporter_phone,
          'published' AS submission_status,
          LENGTH(n.content) AS content_length
        FROM news n
      ) AS combined_news
      WHERE id = $1`,
      [articleId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Article not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error fetching single article:", err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
