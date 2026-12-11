import express from "express"
import cors from "cors"
import { env } from "./config/env.js"
import { connectMongoDb } from "./config/connectMongoDb.js"
import { authRouter } from "./routes/authRouter.js"
import { roomsRouter } from "./routes/roomsRouter.js"
import { reservationsRouter } from "./routes/reservationsRouter.js"
import { notFound, errorHandler } from "./middleware/errorHandler.js"

const app = express()

app.use(cors())
app.use(express.json())

// Estado de la API
app.get("/", (req, res) => {
  res.json({
    status: { ok: true, description: "API de reservas de hotel funcionando" }
  })
})

app.use("/auth", authRouter)
app.use("/rooms", roomsRouter)
app.use("/reservations", reservationsRouter)

// Siempre al final
app.use(notFound)
app.use(errorHandler)

const start = async () => {
  await connectMongoDb(env.MONGO_URI)
  app.listen(env.PORT, () => {
    console.log(`🚀 Servidor en http://localhost:${env.PORT}`)
  })
}

start()

export { app }
