import { Entity, IEntityData } from '@wabot-dev/framework'
import { IExpenseCategory } from '../../config/finance'

export interface IExpenseData extends IEntityData {
  userId: string
  // Monto total del gasto, en la unidad principal de la moneda (no centavos).
  amount: number
  // Código ISO de la moneda (COP, USD, EUR, ...).
  currency: string
  category: IExpenseCategory
  // Nombre del comercio o establecimiento, si se conoce.
  merchant?: string
  // Notas o resumen de lo comprado.
  description?: string
  // Fecha en que se realizó el gasto (epoch ms). Para recibos es la fecha
  // impresa; si no se conoce, el momento del registro.
  spentAt: number
}

export class Expense extends Entity<IExpenseData> {}
