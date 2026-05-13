const express = require("express");
const router = express.Router();
const db = require("../db");
const { generateHeadline, determineCategory, extractKeywords } = require("../utils/nlp");
const verifyToken = require("../middleware/authMiddleware");

const isAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin only" });
  }
  next();
};

// ─── GET ALL SUBMISSIONS ───────────────────────────────────────────────────────
router.get("/submissions", verifyToken, isAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT ns.*,
             STRING_AGG(i.image_url, ',') AS image_urls,
             MAX(i.id) AS has_images
      FROM news_submissions ns
      LEFT JOIN images i ON ns.id = i.submission_id
      WHERE ns.status != 'archived'
      GROUP BY ns.id
      ORDER BY ns.created_at DESC
    `);

    const submissions = result.rows.map((row) => ({
      ...row,
      image_urls: row.image_urls ? row.image_urls.split(",") : [],
      has_image: !!row.has_images,
      message_length: row.message ? row.message.length : 0,
    }));
    res.json(submissions);
  } catch (err) {
    console.error("❌ Error fetching submissions:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET SINGLE SUBMISSION ────────────────────────────────────────────────────
router.get("/submissions/:id", verifyToken, isAdmin, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT ns.*,
              STRING_AGG(i.image_url, ',') AS image_urls,
              MAX(i.id) AS has_images
       FROM news_submissions ns
       LEFT JOIN images i ON ns.id = i.submission_id
       WHERE ns.id = $1 AND ns.status != 'archived'
       GROUP BY ns.id`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Submission not found" });
    }
    const submission = result.rows[0];
    submission.image_urls = submission.image_urls ? submission.image_urls.split(",") : [];
    submission.has_image = !!submission.has_images;
    res.json(submission);
  } catch (err) {
    console.error("❌ Error fetching submission:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── PUBLISH SUBMISSION (AUTO) ────────────────────────────────────────────────
router.post("/publish/:id", verifyToken, isAdmin, async (req, res) => {
  const id = req.params.id;
  console.log(`📰 Publishing submission #${id} by Admin ${req.user.id}`);

  try {
    const subResult = await db.query(
      "SELECT * FROM news_submissions WHERE id = $1",
      [id]
    );
    if (subResult.rows.length === 0) {
      return res.status(404).json({ error: "Submission not found" });
    }
    const submission = subResult.rows[0];
    const message = submission.message || "";

    const imgResult = await db.query(
      "SELECT * FROM images WHERE submission_id = $1 ORDER BY created_at DESC LIMIT 1",
      [id]
    );
    const imageUrl = imgResult.rows[0]?.image_url || null;

    const headline = generateHeadline(message);
    const category = determineCategory(message);
    const keywords = extractKeywords(message);

    const pubResult = await db.query(
      `INSERT INTO published_articles (submission_id, headline, content, category, image_url, status)
       VALUES ($1, $2, $3, $4, $5, 'active') RETURNING id`,
      [id, headline, message, category, imageUrl]
    );
    const articleId = pubResult.rows[0].id;

    // Background updates (fire-and-forget)
    db.query("UPDATE news_submissions SET status = 'published' WHERE id = $1", [id]);
    db.query(
      "INSERT INTO admin_actions (action_type, submission_id, article_id, details) VALUES ($1, $2, $3, $4)",
      ["publish", id, articleId, JSON.stringify({ headline, category, keywords, content_length: message.length })]
    );

    res.json({
      success: true,
      message: `Published #${id}`,
      data: { headline, category, keywords, has_image: !!imageUrl, article_id: articleId, content_length: message.length },
    });
  } catch (err) {
    console.error("❌ Publish error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── PUBLISH MANUAL ───────────────────────────────────────────────────────────
router.post("/publish-manual/:id", verifyToken, isAdmin, async (req, res) => {
  const id = req.params.id;
  const { headline, content, category, image_url } = req.body;
  console.log(`📰 Manual publish #${id} by Admin ${req.user.id}`);

  try {
    const subResult = await db.query(
      "SELECT id FROM news_submissions WHERE id = $1",
      [id]
    );
    if (subResult.rows.length === 0) {
      return res.status(404).json({ error: "Submission not found" });
    }

    const pubResult = await db.query(
      `INSERT INTO published_articles (submission_id, headline, content, category, image_url, status)
       VALUES ($1, $2, $3, $4, $5, 'active') RETURNING id`,
      [id, headline, content, category, image_url]
    );
    const articleId = pubResult.rows[0].id;

    db.query("UPDATE news_submissions SET status = 'published' WHERE id = $1", [id]);
    db.query(
      "INSERT INTO admin_actions (action_type, submission_id, article_id, details) VALUES ($1, $2, $3, $4)",
      ["publish", id, articleId, JSON.stringify({ headline, category, is_manual_edit: true, content_length: content.length })]
    );

    res.json({
      success: true,
      message: `Manually Published #${id}`,
      data: { headline, category, has_image: !!image_url, article_id: articleId, content_length: content.length },
    });
  } catch (err) {
    console.error("❌ Manual publish error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE SUBMISSION ────────────────────────────────────────────────────────
router.post("/delete/:id", verifyToken, isAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    await db.query("DELETE FROM news_submissions WHERE id = $1", [id]);
    db.query(
      "INSERT INTO admin_actions (action_type, submission_id) VALUES ($1, $2)",
      ["delete", id]
    );
    res.json({ success: true, message: `Deleted #${id}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── ARCHIVE ARTICLE ──────────────────────────────────────────────────────────
router.post("/archive-article/:id", verifyToken, isAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    const result = await db.query(
      "UPDATE published_articles SET status = 'archived' WHERE id = $1",
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Article not found" });
    }
    db.query(
      "INSERT INTO admin_actions (action_type, article_id) VALUES ($1, $2)",
      ["archive_article", id]
    );
    res.json({ success: true, message: `Article #${id} archived` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── RESTORE ARTICLE ──────────────────────────────────────────────────────────
router.post("/restore-article/:id", verifyToken, isAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    const result = await db.query(
      "UPDATE published_articles SET status = 'active' WHERE id = $1",
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Article not found" });
    }
    res.json({ success: true, message: `Article #${id} restored` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET ALL PUBLISHED (Admin) ────────────────────────────────────────────────
router.get("/published", isAdmin, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT pa.*, ns.phone AS reporter_phone
      FROM published_articles pa
      LEFT JOIN news_submissions ns ON pa.submission_id = ns.id
      WHERE pa.status = 'active'
      ORDER BY pa.published_date DESC
    `);
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching published articles:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── GET SINGLE PUBLISHED ─────────────────────────────────────────────────────
router.get("/published/:id", isAdmin, async (req, res) => {
  try {
    const result = await db.query(
      `SELECT pa.*, ns.phone AS reporter_phone, ns.message AS original_message
       FROM published_articles pa
       LEFT JOIN news_submissions ns ON pa.submission_id = ns.id
       WHERE pa.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Article not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error fetching article:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── EDIT LIVE ARTICLE ────────────────────────────────────────────────────────
router.put("/published/:id", isAdmin, async (req, res) => {
  const id = req.params.id;
  const { headline, content, category, image_url } = req.body;
  console.log(`📰 Editing live article #${id} by Admin ${req.user.id}`);

  try {
    const result = await db.query(
      `UPDATE published_articles
       SET headline = $1, content = $2, category = $3, image_url = $4
       WHERE id = $5`,
      [headline, content, category, image_url, id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Article not found" });
    }
    db.query(
      "INSERT INTO admin_actions (action_type, article_id, details) VALUES ($1, $2, $3)",
      ["edit_published", id, JSON.stringify({ headline, category, is_live_edit: true })]
    );
    res.json({ success: true, message: `Updated LIVE Article #${id}` });
  } catch (err) {
    console.error("❌ Edit error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// ─── HARD DELETE PUBLISHED ARTICLE ───────────────────────────────────────────
router.delete("/published/:id", isAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    const result = await db.query(
      "DELETE FROM published_articles WHERE id = $1",
      [id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Article not found" });
    }
    db.query(
      "INSERT INTO admin_actions (action_type, article_id) VALUES ($1, $2)",
      ["hard_delete_article", id]
    );
    res.json({ success: true, message: `Permanently deleted article #${id}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── REVERT TEXT SUBMISSION ───────────────────────────────────────────────────
router.post("/revert/text/:id", verifyToken, isAdmin, async (req, res) => {
  const id = req.params.id;
  try {
    // PostgreSQL doesn't support JOIN UPDATE — use two separate queries
    const subUpdate = await db.query(
      "UPDATE news_submissions SET status = 'pending' WHERE id = $1",
      [id]
    );
    await db.query(
      "UPDATE published_articles SET status = 'archived' WHERE submission_id = $1",
      [id]
    );

    if (subUpdate.rowCount === 0) {
      return res.status(404).json({ error: "Submission not found or not published" });
    }

    db.query(
      "INSERT INTO admin_actions (action_type, submission_id) VALUES ($1, $2)",
      ["revert_text", id]
    );
    res.json({ success: true, message: `Reverted text #${id}` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
