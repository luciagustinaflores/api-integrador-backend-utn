import { errorResponse } from "../utils/index.js"

// Rutas que no existen
const notFound = (req, res) => {
  res.status(404).json(errorResponse(`No existe la ruta ${req.method} ${req.originalUrl}`))
}

// Manejo centralizado de errores.
// Express 5 envía acá automáticamente los errores de los controladores async.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  // JSON mal formado en el body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json(errorResponse("El body no es un JSON válido"))
  }

  // ID con formato incorrecto (no es ObjectId)
  if (err.name === "CastError") {
    return res.status(400).json(errorResponse(`Valor inválido para el campo ${err.path}`))
  }

  // Validaciones del esquema de Mongoose
  if (err.name === "ValidationError") {
    const errors = Object.values(err.errors).map(e => ({ origin: e.path, message: e.message }))
    return res.status(400).json(errorResponse("Error de validación", errors))
  }

  // Clave duplicada (índice unique)
  if (err.code === 11000) {
    return res.status(409).json(errorResponse("El registro ya existe", err.keyValue))
  }

  // Errores propios lanzados con AppError
  if (err.status) {
    return res.status(err.status).json(errorResponse(err.message, err.details))
  }

  console.error(err)
  res.status(500).json(errorResponse("Error interno del servidor"))
}

export { notFound, errorHandler }
