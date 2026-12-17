// ─────────────────────────────────────────────────────────────
//  server.js  —  Express + MongoDB Atlas entry point
// ─────────────────────────────────────────────────────────────

import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

// ── Route imports ───────────────────────────────────────────
import hospitalRoutes from "./routes/hospital.js";
import aiRoutes from "./routes/ai.js";
import uploadRoutes from "./routes/upload.js";
import authRoutes from "./routes/auth.js";
import { hasBrevoCredentials } from "./services/auth.js";

// ── Config ──────────────────────────────────────────────────
const PORT = process.env.PORT || 5001;

function normalizeMongoUri(raw) {
  if (typeof raw !== "string") return "";
  let v = raw.replace(/^\uFEFF/, "").replace(/\u00a0/g, "").replace(/[\r\n]/g, "").trim();
  const pairs = [
    ['"', '"'],
    ["'", "'"],
  ];
  for (const [a, b] of pairs) {
    if (v.startsWith(a) && v.endsWith(b) && v.length >= 2) {
      v = v.slice(1, -1).trim();
      break;
    }
  }
  return v;
}

const MONGODB_URI = normalizeMongoUri(process.env.MONGODB_URI);
let lastDbError = null;

if (!MONGODB_URI) {
  console.error("❌  MONGODB_URI is not defined in the environment");
}

// ── Express App ─────────────────────────────────────────────
const app = express();

// Middleware
app.use(cors({
  origin: function (origin, callback) {
    const allowedOrigins = [
      "http://localhost:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3000",
      "http://127.0.0.1:3001",
      "https://medicore-eg7u87sqw-yugp6488-4479s-projects.vercel.app"
    ];
    
    // Add dynamically configured frontend URL if provided
    if (process.env.FRONTEND_URL) {
      allowedOrigins.push(process.env.FRONTEND_URL);
    }

    // Allow requests with no origin (like mobile apps, curl, or Postman)
    if (!origin) return callback(null, true);

    if (
      allowedOrigins.indexOf(origin) !== -1 ||
      /^https:\/\/[\w.-]+\.vercel\.app$/.test(origin)
    ) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Health-check route ──────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    ...(lastDbError ? { database_error: lastDbError } : {}),
  });
});

function dbUnavailableMessage() {
  if (!MONGODB_URI) return "MONGODB_URI is not set on the server.";
  if (lastDbError) return `Database connection failed. ${lastDbError}`;
  return "Database is not connected yet. Wait a few seconds and try again.";
}

// Answer immediately when Mongo is still connecting. Otherwise OTP requests
// sit in Mongoose's buffer until the browser shows "Failed to fetch".
app.use((req, res, next) => {
  if (mongoose.connection.readyState === 1) return next();
  const status = !MONGODB_URI || lastDbError ? 500 : 503;
  return res.status(status).json({ error: dbUnavailableMessage() });
});

// ── Mount routes ────────────────────────────────────────────
app.use("/api/hospital", hospitalRoutes);
app.use("/api/auth", authRoutes);
app.use("/api", aiRoutes);
app.use("/api", uploadRoutes);

// ── MongoDB Connection & Server Start ──────────────────────
function logRoutes() {
  console.log("📋  Routes:");
  console.log("   GET  /api/health");
  console.log("   POST /api/auth/send-otp");
  console.log("   POST /api/auth/verify-otp");
  console.log("   GET  /api/hospital/departments");
  console.log("   POST /api/hospital/patients");
  console.log("   GET  /api/hospital/patients/:id");
  console.log("   PATCH /api/hospital/patients/:id");
  console.log("   GET  /api/hospital/patients/:id/queue");
  console.log("   GET  /api/hospital/doctor-dashboard");
  console.log("   PATCH /api/hospital/doctors/:id");
  console.log("   GET  /api/hospital/visit-history");
  console.log("   POST /api/hospital/visit-history");
  console.log("   GET  /api/hospital/patient-history");
  console.log("   GET  /api/hospital/admin/daily-records");
  console.log("   GET  /api/hospital/admin/doctor-availability");
  console.log("   GET  /api/hospital/admin/db-logs");
  console.log("   POST /api/triage-analysis");
  console.log("   POST /api/analyze-report");
  console.log("   POST /api/upload");
}

// Bind 0.0.0.0 before Mongo connects. Render routes to IPv4; waiting on
// Atlas (or binding IPv6 only) leaves the proxy with no response, and the
// browser reports that as "Failed to fetch".
app.listen(PORT, "0.0.0.0", () => {
  console.log(`🚀  Server running on http://0.0.0.0:${PORT}`);
  logRoutes();
});

function publicDbError(message) {
  return String(message || "Unknown database error").replace(
    /mongodb(?:\+srv)?:\/\/\S+/gi,
    "mongodb://***",
  );
}

async function connectMongo() {
  if (!MONGODB_URI) return;
  try {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect().catch(() => {});
    }
    // family: 4 — Render often cannot reach Atlas over IPv6.
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      family: 4,
    });
    lastDbError = null;
    console.log("✅  Connected to MongoDB Atlas");
    console.log(
      `📧 Brevo (OTP mail): ${hasBrevoCredentials() ? "API key detected" : "⚠ MISSING — set BREVO_API_KEY on Render & redeploy"}`,
    );
  } catch (err) {
    lastDbError = publicDbError(err.message);
    console.error("❌  MongoDB connection error:", lastDbError);
    setTimeout(connectMongo, 5000);
  }
}

function start() {
  connectMongo();
}

// Graceful shutdown
process.on("SIGINT", async () => {
  await mongoose.disconnect();
  console.log("\n🛑  MongoDB disconnected — server shutting down");
  process.exit(0);
});

start();
