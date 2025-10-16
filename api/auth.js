// api/auth.js
//Signup/login with default collections seeding and refresh cookie.
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Collection = require("../models/Collection");
const { ALLOWED_COLLECTIONS } = require("../lib/constants");

const signAccess = (user) =>
  jwt.sign({ sub: user._id, email: user.email }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES || "15m" });
const signRefresh = (user) =>
  jwt.sign({ sub: user._id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_REFRESH_EXPIRES || "30d" });

const setRefreshCookie = (res, token) => {
  res.cookie("refreshToken", token, {
    httpOnly: true, secure: true, sameSite: "lax", path: "/api/auth/refresh",
    maxAge: 1000 * 60 * 60 * 24 * 30,
  });
};

async function seedCollections(userId) {
  await Promise.all(
    ALLOWED_COLLECTIONS.map(key =>
      Collection.updateOne(
        { userId, key },
        { $setOnInsert: { userId, key, title: key.replace(/-/g," ").replace(/\b\w/g,c=>c.toUpperCase()) } },
        { upsert: true }
      )
    )
  );
}

router.post("/signup", async (req, res, next) => {
  try {
    const { email, password, name } = req.body;
    if (!email || !password) return res.status(400).json({ error: "email and password required" });
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) return res.status(409).json({ error: "email already in use" });
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({ email: email.toLowerCase(), passwordHash, name });
    await seedCollections(user._id);

    const access = signAccess(user);
    const refresh = signRefresh(user);
    setRefreshCookie(res, refresh);
    res.json({ accessToken: access, user: { id: user._id, email: user.email, name: user.name } });
  } catch (e) { next(e); }
});

router.post("/login", async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: "invalid credentials" });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "invalid credentials" });
    user.lastLoginAt = new Date();
    await user.save();
    await seedCollections(user._id);

    const access = signAccess(user);
    const refresh = signRefresh(user);
    setRefreshCookie(res, refresh);
    res.json({ accessToken: access, user: { id: user._id, email: user.email, name: user.name } });
  } catch (e) { next(e); }
});

router.post("/refresh", async (req, res) => {
  const token = req.cookies.refreshToken;
  if (!token) return res.status(401).json({ error: "no refresh" });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user) return res.status(401).json({ error: "user missing" });
    const access = signAccess(user);
    const refresh = signRefresh(user);
    setRefreshCookie(res, refresh);
    res.json({ accessToken: access });
  } catch (e) { res.status(401).json({ error: "invalid refresh" }); }
});

router.post("/logout", (req, res) => {
  res.clearCookie("refreshToken", { path: "/api/auth/refresh" });
  res.json({ ok: true });
});

router.get("/me", async (req, res) => {
  try {
    const hdr = req.headers.authorization || "";
    const token = hdr.startsWith("Bearer ") ? hdr.slice(7) : null;
    if (!token) return res.status(401).json({ error: "no token" });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub).select("_id email name prefs");
    if (!user) return res.status(401).json({ error: "user missing" });
    res.json({ user });
  } catch (e) { res.status(401).json({ error: "invalid token" }); }
});

module.exports = router;
