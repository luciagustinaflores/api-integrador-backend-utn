import dotenv from "dotenv"
dotenv.config()

// Variables obligatorias: si falta alguna, el servidor no arranca
const REQUIRED = ["MONGO_URI", "JWT_SECRET"]

const missing = REQUIRED.filter(key => !process.env[key])

if (missing.length > 0) {
  console.error(`Faltan variables de entorno: ${missing.join(", ")}`)
  console.error("Copiá el archivo .env.example como .env y completalo.")
  process.exit(1)
}

const env = {
  PORT: process.env.PORT || 3000,
  MONGO_URI: process.env.MONGO_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1h",
  // Los usuarios que se registren con alguno de estos emails serán administradores
  ADMIN_EMAILS: (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map(email => email.trim().toLowerCase())
    .filter(Boolean)
}

export { env }
