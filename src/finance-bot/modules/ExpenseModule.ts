import {
  description,
  isIn,
  isNotEmpty,
  isNumber,
  isOptional,
  isString,
  max,
  min,
  mindsetModule,
} from '@wabot-dev/framework'
import { ExpenseRepository } from '../models/expense/ExpenseRepository'
import { Expense, IExpenseData } from '../models/expense/Expense'
import {
  DEFAULT_CURRENCY,
  DEFAULT_USER_ID,
  EXPENSE_CATEGORIES,
  type IExpenseCategory,
} from '../config/finance'

type IPeriod = 'today' | 'week' | 'month' | 'all'

// --- Helpers de fecha (en la hora local del servidor) ---

function startOfToday(now = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

function startOfWeek(now = new Date()): number {
  const d = new Date(startOfToday(now))
  const isoDay = (d.getDay() + 6) % 7 // 0 = lunes ... 6 = domingo
  d.setDate(d.getDate() - isoDay)
  return d.getTime()
}

function startOfMonth(now = new Date()): number {
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime()
}

function periodStart(period: IPeriod): number {
  switch (period) {
    case 'today':
      return startOfToday()
    case 'week':
      return startOfWeek()
    case 'month':
      return startOfMonth()
    case 'all':
      return 0
  }
}

// Convierte una fecha "YYYY-MM-DD" a epoch ms en hora local (00:00). Devuelve
// null si el texto no tiene ese formato o no es una fecha válida.
function parseLocalDate(text: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text.trim())
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d.getTime()
}

function endOfDay(ms: number): number {
  const d = new Date(ms)
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime()
}

// --- Helpers de presentación / agregación ---

function data(e: Expense): IExpenseData {
  return (e as unknown as { data: IExpenseData }).data
}

function summarizeExpense(e: Expense) {
  const d = data(e)
  return {
    id: e.id,
    amount: d.amount,
    currency: d.currency,
    category: d.category,
    merchant: d.merchant ?? null,
    description: d.description ?? null,
    spentAt: new Date(d.spentAt).toISOString().slice(0, 10),
  }
}

function aggregate(expenses: Expense[], from: number, to: number) {
  const totalsByCurrency: Record<string, number> = {}
  const catMap = new Map<
    string,
    { category: string; currency: string; total: number; count: number }
  >()

  for (const e of expenses) {
    const d = data(e)
    totalsByCurrency[d.currency] = (totalsByCurrency[d.currency] ?? 0) + d.amount
    const key = `${d.category}__${d.currency}`
    const entry = catMap.get(key) ?? {
      category: d.category,
      currency: d.currency,
      total: 0,
      count: 0,
    }
    entry.total += d.amount
    entry.count += 1
    catMap.set(key, entry)
  }

  return {
    from: new Date(from).toISOString().slice(0, 10),
    to: new Date(to).toISOString().slice(0, 10),
    count: expenses.length,
    totalsByCurrency,
    byCategory: [...catMap.values()].sort((a, b) => b.total - a.total),
  }
}

// --- Request DTOs (cada campo necesita validador + @description) ---

export class RecordExpenseRequest {
  @isNumber()
  @min(0)
  @description(
    'Monto total del gasto en la unidad principal de la moneda ' +
      '(por ejemplo 35000 para $35.000 COP). Usa el total final del recibo, ' +
      'con impuestos incluidos.',
  )
  amount!: number

  @isString()
  @isIn([...EXPENSE_CATEGORIES])
  @description(
    'Categoría del gasto. Debe ser una de: ' + EXPENSE_CATEGORIES.join(', ') + '.',
  )
  category: IExpenseCategory = 'otros'

  @isOptional()
  @isString()
  @description(
    'Código ISO de la moneda detectada en el recibo (COP, USD, EUR, ...). ' +
      'Si no es claro, omítelo y se usará la moneda principal del usuario.',
  )
  currency?: string

  @isOptional()
  @isString()
  @description('Nombre del comercio o establecimiento, si aparece en el recibo.')
  merchant?: string

  @isOptional()
  @isString()
  @description(
    'Breve resumen de lo comprado ' +
      '(por ejemplo: "mercado semanal: frutas, leche, pan").',
  )
  description?: string

  @isOptional()
  @isString()
  @description(
    'Fecha del gasto en formato YYYY-MM-DD. Úsala si el recibo muestra una ' +
      'fecha; si no, omítela y se usará la fecha de hoy.',
  )
  spentAt?: string
}

