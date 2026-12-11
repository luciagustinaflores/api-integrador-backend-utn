// Carga habitaciones de ejemplo para probar la API
// Uso: npm run seed
import mongoose from "mongoose"
import { env } from "./config/env.js"
import { connectMongoDb } from "./config/connectMongoDb.js"
import { Room } from "./models/roomModel.js"

const rooms = [
  { number: "101", type: "simple", capacity: 1, pricePerNight: 35000, floor: 1, amenities: ["wifi", "tv"] },
  { number: "102", type: "doble", capacity: 2, pricePerNight: 50000, floor: 1, amenities: ["wifi", "tv", "aire acondicionado"] },
  { number: "103", type: "doble", capacity: 2, pricePerNight: 50000, floor: 1, amenities: ["wifi", "tv"] },
  { number: "201", type: "triple", capacity: 3, pricePerNight: 65000, floor: 2, amenities: ["wifi", "tv", "frigobar"] },
  { number: "202", type: "familiar", capacity: 4, pricePerNight: 80000, floor: 2, description: "Cama matrimonial + 2 camas individuales", amenities: ["wifi", "tv", "frigobar", "cuna a pedido"] },
  { number: "203", type: "familiar", capacity: 5, pricePerNight: 92000, floor: 2, description: "Dos ambientes, ideal para familias", amenities: ["wifi", "tv", "frigobar", "cocina"] },
  { number: "301", type: "suite", capacity: 2, pricePerNight: 120000, floor: 3, description: "Suite con jacuzzi y vista", amenities: ["wifi", "tv", "jacuzzi", "balcón"] }
]

await connectMongoDb(env.MONGO_URI)

for (const room of rooms) {
  await Room.updateOne({ number: room.number }, { $setOnInsert: room }, { upsert: true })
}

console.log(`✅ ${rooms.length} habitaciones cargadas (las existentes no se modificaron)`)
await mongoose.disconnect()
