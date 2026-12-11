import mongoose from "mongoose"
import { Room } from "../models/roomModel.js"
import { Reservation } from "../models/reservationModel.js"
import { successResponse, AppError } from "../utils/index.js"

const findRoomOrFail = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("ID inválido, debería ser en formato ObjectId", 400)
  }
  const room = await Room.findById(id)
  if (!room) {
    throw new AppError("La habitación no existe", 404)
  }
  return room
}

// IDs de habitaciones ocupadas entre dos fechas (reservas no canceladas que se superponen)
const getOccupiedRoomIds = async (checkIn, checkOut, excludeReservationId = null) => {
  const query = {
    status: { $ne: "cancelada" },
    checkIn: { $lt: new Date(checkOut) },
    checkOut: { $gt: new Date(checkIn) }
  }
  if (excludeReservationId) query._id = { $ne: excludeReservationId }

  return Reservation.distinct("rooms", query)
}

// ==============================
// LISTAR HABITACIONES
// GET /rooms?type=&minCapacity=&maxPrice=&checkIn=&checkOut=
// Si se envían checkIn y checkOut, devuelve solo las disponibles en esas fechas
// ==============================

const getRooms = async (req, res) => {
  const { type, minCapacity, maxPrice, checkIn, checkOut } = req.query

  const filters = { active: true }
  if (type) filters.type = type
  if (minCapacity) filters.capacity = { $gte: Number(minCapacity) }
  if (maxPrice) filters.pricePerNight = { $lte: Number(maxPrice) }

  if (checkIn || checkOut) {
    const validDates = checkIn && checkOut && !isNaN(new Date(checkIn)) && !isNaN(new Date(checkOut))
    if (!validDates || new Date(checkOut) <= new Date(checkIn)) {
      throw new AppError("Para ver disponibilidad enviá checkIn y checkOut válidos (YYYY-MM-DD), con checkOut posterior a checkIn", 400)
    }
    filters._id = { $nin: await getOccupiedRoomIds(checkIn, checkOut) }
  }

  const rooms = await Room.find(filters).sort({ number: 1 })
  const totalCapacity = rooms.reduce((sum, room) => sum + room.capacity, 0)

  res.json(successResponse({ rooms, count: rooms.length, totalCapacity }, "Habitaciones recuperadas con éxito"))
}

// ==============================
// OBTENER UNA HABITACIÓN
// ==============================

const getRoomById = async (req, res) => {
  const room = await findRoomOrFail(req.params.id)
  res.json(successResponse(room, "Habitación recuperada con éxito"))
}

// ==============================
// CREAR HABITACIÓN (admin)
// ==============================

const createRoom = async (req, res) => {
  const exists = await Room.exists({ number: req.body.number })
  if (exists) {
    throw new AppError(`Ya existe la habitación ${req.body.number}`, 409)
  }

  const room = await Room.create(req.body)
  res.status(201).json(successResponse(room, "Habitación creada exitosamente"))
}

// ==============================
// REEMPLAZAR HABITACIÓN (PUT, admin)
// ==============================

const replaceRoom = async (req, res) => {
  const room = await findRoomOrFail(req.params.id)

  const duplicated = await Room.exists({ number: req.body.number, _id: { $ne: room._id } })
  if (duplicated) {
    throw new AppError(`Ya existe la habitación ${req.body.number}`, 409)
  }

  room.overwrite(req.body)
  await room.save()
  res.json(successResponse(room, "Habitación reemplazada con éxito"))
}

// ==============================
// ACTUALIZAR HABITACIÓN (PATCH, admin)
// ==============================

const updateRoom = async (req, res) => {
  const room = await findRoomOrFail(req.params.id)

  if (req.body.number) {
    const duplicated = await Room.exists({ number: req.body.number, _id: { $ne: room._id } })
    if (duplicated) {
      throw new AppError(`Ya existe la habitación ${req.body.number}`, 409)
    }
  }

  room.set(req.body)
  await room.save()
  res.json(successResponse(room, "Habitación actualizada con éxito"))
}

// ==============================
// ELIMINAR HABITACIÓN (admin)
// No se puede borrar si tiene reservas futuras activas
// ==============================

const deleteRoom = async (req, res) => {
  const room = await findRoomOrFail(req.params.id)

  const hasActiveReservations = await Reservation.exists({
    rooms: room._id,
    status: { $ne: "cancelada" },
    checkOut: { $gte: new Date() }
  })
  if (hasActiveReservations) {
    throw new AppError("La habitación tiene reservas activas. Podés desactivarla con PATCH { \"active\": false }", 409)
  }

  await room.deleteOne()
  res.json(successResponse(room, "Habitación eliminada con éxito"))
}

export { getRooms, getRoomById, createRoom, replaceRoom, updateRoom, deleteRoom, getOccupiedRoomIds }
