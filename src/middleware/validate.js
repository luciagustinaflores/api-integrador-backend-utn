import { errorResponse, formatZodErrors } from "../utils/index.js"

// Recibe un esquema de Zod y valida el body antes de llegar al controlador
const validate = (schema) => (req, res, next) => {
  const validation = schema.safeParse(req.body ?? {})

  if (!validation.success) {
    return res.status(400).json(errorResponse("Error de validación", formatZodErrors(validation.error)))
  }

  // Reemplazamos el body por los datos ya limpios (trim, toLowerCase, etc.)
  req.body = validation.data
  next()
}

export { validate }
