# Personal Finance Bot

Bot de Telegram para cuidar tus finanzas personales. Le envías la **foto de un
recibo** y registra el gasto automáticamente; luego le preguntas **cuánto has
gastado** esta semana, este mes o en cualquier rango de fechas y te responde.

Construido sobre [`@wabot-dev/framework`](https://www.npmjs.com/package/@wabot-dev/framework).
El bot ("Finzo") lee los recibos con un modelo de IA con visión, así que no hay
OCR que mantener: el modelo extrae comercio, fecha, total y categoría, y llama a
una herramienta que guarda el gasto.

## Cómo funciona

- **`FinanceChatController`** recibe los mensajes de Telegram (y del canal local
  de terminal) y se los pasa al bot.
- **`FinanceMindset`** define la personalidad, las instrucciones y los modelos
  de IA. Cuando el mensaje trae una imagen, el framework usa el modelo `visionLlm`
  automáticamente.
- **`ExpenseModule`** expone las herramientas que la IA puede invocar:
  `recordExpense`, `getExpensesSummary`, `getExpensesByDateRange`,
  `listRecentExpenses` y `deleteExpense`.
- **`ExpenseRepository`** + **`Expense`** guardan los gastos. Sin `DATABASE_URL`
  se usan archivos JSON locales bajo `.wabot/`; con una URL de Postgres se usa la
  base de datos.

## Requisitos

- Node.js **22** (ver [.nvmrc](.nvmrc))
- Un **token de bot de Telegram** (lo creas con [@BotFather](https://t.me/BotFather))
- Una **API key de OpenRouter** (https://openrouter.ai) — da acceso al modelo con visión que lee los recibos

## Configuración

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Copia el archivo de entorno y rellena los valores:

   ```bash
   cp .env.example .env
   ```

   | Variable             | Descripción                                                    |
   | -------------------- | -------------------------------------------------------------- |
   | `OPENROUTER_API_KEY` | API key de OpenRouter (lectura de recibos + conversación)      |
   | `TELEGRAM_BOT_TOKEN` | Token del bot, de @BotFather                                   |
   | `DATABASE_URL`       | _(opcional)_ URL de Postgres. Vacío = almacenamiento en disco  |
   | `DEBUG`              | Namespaces de logs a mostrar                                   |

3. Crea tu bot de Telegram:
   - Abre [@BotFather](https://t.me/BotFather), envía `/newbot` y sigue los pasos.
   - Copia el token que te da y pégalo en `TELEGRAM_BOT_TOKEN`.

## Ejecutar

```bash
npm run dev
```

Luego abre tu bot en Telegram, envíale la foto de un recibo y pregúntale
"¿cuánto gasté este mes?".

Para probar la lógica sin Telegram, usa el canal local de terminal en otra
pestaña:

```bash
npm run cmd
```

## Scripts

| Script              | Descripción                                          |
| ------------------- | ---------------------------------------------------- |
| `npm run dev`       | Ejecuta el bot en modo desarrollo                    |
| `npm run dev:watch` | Igual, recargando al guardar cambios                 |
| `npm run cmd` | Cliente de terminal para chatear localmente        |
| `npm run tsc`       | Verifica tipos (sin emitir)                          |
| `npm run build`     | Empaqueta a `./dist`                                 |
| `npm start`         | Ejecuta el bundle de producción                      |
| `npm run fmt`       | Formatea el código con Prettier                      |

## Personalizar

- **Moneda y categorías:** [`src/finance-bot/config/finance.ts`](src/finance-bot/config/finance.ts)
  (`DEFAULT_CURRENCY`, `EXPENSE_CATEGORIES`).
- **Personalidad y modelos de IA:** [`src/finance-bot/mindset/FinanceMindset.ts`](src/finance-bot/mindset/FinanceMindset.ts).
- **Nuevas acciones (herramientas):** añade métodos con `@description` en
  [`src/finance-bot/modules/ExpenseModule.ts`](src/finance-bot/modules/ExpenseModule.ts).

> Nota: los periodos "hoy / esta semana / este mes" se calculan con la zona
> horaria del servidor donde corre el bot.

## Estructura

```
src/
├── _run_.ts                          # Punto de entrada — run()
├── _cmd_.ts                          # Cliente del canal de terminal
└── finance-bot/
    ├── FinanceChatController.ts       # @chatController — Telegram + terminal
    ├── config/finance.ts             # Moneda, usuario y categorías
    ├── mindset/FinanceMindset.ts     # Personalidad, instrucciones y modelos
    ├── modules/ExpenseModule.ts      # Herramientas que invoca la IA
    └── models/expense/
        ├── Expense.ts                # Entidad del gasto
        └── ExpenseRepository.ts      # Repositorio + consultas
```

## License

ISC
