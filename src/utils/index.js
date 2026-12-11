// Formato común para todas las respuestas de la API

const successResponse = (data, message) => {
  return {
    success: true,
    data,
    message
  }
}

const errorResponse = (message, error = null) => {
  return {
    success: false,
    error,
    message
  }
}

// Error con código HTTP, para lanzarlo desde los controladores
// y que lo responda el middleware de errores
class AppError extends Error {
  constructor(message, status = 500, details = null) {
    super(message)
    this.status = status
    this.details = details
  }
}

// Convierte los errores de Zod a un formato simple: [{ origin, message }]
const formatZodErrors = (zodError) => {
  return zodError.issues.map(e => ({
    origin: e.path.length ? e.path.join(".") : "body",
    message: e.code === "unrecognized_keys"
      ? `Campos no permitidos: ${e.keys.join(", ")}`
      : e.message
  }))
}

// Cantidad de noches entre dos fechas
const countNights = (checkIn, checkOut) => {
  const MS_PER_DAY = 1000 * 60 * 60 * 24
  return Math.round((new Date(checkOut) - new Date(checkIn)) / MS_PER_DAY)
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

export { successResponse, errorResponse, AppError, formatZodErrors, countNights, escapeRegex }
