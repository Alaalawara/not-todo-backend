// api/notes.js
//Create/update only within allowed collections.
const router = require("express").Router();
const auth = require("./_auth");
const Note = require("../models/Note");
const { ALLOWED_COLLECTIONS } = require("../lib/constants");

router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const { collectionKey, status, badge, bookmarked } = req.query;
    const q = { userId: req.user.id };
    if (collectionKey) q.collectionKey = collectionKey;
    if (status === "active") q.completed = false;
    if (status === "done") q.completed = true;
    if (badge) q.badge = badge;
    if (typeof bookmarked !== "undefined") q.bookmarked = bookmarked === "true";

    const items = await Note.find(q).sort({ createdAt: -1 });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post("/", async (req, res, next) => {
  try {
    const n = req.body;
    if (!ALLOWED_COLLECTIONS.includes(n.collectionKey)) {
      return res.status(400).json({ error: "collectionKey not allowed" });
    }
    const doc = await Note.create({
      userId: req.user.id,
      collectionKey: n.collectionKey,
      title: n.title || "",
      details: n.details || "",
      badge: n.badge || "grey",
      priority: n.priority ?? 3,
      completed: !!n.completed,
      archived: !!n.archived,
      bookmarked: !!n.bookmarked,
      revoked: !!n.revoked,
      createdAt: n.createdAt ? new Date(n.createdAt) : new Date(),
      updatedAt: n.updatedAt ? new Date(n.updatedAt) : null,
      completedAt: n.completedAt ? new Date(n.completedAt) : null,
      revokedAt: n.revokedAt ? new Date(n.revokedAt) : null,
      bookmarkedAt: n.bookmarkedAt ? new Date(n.bookmarkedAt) : null,
      clientId: n.clientId,
      history: [{ at: new Date(), op: "create" }],
    });
    res.json({ item: doc });
  } catch (e) { next(e); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const changes = { ...req.body };
    if (changes.collectionKey && !ALLOWED_COLLECTIONS.includes(changes.collectionKey)) {
      return res.status(400).json({ error: "collectionKey not allowed" });
    }
    if (changes.updatedAt === undefined) changes.updatedAt = new Date();

    const doc = await Note.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: changes, $push: { history: { at: new Date(), op: "update" } } },
      { new: true }
    );
    if (!doc) return res.status(404).json({ error: "not found" });
    res.json({ item: doc });
  } catch (e) { next(e); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await Note.deleteOne({ _id: req.params.id, userId: req.user.id });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
