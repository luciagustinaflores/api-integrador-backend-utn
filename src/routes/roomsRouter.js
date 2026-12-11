import { Router } from "express"
import {
  getRooms,
  getRoomById,
  createRoom,
  replaceRoom,
  updateRoom,
  deleteRoom
} from "../controllers/roomsController.js"
import { authMiddleware, adminMiddleware } from "../middleware/authMiddleware.js"
import { validate } from "../middleware/validate.js"
import { roomSchema, roomPatchSchema } from "../validators/roomValidators.js"

const roomsRouter = Router()

// TODAS LAS PETICIONES LLEGAN COMO http://localhost:3000/rooms

// Públicas: cualquiera puede consultar habitaciones y disponibilidad
roomsRouter.get("/", getRooms)
roomsRouter.get("/:id", getRoomById)

// Solo administradores
roomsRouter.post("/", authMiddleware, adminMiddleware, validate(roomSchema), createRoom)
roomsRouter.put("/:id", authMiddleware, adminMiddleware, validate(roomSchema), replaceRoom)
roomsRouter.patch("/:id", authMiddleware, adminMiddleware, validate(roomPatchSchema), updateRoom)
roomsRouter.delete("/:id", authMiddleware, adminMiddleware, deleteRoom)

export { roomsRouter }
