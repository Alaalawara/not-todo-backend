// api/collections.js
//Only allow the 7 keys.
const router = require("express").Router();
const auth = require("./_auth");
const Collection = require("../models/Collection");
const { ALLOWED_COLLECTIONS } = require("../lib/constants");

router.use(auth);

router.get("/", async (req, res, next) => {
  try {
    const items = await Collection.find({ userId: req.user.id }).sort({ position: 1, createdAt: 1 });
    res.json({ items });
  } catch (e) { next(e); }
});

router.post("/", async (req, res, next) => {
  try {
    const { key, title, color } = req.body;
    if (!ALLOWED_COLLECTIONS.includes(key)) {
      return res.status(400).json({ error: "collection not allowed" });
    }
    const doc = await Collection.create({ userId: req.user.id, key, title: title || key, color });
    res.json({ item: doc });
  } catch (e) { next(e); }
});

router.patch("/:id", async (req, res, next) => {
  try {
    if (req.body.key && !ALLOWED_COLLECTIONS.includes(req.body.key)) {
      return res.status(400).json({ error: "collection not allowed" });
    }
    const doc = await Collection.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: req.body }, { new: true }
    );
    if (!doc) return res.status(404).json({ error: "not found" });
    res.json({ item: doc });
  } catch (e) { next(e); }
});

router.delete("/:id", async (req, res, next) => {
  try {
    await Collection.deleteOne({ _id: req.params.id, userId: req.user.id });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
