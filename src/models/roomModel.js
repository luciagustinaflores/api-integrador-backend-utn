import mongoose from "mongoose"
import { ROOM_TYPES } from "../constants/index.js"

const roomSchema = new mongoose.Schema({
  number: { type: String, required: true, unique: true, trim: true },
  type: { type: String, enum: ROOM_TYPES, required: true },
  capacity: { type: Number, required: true, min: 1 },
  pricePerNight: { type: Number, required: true, min: 0 },
  floor: { type: Number },
  description: { type: String, trim: true },
  amenities: [{ type: String, trim: true }],
  // Una habitación inactiva (en mantenimiento, por ejemplo) no se puede reservar
  active: { type: Boolean, default: true }
}, {
  versionKey: false,
  timestamps: true
})

const Room = mongoose.model("Room", roomSchema)

export { Room }
