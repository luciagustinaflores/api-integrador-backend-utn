import mongoose from "mongoose"
import { Reservation } from "../models/reservationModel.js"
import { Room } from "../models/roomModel.js"
import { getOccupiedRoomIds } from "./roomsController.js"
import { reservationSchema } from "../validators/reservationValidators.js"
import { successResponse, AppError, formatZodErrors, countNights } from "../utils/index.js"

const POPULATE_ROOMS = { path: "rooms", select: "number type capacity pricePerNight" }

const isAdmin = (user) => user.role === "admin"

// Busca la reserva y verifica que pertenezca al usuario (o que sea admin)
const findReservationOrFail = async (id, user) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError("ID inválido, debería ser en formato ObjectId", 400)
  }

  const reservation = await Reservation.findById(id)
  if (!reservation) {
    throw new AppError("La reserva no existe", 404)
  }

  if (!isAdmin(user) && reservation.createdBy.toString() !== user.id) {
    throw new AppError("No tenés permiso para acceder a esta reserva", 403)
  }

  return reservation
}

// Verifica habitaciones, capacidad y disponibilidad, y calcula noches y precio total.
// Se usa al crear, reemplazar (PUT) y actualizar (PATCH).
const prepareReservation = async (data, excludeReservationId = null) => {
  // 1. Las habitaciones existen y están activas
  const rooms = await Room.find({ _id: { $in: data.rooms }, active: true })
  if (rooms.length !== data.rooms.length) {
    const found = rooms.map(room => room._id.toString())
    const missing = data.rooms.filter(id => !found.includes(id))
    throw new AppError("Algunas habitaciones no existen o no están habilitadas", 404, missing)
  }

  // 2. Entran todos los huéspedes
  const capacity = rooms.reduce((sum, room) => sum + room.capacity, 0)
  if (data.guests.length > capacity) {
    throw new AppError(
      `Las habitaciones elegidas tienen capacidad para ${capacity} personas y la reserva tiene ${data.guests.length} huéspedes`,
      400
    )
  }

  // 3. Ninguna habitación está ocupada en esas fechas
  const occupied = (await getOccupiedRoomIds(data.checkIn, data.checkOut, excludeReservationId))
    .map(id => id.toString())
  const unavailable = rooms.filter(room => occupied.includes(room._id.toString()))
  if (unavailable.length > 0) {
    throw new AppError(
      "Algunas habitaciones no están disponibles en esas fechas",
      409,
      unavailable.map(room => room.number)
    )
  }

  // 4. Datos calculados
  const nights = countNights(data.checkIn, data.checkOut)
  const pricePerNight = rooms.reduce((sum, room) => sum + room.pricePerNight, 0)

  return {
    ...data,
    nights,
    guestsCount: data.guests.length,
    totalPrice: nights * pricePerNight
  }
}

// Convierte un documento de reserva al formato del body (para combinar con un PATCH)
const toInput = (reservation) => {
  const obj = reservation.toObject()
  return {
    type: obj.type,
    groupName: obj.groupName,
    contact: obj.contact,
    guests: obj.guests,
    rooms: obj.rooms.map(id => id.toString()),
    checkIn: obj.checkIn.toISOString().slice(0, 10),
    checkOut: obj.checkOut.toISOString().slice(0, 10),
    notes: obj.notes
  }
}

const removeUndefined = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined))

const ensureEditable = (reservation) => {
  if (reservation.status === "cancelada") {
    throw new AppError("No se puede modificar una reserva cancelada", 409)
  }

  const today = new Date().toISOString().slice(0, 10)
  if (reservation.checkIn.toISOString().slice(0, 10) < today) {
    throw new AppError("No se puede modificar una reserva que ya comenzó. Solo se puede cancelar", 409)
  }
}

// ==============================
// LISTAR RESERVAS
// Clientes: solo las propias. Admin: todas.
// GET /reservations?status=&type=&from=&to=&page=&limit=
// ==============================

