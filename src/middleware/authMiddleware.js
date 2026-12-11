import jwt from "jsonwebtoken"
import { env } from "../config/env.js"
import { errorResponse } from "../utils/index.js"

// Verifica el token JWT enviado en el header: Authorization: Bearer <token>
const authMiddleware = (req, res, next) => {
  const header = req.headers.authorization

  if (!header) {
    return res.status(401).json(errorResponse("Token requerido"))
  }

  const [type, token] = header.split(" ")

  if (type !== "Bearer" || !token) {
    return res.status(401).json(errorResponse("Formato de token inválido. Usá: Bearer <token>"))
  }

  try {
    const payload = jwt.verify(token, env.JWT_SECRET)
    // Dejamos los datos del usuario disponibles para los controladores
    req.user = { id: payload.id, name: payload.name, email: payload.email, role: payload.role }
    next()
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json(errorResponse("Token vencido, volvé a iniciar sesión"))
    }
    return res.status(401).json(errorResponse("Token inválido"))
  }
}

// Solo deja pasar a los administradores (usar DESPUÉS de authMiddleware)
const adminMiddleware = (req, res, next) => {
  if (req.user?.role !== "admin") {
    return res.status(403).json(errorResponse("Acceso permitido solo para administradores"))
  }
  next()
}

export { authMiddleware, adminMiddleware }
