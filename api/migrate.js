// api/migrate.js
//One-shot “browser to cloud” migration keyed strictly to the 7 collections.
const router = require("express").Router();
const auth = require("./_auth");
const Note = require("../models/Note");
const Collection = require("../models/Collection");
const User = require("../models/User");
const { ALLOWED_COLLECTIONS } = require("../lib/constants");

router.use(auth);

router.post("/", async (req, res, next) => {
  try {
    const payload = req.body || {};
    const data = payload.data || {};

    // Validate keys
    for (const k of Object.keys(data)) {
      if (!ALLOWED_COLLECTIONS.includes(k)) {
        return res.status(400).json({ error: `unknown collection ${k}` });
      }
    }

    // Ensure all 7 collections
    await Promise.all(
      ALLOWED_COLLECTIONS.map(key =>
        Collection.updateOne(
          { userId: req.user.id, key },
          { $setOnInsert: { userId: req.user.id, key, title: key.replace(/-/g," ").replace(/\b\w/g,c=>c.toUpperCase()) } },
          { upsert: true }
        )
      )
    );

    // Build bulk ops
    const ops = [];
    for (const key of ALLOWED_COLLECTIONS) {
      const list = Array.isArray(data[key]) ? data[key] : [];
      for (const n of list) {
        const clientId = n.clientId || n.id;
        if (!clientId) continue;
        ops.push({
          updateOne: {
            filter: { userId: req.user.id, clientId },
            update: {
              $setOnInsert: {
                userId: req.user.id,
                clientId,
                collectionKey: key,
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
              }
            },
            upsert: true
          }
        });
      }
    }

    const result = ops.length ? await Note.bulkWrite(ops, { ordered: false }) : { upsertedCount: 0, modifiedCount: 0 };
    await User.updateOne({ _id: req.user.id }, { $set: { "prefs.cloudSyncedAt": new Date() } });
    res.json({ ok: true, upserted: result.upsertedCount || 0, modified: result.modifiedCount || 0 });
  } catch (e) { next(e); }
});

module.exports = router;
