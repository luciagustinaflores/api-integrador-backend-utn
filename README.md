# 🏨 API Reservas de Hotel

API REST para gestionar las habitaciones y reservas de un hotel. Permite consultar disponibilidad por fechas y tomar reservas **individuales, de grupos familiares y de grupos de viaje**, con varias habitaciones en una misma reserva.

Desarrollada con **Node.js, Express, MongoDB (Mongoose), JWT y Zod**.

## ✨ Funcionalidades

- Registro e inicio de sesión de usuarios con contraseñas encriptadas (bcrypt) y token JWT.
- Roles: `cliente` y `admin`.
- CRUD completo de **habitaciones** (lectura pública, escritura solo para admin).
- CRUD completo de **reservas** (cada cliente ve y gestiona solo las suyas; el admin ve todas).
- Consulta de **habitaciones disponibles** entre dos fechas.
- Reservas con **varias habitaciones** y lista de **huéspedes** (nombre, edad, documento).
- Cálculo automático de noches, cantidad de huéspedes y precio total.
- Reglas de negocio:
  - No se puede reservar una habitación ocupada en esas fechas (evita superposiciones).
  - La capacidad de las habitaciones debe alcanzar para todos los huéspedes.
  - Reservas `familiar` y `grupo` requieren al menos 2 huéspedes; `grupo` requiere nombre del grupo.
  - Debe haber al menos un huésped mayor de edad.
  - El ingreso no puede ser en el pasado y la estadía máxima es de 30 noches.
  - Una reserva cancelada o que ya comenzó no se puede modificar.
- Validación de datos con Zod y manejo centralizado de errores.

## 📁 Estructura del proyecto

```
src/
├── config/          # Variables de entorno y conexión a MongoDB
├── constants/       # Valores fijos (roles, tipos, estados)
├── controllers/     # Lógica de cada endpoint
├── middleware/      # Autenticación JWT, roles, validación y errores
├── models/          # Modelos de Mongoose (User, Room, Reservation)
├── routes/          # Definición de rutas
├── utils/           # Helpers (formato de respuestas, errores, fechas)
├── validators/      # Esquemas de validación con Zod
├── seed.js          # Carga habitaciones de ejemplo
└── index.js         # Punto de entrada
```

## 🚀 Instalación y ejecución

