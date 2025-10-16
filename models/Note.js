// models/Note.js
//Note schema and idempotent clientId.
const { Schema, model, Types } = require("mongoose");

const NoteSchema = new Schema({
  userId: { type: Types.ObjectId, ref: "User", index: true, required: true },
  collectionKey: { type: String, index: true, required: true },

  title: { type: String, default: "" },
  details: { type: String, default: "" },
  badge: { type: String, enum: ["red","orange","yellow","blue","green","grey"], default: "grey" },
  priority: { type: Number, min: 1, max: 5, default: 3 },

  completed: { type: Boolean, default: false },
  archived: { type: Boolean, default: false },
  bookmarked: { type: Boolean, default: false },
  revoked: { type: Boolean, default: false },

  createdAt: { type: Date, required: true },
  updatedAt: { type: Date, default: null },
  completedAt: { type: Date, default: null },
  revokedAt: { type: Date, default: null },
  bookmarkedAt: { type: Date, default: null },

  clientId: { type: String, required: true, index: true },
  history: [{
    at: { type: Date, required: true },
    op: { type: String, enum: ["create","update","complete","reopen","archive","bookmark","unbookmark","delete"], required: true },
  }],
}, { timestamps: { createdAt: "createdOn", updatedAt: "updatedOn" } });

NoteSchema.index({ userId: 1, clientId: 1 }, { unique: true });
NoteSchema.index({ userId: 1, collectionKey: 1, createdAt: 1 });

module.exports = model("Note", NoteSchema);
