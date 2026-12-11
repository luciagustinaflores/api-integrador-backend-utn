import { Router } from "express"
import {
  getReservations,
  getReservationById,
  createReservation,
  replaceReservation,
  updateReservation,
  updateReservationStatus,
  deleteReservation
} from "../controllers/reservationsController.js"
import { authMiddleware } from "../middleware/authMiddleware.js"
import { validate } from "../middleware/validate.js"
import {
  reservationSchema,
  reservationPatchSchema,
  statusSchema
} from "../validators/reservationValidators.js"

const reservationsRouter = Router()

// TODAS LAS PETICIONES LLEGAN COMO http://localhost:3000/reservations
// Todas requieren estar logueado
reservationsRouter.use(authMiddleware)

reservationsRouter.get("/", getReservations)
reservationsRouter.get("/:id", getReservationById)
reservationsRouter.post("/", validate(reservationSchema), createReservation)
reservationsRouter.put("/:id", validate(reservationSchema), replaceReservation)
reservationsRouter.patch("/:id/status", validate(statusSchema), updateReservationStatus)
reservationsRouter.patch("/:id", validate(reservationPatchSchema), updateReservation)
reservationsRouter.delete("/:id", deleteReservation)

export { reservationsRouter }