**Requisitos:** Node.js 20 o superior y una base de datos MongoDB (local o [MongoDB Atlas](https://www.mongodb.com/atlas)).

1. Clonar el repositorio e instalar dependencias:

   ```bash
   git clone https://github.com/<tu-usuario>/api-reservas-hotel.git
   cd api-reservas-hotel
   npm install
   ```

2. Crear el archivo `.env` a partir del ejemplo y completarlo:

   ```bash
   cp .env.example .env
   ```

   | Variable         | Descripción                                               |
   | ---------------- | --------------------------------------------------------- |
   | `PORT`           | Puerto del servidor (por defecto 3000)                    |
   | `MONGO_URI`      | Cadena de conexión a MongoDB                              |
   | `JWT_SECRET`     | Clave secreta para firmar los tokens                      |
   | `JWT_EXPIRES_IN` | Duración del token (ej: `1h`, `7d`)                       |
   | `ADMIN_EMAILS`   | Emails que al registrarse obtienen rol `admin` (con coma) |

3. (Opcional) Cargar habitaciones de ejemplo:

   ```bash
   npm run seed
   ```

4. Iniciar el servidor:

   ```bash
   npm run dev     # desarrollo (se reinicia con cada cambio)
   npm start       # producción
   ```

   La API queda en `http://localhost:3000`.

## 🔐 Autenticación

Las rutas protegidas requieren el header:

```
Authorization: Bearer <token>
```

El token se obtiene en `POST /auth/login`. Para tener un administrador, registrate con un email incluido en `ADMIN_EMAILS`.

## 📚 Endpoints

### Auth

| Método | Ruta             | Acceso  | Descripción                  |
| ------ | ---------------- | ------- | ---------------------------- |
| POST   | `/auth/register` | Público | Registrar usuario            |
| POST   | `/auth/login`    | Público | Iniciar sesión (devuelve JWT) |
| GET    | `/auth/profile`  | Logueado | Datos del usuario logueado  |

### Habitaciones

| Método | Ruta         | Acceso  | Descripción                                   |
| ------ | ------------ | ------- | --------------------------------------------- |
| GET    | `/rooms`     | Público | Listar habitaciones (con filtros)             |
| GET    | `/rooms/:id` | Público | Ver una habitación                            |
| POST   | `/rooms`     | Admin   | Crear habitación                              |
| PUT    | `/rooms/:id` | Admin   | Reemplazar habitación completa                |
| PATCH  | `/rooms/:id` | Admin   | Modificar algunos campos                      |
| DELETE | `/rooms/:id` | Admin   | Eliminar (solo si no tiene reservas activas)  |

Filtros de `GET /rooms`: `type`, `minCapacity`, `maxPrice`, y `checkIn` + `checkOut` para ver **solo las disponibles** en esas fechas.

```
GET /rooms?checkIn=2027-01-10&checkOut=2027-01-15&minCapacity=4
```

### Reservas (todas requieren token)

| Método | Ruta                         | Descripción                                        |
| ------ | ---------------------------- | -------------------------------------------------- |
| GET    | `/reservations`              | Listar reservas (cliente: propias, admin: todas)   |
| GET    | `/reservations/:id`          | Ver una reserva                                    |
| POST   | `/reservations`              | Crear reserva                                      |
| PUT    | `/reservations/:id`          | Reemplazar reserva completa                        |
| PATCH  | `/reservations/:id`          | Modificar algunos campos (revalida disponibilidad) |
| PATCH  | `/reservations/:id/status`   | Cambiar estado (cliente solo puede cancelar)       |
| DELETE | `/reservations/:id`          | Eliminar reserva                                   |

Filtros de `GET /reservations`: `status`, `type`, `from`, `to`, `page`, `limit`.

Estados: `pendiente` (por defecto) → `confirmada` (lo hace el admin) o `cancelada`.

## 🧪 Ejemplos

**Registro**

```json
POST /auth/register
{
  "name": "Ana Pérez",
  "email": "ana@mail.com",
  "password": "secreta123"
}
```

**Crear habitación (admin)**

```json
POST /rooms
{
  "number": "202",
  "type": "familiar",
  "capacity": 4,
  "pricePerNight": 80000,
  "floor": 2,
  "amenities": ["wifi", "tv", "frigobar"]
}
```

**Reserva de grupo familiar**

```json
POST /reservations
{
  "type": "familiar",
  "contact": { "name": "Ana Pérez", "email": "ana@mail.com", "phone": "+54 11 5555-1234" },
  "guests": [
    { "name": "Ana Pérez", "age": 40, "document": "30111222" },
    { "name": "Juan Gómez", "age": 42 },
    { "name": "Leo Gómez", "age": 8 }
  ],
  "rooms": ["<id de la habitación 202>"],
  "checkIn": "2027-01-10",
  "checkOut": "2027-01-15",
  "notes": "Necesitamos una cuna"
}
```

**Reserva de grupo de viaje (varias habitaciones)**

```json
POST /reservations
{
  "type": "grupo",
  "groupName": "Egresados 2026 - Colegio San Martín",
  "contact": { "name": "Carla Ruiz", "email": "carla@turismo.com", "phone": "1144445555" },
  "guests": [
    { "name": "Carla Ruiz", "age": 35 },
    { "name": "Tomás Díaz", "age": 18 },
    { "name": "Sofía López", "age": 18 },
    { "name": "Martín Sosa", "age": 19 },
    { "name": "Lucía Vera", "age": 18 }
  ],
  "rooms": ["<id 201>", "<id 102>"],
  "checkIn": "2027-02-01",
  "checkOut": "2027-02-04"
}
```

La respuesta incluye los datos calculados:

```json
{
  "success": true,
  "data": {
    "_id": "...",
    "type": "grupo",
    "nights": 3,
    "guestsCount": 5,
    "totalPrice": 345000,
    "status": "pendiente",
    "rooms": [ { "number": "201", "type": "triple", "capacity": 3, "pricePerNight": 65000 }, "..." ]
  },
  "message": "Reserva creada exitosamente"
}
```

**Cancelar una reserva**

```json
PATCH /reservations/:id/status
{ "status": "cancelada" }
```

## ⚠️ Formato de errores

Todas las respuestas de error tienen la misma forma:

```json
{
  "success": false,
  "error": [{ "origin": "checkOut", "message": "La fecha de salida debe ser posterior a la de ingreso" }],
  "message": "Error de validación"
}
```

| Código | Cuándo                                                     |
| ------ | ---------------------------------------------------------- |
| 400    | Datos inválidos, ID mal formado, JSON mal escrito          |
| 401    | Falta el token, es inválido o está vencido                 |
| 403    | Sin permiso (no es admin o la reserva es de otro usuario)  |
| 404    | Recurso o ruta inexistente                                 |
| 409    | Habitación ocupada, email ya registrado, número repetido   |
| 500    | Error interno del servidor                                 |