export class ExpensesSummaryRequest {
  @isString()
  @isIn(['today', 'week', 'month', 'all'])
  @description(
    'Periodo a resumir: "today" (hoy), "week" (esta semana, desde el lunes), ' +
      '"month" (este mes, desde el día 1) o "all" (todo el historial).',
  )
  period: IPeriod = 'month'
}

export class DateRangeRequest {
  @isString()
  @isNotEmpty()
  @description('Fecha de inicio del rango en formato YYYY-MM-DD (inclusive).')
  fromDate!: string

  @isString()
  @isNotEmpty()
  @description('Fecha de fin del rango en formato YYYY-MM-DD (inclusive).')
  toDate!: string
}

export class ListRecentRequest {
  @isNumber()
  @min(1)
  @max(50)
  @description('Cuántos gastos recientes listar.')
  limit: number = 10
}

export class DeleteExpenseRequest {
  @isString()
  @isNotEmpty()
  @description(
    'El id del gasto a eliminar (lo obtienes de listRecentExpenses o de la ' +
      'confirmación que diste al registrarlo).',
  )
  expenseId!: string
}

@mindsetModule({ language: 'spanish' })
export class ExpenseModule {
  constructor(private expenses: ExpenseRepository) {}

  @description(
    'Registra un gasto del usuario. Llámala cuando el usuario envíe la foto de ' +
      'un recibo/factura o describa un gasto por texto. Extrae el monto total, ' +
      'el comercio y la fecha, y clasifica la categoría.',
  )
  async recordExpense(req: RecordExpenseRequest) {
    const parsed = req.spentAt ? parseLocalDate(req.spentAt) : null
    const expense = new Expense({
      userId: DEFAULT_USER_ID,
      amount: req.amount,
      currency: (req.currency || DEFAULT_CURRENCY).toUpperCase(),
      category: req.category,
      merchant: req.merchant?.trim() || undefined,
      description: req.description?.trim() || undefined,
      spentAt: parsed ?? Date.now(),
    })
    await this.expenses.create(expense)
    return { registrado: true, ...summarizeExpense(expense) }
  }

  @description(
    'Resume los gastos del usuario en un periodo: total por moneda, desglose ' +
      'por categoría y número de gastos. Úsala para "¿cuánto gasté hoy / esta ' +
      'semana / este mes / en total?".',
  )
  async getExpensesSummary(req: ExpensesSummaryRequest) {
    const from = periodStart(req.period)
    const to = Date.now()
    const all =
      from === 0
        ? await this.expenses.findByUserId(DEFAULT_USER_ID)
        : await this.expenses.findByUserIdAndSpentAtGte(DEFAULT_USER_ID, from)
    const inRange = all.filter((e) => data(e).spentAt <= to)
    return { period: req.period, ...aggregate(inRange, from === 0 ? minSpentAt(inRange) : from, to) }
  }

  @description(
    'Resume los gastos del usuario entre dos fechas concretas. Úsala para ' +
      'periodos específicos como "el mes pasado" o "del 1 al 15 de mayo": ' +
      'calcula tú las fechas exactas a partir de la fecha de hoy.',
  )
  async getExpensesByDateRange(req: DateRangeRequest) {
    const from = parseLocalDate(req.fromDate)
    const toStart = parseLocalDate(req.toDate)
    if (from === null || toStart === null) {
      return { error: 'Fechas inválidas. Usa el formato YYYY-MM-DD.' }
    }
    const to = endOfDay(toStart)
    const all = await this.expenses.findByUserIdAndSpentAtGte(DEFAULT_USER_ID, from)
    const inRange = all.filter((e) => {
      const t = data(e).spentAt
      return t >= from && t <= to
    })
    return aggregate(inRange, from, to)
  }

  @description(
    'Lista los gastos más recientes del usuario, del más nuevo al más antiguo. ' +
      'Útil para revisar o corregir registros.',
  )
  async listRecentExpenses(req: ListRecentRequest) {
    const all = await this.expenses.findByUserId(DEFAULT_USER_ID)
    all.sort((a, b) => data(b).spentAt - data(a).spentAt)
    return all.slice(0, req.limit).map(summarizeExpense)
  }

  @description(
    'Elimina un gasto registrado por error. Confirma con el usuario antes de borrar.',
  )
  async deleteExpense(req: DeleteExpenseRequest) {
    const expense = await this.expenses.find(req.expenseId)
    if (!expense) {
      return { deleted: false, reason: 'No existe un gasto con ese id.' }
    }
    await this.expenses.delete(expense)
    return { deleted: true, id: req.expenseId }
  }
}

function minSpentAt(expenses: Expense[]): number {
  if (expenses.length === 0) return Date.now()
  return Math.min(...expenses.map((e) => data(e).spentAt))
}
