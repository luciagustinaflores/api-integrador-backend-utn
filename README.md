API REST para gestionar reservas de hotel

API hecha con Node.js, Express y MongoDB (Mongoose) que permite consultar habitaciones y su disponibilidad, y tomar reservas individuales, de grupos familiares o de grupos de viaje (una misma reserva puede incluir varias habitaciones y varios huéspedes).

Instalación y ejecución:
 /// Clonar el repositorio y dentro de la carpeta instalar las dependencias con: npm install
 /// Copiar el archivo .env.example como .env y completar las variables: PORT (puerto del servidor), MONGO_URI (conexión a MongoDB, ejm: mongodb://127.0.0.1:27017/hotel), JWT_SECRET (clave para firmar los tokens), JWT_EXPIRES_IN (duración del token, ejm: 1h) y ADMIN_EMAILS (emails que al registrarse quedan como administradores).
 /// Opcional: cargar habitaciones de ejemplo con: npm run seed
 /// Iniciar el servidor con: npm run dev (o npm start). La API queda en http://localhost:3000

La estructura del proyecto se lee de la siguiente manera:
 /// src/index.js: punto de entrada, arma el servidor de Express y conecta las rutas.
 /// config: variables de entorno y conexión a MongoDB.
 /// models: esquemas de Mongoose para usuarios, habitaciones y reservas.
 /// routes: define qué función se ejecuta según el método y la ruta.
 /// controllers: la lógica de cada ruta (el CRUD).
 /// middleware: verificación del token, permisos de administrador, validación de datos y manejo de errores.
 /// validators: esquemas de Zod para validar lo que llega en cada pedido.
 /// utils y constants: funciones de ayuda y valores fijos (tipos de habitación, estados de reserva, etc).

Autenticación:
 /// POST /auth/register -> registra un usuario (name, email, password). La contraseña se guarda encriptada.
 /// POST /auth/login -> devuelve un token JWT.
 /// GET /auth/profile -> devuelve los datos del usuario logueado.
 /// Las rutas protegidas necesitan el header: Authorization: Bearer <token>

Habitaciones (consultar es público, crear/modificar/borrar solo admin):
 /// GET /rooms -> lista las habitaciones. Se puede filtrar por type, minCapacity y maxPrice. Enviando checkIn y checkOut (ejm: /rooms?checkIn=2027-01-10&checkOut=2027-01-15) devuelve solo las disponibles en esas fechas.
 /// GET /rooms/:id -> devuelve una habitación.
 /// POST /rooms -> crea una habitación (number, type, capacity, pricePerNight, y opcionales floor, description, amenities).
 /// PUT /rooms/:id -> reemplaza la habitación completa.
 /// PATCH /rooms/:id -> modifica solo los campos enviados.
 /// DELETE /rooms/:id -> borra la habitación, siempre que no tenga reservas activas.

Reservas (todas requieren token, cada cliente ve solo las suyas y el admin ve todas):
 /// GET /reservations -> lista las reservas. Se puede filtrar por status, type, from, to, y paginar con page y limit.
 /// GET /reservations/:id -> devuelve una reserva.
 /// POST /reservations -> crea una reserva. La API calcula las noches, la cantidad de huéspedes y el precio total.
 /// PUT /reservations/:id -> reemplaza la reserva completa.
 /// PATCH /reservations/:id -> modifica solo los campos enviados y vuelve a chequear disponibilidad.
 /// PATCH /reservations/:id/status -> cambia el estado (pendiente, confirmada, cancelada). El cliente solo puede cancelar, el admin puede confirmar.
 /// DELETE /reservations/:id -> borra la reserva.

Ejemplo de reserva familiar:

{
  "type": "familiar",
  "contact": { "name": "Ana Pérez", "email": "ana@mail.com", "phone": "1155551234" },
  "guests": [
    { "name": "Ana Pérez", "age": 40 },
    { "name": "Leo Gómez", "age": 8 }
  ],
  "rooms": ["id de la habitación"],
  "checkIn": "2027-01-10",
  "checkOut": "2027-01-15"
}

Para un grupo de viaje se usa "type": "grupo" y se agrega "groupName" con el nombre del grupo.

Validaciones y manejo de errores:
 /// Se valida que los datos tengan el formato correcto y no se aceptan campos extra.
 /// No se puede reservar una habitación ocupada en esas fechas, ni superar la capacidad de las habitaciones elegidas.
 /// Las reservas familiar y grupo necesitan al menos 2 huéspedes, y grupo necesita el nombre del grupo. Siempre tiene que haber al menos un mayor de edad.
 /// La fecha de ingreso no puede ser anterior a hoy, la salida tiene que ser posterior al ingreso y la estadía máxima es de 30 noches.
 /// Una reserva cancelada o que ya comenzó no se puede modificar.
 /// Los errores devuelven el código correspondiente (400 datos inválidos, 401 sin token o token vencido, 403 sin permiso, 404 no encontrado, 409 conflicto, ejm: habitación ocupada) con un mensaje explicando el problema.
