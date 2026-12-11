import z from "zod"

const registerSchema = z.object({
  name: z.string("El nombre es obligatorio").trim().min(3, "El nombre debe tener al menos 3 caracteres"),
  email: z.string("El correo electrónico es obligatorio").trim().toLowerCase().pipe(z.email("El correo electrónico no es válido")),
  password: z
    .string("La contraseña es obligatoria")
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(72, "La contraseña no puede superar los 72 caracteres")
})

const loginSchema = z.object({
  email: z.string("El correo electrónico es obligatorio").trim().toLowerCase().pipe(z.email("El correo electrónico no es válido")),
  password: z.string("La contraseña es obligatoria").min(1, "La contraseña es obligatoria")
})

export { registerSchema, loginSchema }
