import { Router } from "express"
import { registerUser, loginUser, getProfile } from "../controllers/authController.js"
import { validate } from "../middleware/validate.js"
import { authMiddleware } from "../middleware/authMiddleware.js"
import { registerSchema, loginSchema } from "../validators/userValidators.js"

const authRouter = Router()

// TODAS LAS PETICIONES LLEGAN COMO http://localhost:3000/auth

authRouter.post("/register", validate(registerSchema), registerUser)
authRouter.post("/login", validate(loginSchema), loginUser)
authRouter.get("/profile", authMiddleware, getProfile)

export { authRouter }
