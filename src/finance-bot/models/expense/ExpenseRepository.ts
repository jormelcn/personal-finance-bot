import { CrudRepository, query, repository } from '@wabot-dev/framework'
import { Expense } from './Expense'

@repository({ table: 'expense', constructor: Expense })
export class ExpenseRepository extends CrudRepository<Expense> {
  // Todos los gastos del usuario. El orden/recorte se hace en el módulo.
  @query() declare findByUserId: (userId: string) => Promise<Expense[]>

  // Gastos del usuario desde una fecha (epoch ms) en adelante. Cubre los
  // resúmenes de "hoy", "esta semana" y "este mes"; cuando se necesita un
  // límite superior se filtra en memoria dentro del módulo.
  @query() declare findByUserIdAndSpentAtGte: (
    userId: string,
    from: number,
  ) => Promise<Expense[]>
}
