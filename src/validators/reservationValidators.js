import z from "zod"
import mongoose from "mongoose"
import {
  RESERVATION_TYPES,
  RESERVATION_STATUS,
  MAX_GUESTS_PER_RESERVATION,
  MAX_NIGHTS
} from "../constants/index.js"
import { countNights } from "../utils/index.js"

const objectId = z
  .string("El ID de la habitación debe ser un texto")
  .refine(id => mongoose.isValidObjectId(id), "ID de habitación inválido")

const guestSchema = z.object({
  name: z.string("El nombre del huésped es obligatorio").trim().min(2, "El nombre del huésped debe tener al menos 2 caracteres"),
  age: z
    .number("La edad debe ser un número")
    .int("La edad debe ser un número entero")
    .min(0, "La edad no puede ser negativa")
    .max(120, "La edad no es válida"),
  document: z.string().trim().max(20, "El documento no puede superar los 20 caracteres").optional()
})

const contactSchema = z.object({
  name: z.string("El nombre de contacto es obligatorio").trim().min(3, "El nombre de contacto debe tener al menos 3 caracteres"),
  email: z.string("El email de contacto es obligatorio").trim().toLowerCase().pipe(z.email("El email de contacto no es válido")),
  phone: z
    .string("El teléfono es obligatorio")
    .trim()
    .regex(/^\+?[\d\s-]{6,20}$/, "El teléfono no es válido")
}, "Los datos de contacto (contact) son obligatorios")

// Fecha en formato YYYY-MM-DD
const dateField = (label) => z
  .string(`${label} es obligatoria`)
  .regex(/^\d{4}-\d{2}-\d{2}$/, `${label} debe tener el formato YYYY-MM-DD`)
  // new Date("2027-02-30") no falla: lo convierte en 2 de marzo. Por eso comparamos ida y vuelta
  .refine(value => {
    const date = new Date(value)
    return !isNaN(date) && date.toISOString().slice(0, 10) === value
  }, `${label} no es una fecha válida`)

const baseReservationSchema = z.object({
  type: z.enum(RESERVATION_TYPES, `El tipo de reserva debe ser uno de: ${RESERVATION_TYPES.join(", ")}`),
  groupName: z.string().trim().min(2, "El nombre del grupo debe tener al menos 2 caracteres").max(100).optional(),
  contact: contactSchema,
  guests: z
    .array(guestSchema, "guests debe ser una lista de huéspedes")
    .min(1, "Debe haber al menos un huésped")
    .max(MAX_GUESTS_PER_RESERVATION, `Una reserva no puede superar los ${MAX_GUESTS_PER_RESERVATION} huéspedes`),
  rooms: z
    .array(objectId, "rooms debe ser una lista de IDs de habitaciones")
    .min(1, "Debe seleccionar al menos una habitación")
    .refine(ids => new Set(ids).size === ids.length, "Hay habitaciones repetidas"),
  checkIn: dateField("La fecha de ingreso (checkIn)"),
  checkOut: dateField("La fecha de salida (checkOut)"),
  notes: z.string().trim().max(500, "Las notas no pueden superar los 500 caracteres").optional()
}).strict()

// Reglas que relacionan varios campos entre sí
const reservationRules = (data, ctx) => {
  const today = new Date().toISOString().slice(0, 10)

  if (data.checkIn < today) {
    ctx.addIssue({ code: "custom", path: ["checkIn"], message: "La fecha de ingreso no puede ser anterior a hoy" })
  }

  const nights = countNights(data.checkIn, data.checkOut)
  if (nights < 1) {
    ctx.addIssue({ code: "custom", path: ["checkOut"], message: "La fecha de salida debe ser posterior a la de ingreso" })
  } else if (nights > MAX_NIGHTS) {
    ctx.addIssue({ code: "custom", path: ["checkOut"], message: `La estadía no puede superar las ${MAX_NIGHTS} noches` })
  }

  if (!data.guests.some(guest => guest.age >= 18)) {
    ctx.addIssue({ code: "custom", path: ["guests"], message: "Debe haber al menos un huésped mayor de edad" })
  }

  if (data.type !== "individual" && data.guests.length < 2) {
    ctx.addIssue({ code: "custom", path: ["guests"], message: `Una reserva de tipo "${data.type}" debe tener al menos 2 huéspedes` })
  }

  if (data.type === "grupo" && !data.groupName) {
    ctx.addIssue({ code: "custom", path: ["groupName"], message: "Las reservas de grupo deben indicar el nombre del grupo" })
  }
}

// Crear o reemplazar (PUT): todos los campos
const reservationSchema = baseReservationSchema.superRefine(reservationRules)

// Actualización parcial (PATCH): se valida el formato de lo que llega.
// Después, en el controlador, se combina con la reserva actual y se valida completa con reservationSchema.
const reservationPatchSchema = baseReservationSchema
  .partial()
  .refine(data => Object.keys(data).length > 0, "Debes enviar al menos un campo para actualizar")

const statusSchema = z.object({
  status: z.enum(RESERVATION_STATUS, `El estado debe ser uno de: ${RESERVATION_STATUS.join(", ")}`)
}).strict()

export { reservationSchema, reservationPatchSchema, statusSchema }
