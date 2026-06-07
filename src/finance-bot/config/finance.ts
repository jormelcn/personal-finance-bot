// Configuración central del bot de finanzas personales.

// Moneda principal del usuario (código ISO 4217). El bot igual detecta y
// guarda la moneda escrita en cada recibo; esta se usa como valor por defecto
// cuando un recibo no la indica con claridad, y para encabezar los resúmenes.
export const DEFAULT_CURRENCY = 'COP'

// Este es un bot personal de un solo dueño, así que todos los gastos se
// guardan bajo un mismo id de usuario. Si algún día lo abres a varias
// personas, deriva este valor del remitente del chat (ctx.message.senderId).
export const DEFAULT_USER_ID = 'owner'

// Categorías de gasto. El modelo de IA clasifica cada gasto en una de estas;
// mantenerlas fijas hace que los resúmenes por categoría sean consistentes.
export const EXPENSE_CATEGORIES = [
  'mercado',
  'restaurantes',
  'transporte',
  'servicios',
  'salud',
  'hogar',
  'compras',
  'entretenimiento',
  'educacion',
  'otros',
] as const

export type IExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]
