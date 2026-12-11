import mongoose from "mongoose"
import { RESERVATION_TYPES, RESERVATION_STATUS } from "../constants/index.js"

// Cada huésped de la reserva (útil para grupos familiares y de viaje)
const guestSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  age: { type: Number, required: true, min: 0 },
  document: { type: String, trim: true }
}, { _id: false })

// Persona de contacto / titular de la reserva
const contactSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, trim: true, lowercase: true },
  phone: { type: String, required: true, trim: true }
}, { _id: false })

const reservationSchema = new mongoose.Schema({
  type: { type: String, enum: RESERVATION_TYPES, required: true },
  groupName: { type: String, trim: true },
  contact: { type: contactSchema, required: true },
  guests: { type: [guestSchema], required: true },
  // Una reserva puede incluir varias habitaciones (grupos grandes)
  rooms: [{ type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true }],
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
  // Datos calculados por la API al crear/modificar
  nights: { type: Number, required: true },
  guestsCount: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  status: { type: String, enum: RESERVATION_STATUS, default: "pendiente" },
  notes: { type: String, trim: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }
}, {
  versionKey: false,
  timestamps: true
})

// Acelera la búsqueda de reservas que se superponen por habitación y fecha
reservationSchema.index({ rooms: 1, checkIn: 1, checkOut: 1 })

const Reservation = mongoose.model("Reservation", reservationSchema)

export { Reservation }
