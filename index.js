// index.js
require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./api/auth");
const collectionRoutes = require("./api/collections");
const noteRoutes = require("./api/notes");
const importRoutes = require("./api/import");
const migrateRoutes = require("./api/migrate");

const app = express();

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(cors({
  origin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"],
  credentials: true,
}));

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/collections", collectionRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/import", importRoutes);
app.use("/api/migrate", migrateRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || "Server error" });
});

const PORT = process.env.PORT || 3000;
mongoose.set("strictQuery", true);
mongoose.connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("Mongo connected");
    app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
  })
  .catch(err => {
    console.error("Mongo connection error:", err);
    process.exit(1);
  });
