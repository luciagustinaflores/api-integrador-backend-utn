// Valores fijos que se usan en modelos y validaciones

const ROLES = ["cliente", "admin"]

const ROOM_TYPES = ["simple", "doble", "triple", "familiar", "suite"]

// Tipos de reserva:
// - individual: una persona o pareja
// - familiar: grupo familiar (mínimo 2 huéspedes)
// - grupo: grupo de viaje / contingente (mínimo 2 huéspedes y nombre del grupo)
const RESERVATION_TYPES = ["individual", "familiar", "grupo"]

const RESERVATION_STATUS = ["pendiente", "confirmada", "cancelada"]

const MAX_GUESTS_PER_RESERVATION = 40
const MAX_NIGHTS = 30

export {
  ROLES,
  ROOM_TYPES,
  RESERVATION_TYPES,
  RESERVATION_STATUS,
  MAX_GUESTS_PER_RESERVATION,
  MAX_NIGHTS
}