const getReservations = async (req, res) => {
  const { status, type, from, to } = req.query
  const page = Math.max(Number(req.query.page) || 1, 1)
  const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 100)

  const filters = {}
  if (!isAdmin(req.user)) filters.createdBy = req.user.id
  if (status) filters.status = status
  if (type) filters.type = type
  // Reservas que tienen al menos una noche dentro del rango [from, to]
  if (from) filters.checkOut = { $gt: new Date(from) }
  if (to) filters.checkIn = { $lt: new Date(to) }

  const [reservations, total] = await Promise.all([
    Reservation.find(filters)
      .sort({ checkIn: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate(POPULATE_ROOMS),
    Reservation.countDocuments(filters)
  ])

  res.json(successResponse(
    { reservations, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } },
    "Reservas recuperadas con éxito"
  ))
}

// ==============================
// OBTENER UNA RESERVA
// ==============================

const getReservationById = async (req, res) => {
  const reservation = await findReservationOrFail(req.params.id, req.user)
  await reservation.populate(POPULATE_ROOMS)
  res.json(successResponse(reservation, "Reserva recuperada con éxito"))
}

// ==============================
// CREAR RESERVA
// ==============================

const createReservation = async (req, res) => {
  const data = await prepareReservation(req.body)

  const reservation = await Reservation.create({ ...data, createdBy: req.user.id })
  await reservation.populate(POPULATE_ROOMS)

  res.status(201).json(successResponse(reservation, "Reserva creada exitosamente"))
}

// ==============================
// REEMPLAZAR RESERVA COMPLETA (PUT)
// ==============================

const replaceReservation = async (req, res) => {
  const reservation = await findReservationOrFail(req.params.id, req.user)
  ensureEditable(reservation)

  const data = await prepareReservation(req.body, reservation._id)

  reservation.overwrite({
    ...data,
    status: reservation.status,
    createdBy: reservation.createdBy
  })
  await reservation.save()
  await reservation.populate(POPULATE_ROOMS)

  res.json(successResponse(reservation, "Reserva reemplazada con éxito"))
}

// ==============================
// ACTUALIZAR RESERVA (PATCH)
// Se combina con los datos actuales y se vuelve a validar todo
// (por ejemplo, si solo cambia checkOut hay que verificar disponibilidad otra vez)
// ==============================

const updateReservation = async (req, res) => {
  const reservation = await findReservationOrFail(req.params.id, req.user)
  ensureEditable(reservation)

  const merged = removeUndefined({ ...toInput(reservation), ...req.body })
  const validation = reservationSchema.safeParse(merged)
  if (!validation.success) {
    throw new AppError("Error de validación", 400, formatZodErrors(validation.error))
  }

  const data = await prepareReservation(validation.data, reservation._id)

  reservation.set(data)
  await reservation.save()
  await reservation.populate(POPULATE_ROOMS)

  res.json(successResponse(reservation, "Reserva actualizada con éxito"))
}

// ==============================
// CAMBIAR ESTADO (PATCH /reservations/:id/status)
// Cliente: solo puede cancelar. Admin: cualquier estado.
// ==============================

const updateReservationStatus = async (req, res) => {
  const reservation = await findReservationOrFail(req.params.id, req.user)
  const { status } = req.body

  if (!isAdmin(req.user) && status !== "cancelada") {
    throw new AppError("Solo podés cancelar tus reservas. La confirmación la realiza el hotel", 403)
  }

  if (reservation.status === "cancelada" && status !== "cancelada") {
    // Reactivar una reserva cancelada: verificar que las habitaciones sigan libres
    await prepareReservation(toInput(reservation), reservation._id)
  }

  reservation.status = status
  await reservation.save()

  res.json(successResponse(reservation, `Reserva ${status}`))
}

// ==============================
// ELIMINAR RESERVA
// ==============================

const deleteReservation = async (req, res) => {
  const reservation = await findReservationOrFail(req.params.id, req.user)
  await reservation.deleteOne()

  res.json(successResponse(reservation, "Reserva eliminada con éxito"))
}

export {
  getReservations,
  getReservationById,
  createReservation,
  replaceReservation,
  updateReservation,
  updateReservationStatus,
  deleteReservation
}
