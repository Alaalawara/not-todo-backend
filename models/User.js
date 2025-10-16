// models/User.js
//User model and preferences.
const { Schema, model } = require("mongoose");

const UserSchema = new Schema({
  email: { type: String, unique: true, index: true, required: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  name: { type: String, default: "" },
  avatarUrl: { type: String, default: null },
  prefs: {
    defaultCollection: { type: String, default: "your-todos" },
    defaultBadge: { type: String, enum: ["red","orange","yellow","blue","green","grey"], default: "grey" },
    privacyMode: { type: Boolean, default: false },
    theme: { type: String, enum: ["light","dark","system"], default: "system" },
    cloudSyncedAt: { type: Date, default: null },
  },
  provider: { type: String, enum: ["password","google","apple","github"], default: "password" },
  lastLoginAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = model("User", UserSchema);
