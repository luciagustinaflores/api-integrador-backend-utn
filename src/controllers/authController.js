import bcryptjs from "bcryptjs"
import jwt from "jsonwebtoken"
import { User } from "../models/userModel.js"
import { env } from "../config/env.js"
import { successResponse, AppError } from "../utils/index.js"

// ==============================
// REGISTRAR USUARIO
// ==============================

const registerUser = async (req, res) => {
  const { name, email, password } = req.body // ya validado con Zod

  const foundUser = await User.findOne({ email })
  if (foundUser) {
    throw new AppError("Este correo ya se encuentra en uso", 409)
  }

  const passwordHash = await bcryptjs.hash(password, 10)
  const role = env.ADMIN_EMAILS.includes(email) ? "admin" : "cliente"

  const newUser = await User.create({ name, email, password: passwordHash, role })

  // Nunca devolvemos la contraseña
  const userResponse = newUser.toObject()
  delete userResponse.password

  res.status(201).json(successResponse(userResponse, "Usuario creado exitosamente"))
}

// ==============================
// INICIAR SESIÓN
// ==============================

const loginUser = async (req, res) => {
  const { email, password } = req.body

  const foundUser = await User.findOne({ email })

  // Mismo mensaje si no existe el email o la contraseña es incorrecta
  const validPassword = foundUser && await bcryptjs.compare(password, foundUser.password)
  if (!validPassword) {
    throw new AppError("Credenciales inválidas", 401)
  }

  const token = jwt.sign(
    { id: foundUser._id, name: foundUser.name, email: foundUser.email, role: foundUser.role },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  )

  res.json(successResponse({ token }, "Login exitoso"))
}

// ==============================
// PERFIL DEL USUARIO LOGUEADO
// ==============================

const getProfile = async (req, res) => {
  const user = await User.findById(req.user.id).select("-password")
  if (!user) {
    throw new AppError("Usuario no encontrado", 404)
  }

  res.json(successResponse(user, "Perfil recuperado con éxito"))
}

export { registerUser, loginUser, getProfile }
