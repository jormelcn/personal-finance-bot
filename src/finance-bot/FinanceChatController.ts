import {
  chatBot,
  ChatBot,
  chatController,
  cmd,
  str,
  telegram,
  type IReceivedMessage,
} from '@wabot-dev/framework'
import { FinanceMindset } from './mindset/FinanceMindset'

@chatController()
export class FinanceChatController {
  constructor(@chatBot(FinanceMindset) private bot: ChatBot) {}

  // @cmd  -> chat local por terminal para pruebas (npm run cmd:channel).
  // @telegram -> bot real de Telegram (requiere TELEGRAM_BOT_TOKEN en .env).
  @cmd()
  @telegram({ botToken: str`telegram.bot.token` })
  async onMessage(ctx: IReceivedMessage) {
    await this.bot.sendMessage(ctx.message, async (replyMessage) => {
      await ctx.reply(replyMessage)
    })
  }
}
