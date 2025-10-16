// models/Collection.js
const { Schema, model, Types } = require("mongoose");

const CollectionSchema = new Schema({
  userId: { type: Types.ObjectId, ref: "User", index: true, required: true },
  key: { type: String, required: true },
  title: { type: String, required: true },
  color: { type: String, default: null },
  position: { type: Number, default: 0 },
  archived: { type: Boolean, default: false },
}, { timestamps: true });

CollectionSchema.index({ userId: 1, key: 1 }, { unique: true });

module.exports = model("Collection", CollectionSchema);
