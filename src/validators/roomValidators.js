import z from "zod"
import { ROOM_TYPES } from "../constants/index.js"

const roomSchema = z.object({
  number: z
    .string("El número de habitación debe ser un texto (ej: \"101\")")
    .trim()
    .min(1, "El número de habitación es obligatorio")
    .max(10, "El número de habitación no puede superar los 10 caracteres"),

  type: z.enum(ROOM_TYPES, `El tipo debe ser uno de: ${ROOM_TYPES.join(", ")}`),

  capacity: z
    .number("La capacidad debe ser un número")
    .int("La capacidad debe ser un número entero")
    .min(1, "La capacidad mínima es 1")
    .max(12, "La capacidad máxima es 12"),

  pricePerNight: z
    .number("El precio debe ser un número")
    .positive("El precio debe ser mayor a 0"),

  floor: z.number("El piso debe ser un número").int("El piso debe ser un número entero").optional(),

  description: z.string().trim().max(500, "La descripción no puede superar los 500 caracteres").optional(),

  amenities: z.array(z.string().trim().min(1), "amenities debe ser una lista de textos").optional(),

  active: z.boolean("active debe ser true o false").optional()
}).strict()

const roomPatchSchema = roomSchema
  .partial()
  .refine(data => Object.keys(data).length > 0, "Debes enviar al menos un campo para actualizar")

export { roomSchema, roomPatchSchema }
