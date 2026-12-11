import mongoose from "mongoose"
import { ROLES } from "../constants/index.js"

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ROLES, default: "cliente" }
}, {
  versionKey: false,
  timestamps: true
})

const User = mongoose.model("User", userSchema)

export { User }
