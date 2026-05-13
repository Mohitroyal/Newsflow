const express = require("express");
const router = express.Router();
const db = require("../db");
const verifyToken = require("../middleware/authMiddleware");
const fs = require("fs");
const path = require("path");

const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// ─── Process base64 image ─────────────────────────────────────────────────────
const processBase64Image = (base64Str) => {
  if (!base64Str) return null;
  try {
    const parts = base64Str.split(",");
    if (parts.length === 2 && parts[0].startsWith("data:")) {
      const match = parts[0].match(/^data:([A-Za-z-+\/]+);base64$/);
      if (match) {
        let extension = match[1].split("/")[1] || "jpg";
        if (extension === "jpeg") extension = "jpg";
        const base64Data = parts[1].replace(/\s/g, "");
        const buffer = Buffer.from(base64Data, "base64");
        const filename = `news_${Date.now()}_${Math.floor(Math.random() * 1000)}.${extension}`;
        const filepath = path.join(uploadDir, filename);
        fs.writeFileSync(filepath, buffer);
        console.log("Saved image:", filename);
        return `/uploads/${filename}`;
      }
    }
  } catch (e) {
    console.error("Error saving base64 image:", e);
  }
  return null;
};

// ─── CREATE NEWS ──────────────────────────────────────────────────────────────
router.post("/", verifyToken, async (req, res) => {
  const { title, content, image_data } = req.body;
  const image_url = processBase64Image(image_data);
  try {
    await db.query(
      "INSERT INTO news (title, content, author_id, image_url) VALUES ($1, $2, $3, $4)",
      [title, content, req.user.id, image_url]
    );
    res.status(201).json({ message: "News created successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET ALL NEWS ─────────────────────────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const result = await db.query("SELECT * FROM news ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── DELETE NEWS ──────────────────────────────────────────────────────────────
router.delete("/:id", verifyToken, async (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin only" });
  }
  try {
    await db.query("DELETE FROM news WHERE id = $1", [req.params.id]);
    res.json({ message: "News deleted successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── UPDATE NEWS ──────────────────────────────────────────────────────────────
router.put("/:id", verifyToken, async (req, res) => {
  const newsId = req.params.id;
  const { title, content, image_data } = req.body;

  try {
    const existing = await db.query("SELECT * FROM news WHERE id = $1", [newsId]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ message: "News not found" });
    }
    const news = existing.rows[0];

    if (req.user.id !== news.author_id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized" });
    }

    let image_url = news.image_url;
    if (image_data && image_data.startsWith("data:image")) {
      const new_img = processBase64Image(image_data);
      if (new_img) image_url = new_img;
    }

    await db.query(
      "UPDATE news SET title = $1, content = $2, image_url = $3 WHERE id = $4",
      [title, content, image_url, newsId]
    );
    res.json({ message: "News updated successfully" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;