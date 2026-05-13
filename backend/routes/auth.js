const express = require("express");
const router = express.Router();
const db = require("../db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// ─── REGISTER ─────────────────────────────────────────────────────────────────
router.post("/register", async (req, res) => {
  console.log("Incoming Registration payload:", req.body);
  const { name, email, password, role, layout_preferences } = req.body;

  try {
    // Check if user already exists
    const existing = await db.query(
      "SELECT id FROM users WHERE email = $1",
      [email]
    );
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const prefsStr = layout_preferences ? JSON.stringify(layout_preferences) : null;
    const userRole = role || "user";

    await db.query(
      "INSERT INTO users (name, email, password, role, layout_preferences) VALUES ($1, $2, $3, $4, $5)",
      [name, email, hashedPassword, userRole, prefsStr]
    );

    res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Error in /register:", error.message);
    res.status(500).json({ error: error.message });
  }
});

// ─── LOGIN ────────────────────────────────────────────────────────────────────
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log("Login attempt for email:", email);

    const result = await db.query(
      "SELECT * FROM users WHERE email = $1",
      [email]
    );

    if (result.rows.length === 0) {
      console.warn("Login failed: User not found for email:", email);
      return res.status(400).json({ message: "User not found" });
    }

    const user = result.rows[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      console.warn("Login failed: Invalid password for:", email);
      return res.status(400).json({ message: "Invalid password" });
    }

    const secret = process.env.JWT_SECRET || "fallback_super_secret_key_123";
    const token = jwt.sign({ id: user.id, role: user.role }, secret, {
      expiresIn: "1d",
    });

    console.log("JWT generated. Login successful for:", email);
    res.json({
      message: "Login successful",
      token,
      role: user.role,
      layout_preferences: user.layout_preferences,
    });
  } catch (err) {
    console.error("Error in /login:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
});

module.exports = router;