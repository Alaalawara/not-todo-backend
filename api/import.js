// api/import.js
//Bulk import endpoint you already tested; kept for scripted migrations.
const router = require("express").Router();
const auth = require("./_auth");
const Note = require("../models/Note");
const Collection = require("../models/Collection");
const { ALLOWED_COLLECTIONS } = require("../lib/constants");

router.use(auth);

router.post("/", async (req, res, next) => {
  try {
    const { collections = [], notes = [] } = req.body;

    // Ensure allowed collections only
    for (const c of collections) {
      const key = c.key || c;
      if (!ALLOWED_COLLECTIONS.includes(key)) {
        return res.status(400).json({ error: `collection ${key} not allowed` });
      }
      const title = c.title || key;
      await Collection.updateOne(
        { userId: req.user.id, key },
        { $setOnInsert: { userId: req.user.id, key, title } },
        { upsert: true }
      );
    }

    if (!Array.isArray(notes) || notes.length === 0) {
      return res.json({ ok: true, upserted: 0, modified: 0 });
    }

    const ops = notes
      .filter(n => ALLOWED_COLLECTIONS.includes(n.collectionKey))
      .map(n => ({
        updateOne: {
          filter: { userId: req.user.id, clientId: n.clientId },
          update: {
            $setOnInsert: {
              userId: req.user.id,
              clientId: n.clientId,
              collectionKey: n.collectionKey,
              createdAt: new Date(n.createdAt || Date.now()),
              history: [{ at: new Date(n.createdAt || Date.now()), op: "create" }],
            },
            $set: {
              title: n.title || "",
              details: n.details || "",
              badge: n.badge || "grey",
              priority: n.priority ?? 3,
              completed: !!n.completed,
              archived: !!n.archived,
              bookmarked: !!n.bookmarked,
              revoked: !!n.revoked,
              updatedAt: n.updatedAt ? new Date(n.updatedAt) : null,
              completedAt: n.completedAt ? new Date(n.completedAt) : null,
              bookmarkedAt: n.bookmarkedAt ? new Date(n.bookmarkedAt) : null,
              revokedAt: n.revokedAt ? new Date(n.revokedAt) : null,
            },
          },
          upsert: true,
        }
      }));

    const result = await Note.bulkWrite(ops, { ordered: false });
    res.json({ ok: true, upserted: result.upsertedCount || 0, modified: result.modifiedCount || 0 });
  } catch (e) { next(e); }
});

module.exports = router;
