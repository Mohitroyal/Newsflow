require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const helmet = require("helmet");
const compression = require("compression");
const rateLimit = require("express-rate-limit");

// ─── Secret Resolver (supports HF Spaces secrets & Docker secrets) ────────────
const getSecret = (name) => {
  if (process.env[name]) return process.env[name];
  try {
    const secretPath = `/run/secrets/${name}`;
    if (fs.existsSync(secretPath)) return fs.readFileSync(secretPath, "utf8").trim();
  } catch (e) {}
  return null;
};

// Parser for bundled HF secret (all vars in one `news_flow` secret)
if (process.env.news_flow) {
  process.env.news_flow.split(/\r?\n/).forEach((line) => {
    const part = line.trim();
    if (!part || part.startsWith("#")) return;
    const [key, ...valueParts] = part.split("=");
    const value = valueParts.join("=").trim();
    if (key && value) process.env[key.trim()] = value;
  });
}

// Inject resolved secrets
["DB_HOST", "DB_USER", "DB_NAME", "DB_PORT", "DB_PASSWORD", "JWT_SECRET",
 "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN"].forEach((name) => {
  const val = getSecret(name);
  if (val) process.env[name] = val;
});

console.log("─── ENVIRONMENT ───────────────────────────────");
console.log("DB_HOST    :", process.env.DB_HOST ? "SET" : "MISSING");
console.log("DB_USER    :", process.env.DB_USER ? "SET" : "MISSING");
console.log("DB_NAME    :", process.env.DB_NAME ? "SET" : "MISSING");
console.log("JWT_SECRET :", process.env.JWT_SECRET ? "SET (hidden)" : "MISSING ⚠️");
console.log("NODE_ENV   :", process.env.NODE_ENV || "development");
console.log("───────────────────────────────────────────────");

// ─── App Setup ────────────────────────────────────────────────────────────────
const app = express();

// ─── Production Hardening ─────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }, // allow loading images
}));
app.use(compression());

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limit each IP to 200 requests per windowMs
  message: "Too many requests from this IP, please try again later."
});
app.use("/api", limiter);

// CORS — allow configured frontend origin or all in development
const allowedOrigins = process.env.FRONTEND_URL
  ? process.env.FRONTEND_URL.split(",").map((o) => o.trim())
  : "*";

app.use(
  cors({
    origin: allowedOrigins === "*" ? "*" : (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS blocked: ${origin}`));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Serve uploaded images
const uploadsPath = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsPath)) fs.mkdirSync(uploadsPath, { recursive: true });
app.use("/uploads", express.static(uploadsPath));

// ─── Database ─────────────────────────────────────────────────────────────────
const db = require("./db");

// ─── Routes ───────────────────────────────────────────────────────────────────
const verifyToken    = require("./middleware/authMiddleware");
const authRoutes     = require("./routes/auth");
const newsRoutes     = require("./routes/news");
const adminRoutes    = require("./routes/admin");
const publicRoutes   = require("./routes/public");
const whatsappRoutes = require("./routes/whatsapp");
const settingsRoutes = require("./routes/settings");

app.use("/api",           authRoutes);
app.use("/api/news",      newsRoutes);
app.use("/api/admin",     verifyToken, adminRoutes);
app.use("/api/public",    publicRoutes);
app.use("/api/whatsapp",  whatsappRoutes);
app.use("/api/settings",  settingsRoutes);

// Protected check route
app.get("/api/protected", verifyToken, (req, res) =>
  res.json({ message: "Protected route OK", user: req.user })
);

// Health check (required by HF Spaces)
app.get("/", (req, res) =>
  res.json({
    status: "ok",
    service: "NewsFlow Backend",
    version: "2.0.0",
    timestamp: new Date().toISOString(),
  })
);

app.get("/health", (req, res) => res.json({ status: "ok" }));

// ─── Error Handling ───────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: "Route not found" }));

app.use((err, req, res, next) => {
  console.error("❌ Unhandled Error:", err.stack || err.message);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 7860;

db.initializeDatabase().then(() => {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 NewsFlow backend running on port ${PORT}`);
    console.log(`   Environment: ${process.env.NODE_ENV || "development"}`);
  });
}).catch((err) => {
  console.error("❌ Fatal Error: Database initialization failed. Server not started.");
  process.exit(1);
});
