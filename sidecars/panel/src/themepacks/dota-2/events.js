/**
 * @fileoverview Quota milestone events for Dota 2 theme pack.
 */

export const THEME_PACK_DOTA2_EVENTS = Object.freeze({
  resetSoon5h: {
    light: {
      message: 'Arcane Rune 5g ({pool}) sắp xuất hiện',
      detail: 'Hồi đầy Mana Pool sau {time}',
    },
    full: {
      message: 'RUNE SẮP SPAWN! Chuẩn bị nhặt Arcane Rune ({pool})!',
      detail: 'Còn {time} nữa sẽ hồi đầy 100% Mana Pool.',
    },
    tone: 'info',
    effectClass: 'tp-ev-soon',
  },
  resetDone5h: {
    light: {
      message: 'Đã nhặt Rune · Mana Pool 5g ({pool}) đã đầy',
      detail: 'Sẵn sàng giao tranh bảo vệ Ancient',
    },
    full: {
      message: 'RUNE ĐÃ NHẬN! Mana Pool ({pool}) đã hồi đầy 100%!',
      detail: 'RAMPAGE! Hero đã sẵn sàng tung toàn lực!',
    },
    tone: 'ok',
    effectClass: 'tp-ev-burst',
  },
  resetDoneWeekly: {
    light: {
      message: 'Aegis tuần mới ({pool}) đã tái sinh',
      detail: 'Toàn bộ hạn mức tuần đã được khôi phục',
    },
    full: {
      message: 'AEGIS OF THE IMMORTAL! Chu kỳ tuần mới ({pool}) đã tái sinh!',
      detail: 'Roshan đã rơi Aegis — toàn bộ giới hạn tuần về 100%!',
    },
    tone: 'ok',
    effectClass: 'tp-ev-evolve',
  },
  quotaLow: {
    light: {
      message: 'Hết Mana ({pool} đã dùng {used}%)',
      detail: 'Nên dùng Clarity hoặc về Fountain hồi phục',
    },
    full: {
      message: 'NOT ENOUGH MANA! ({pool} đã tiêu {used}%)!',
      detail: 'Hãy về Fountain hoặc chờ Arcane Rune xuất hiện.',
    },
    tone: 'warn',
    effectClass: 'tp-ev-low',
  },
});
