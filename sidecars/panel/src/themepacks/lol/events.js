/**
 * @fileoverview Quota milestone events for League of Legends theme pack.
 */

export const THEME_PACK_LOL_EVENTS = Object.freeze({
  resetSoon5h: {
    light: {
      message: 'Sắp hồi chiêu thanh Mana 5g ({pool})',
      detail: 'Hồi đầy Mana sau {time}',
    },
    full: {
      message: 'Bùa Xanh sắp xuất hiện! Thanh Mana 5g ({pool}) chuẩn bị hồi đầy!',
      detail: 'Còn {time} nữa sẽ hồi chiêu hoàn toàn.',
    },
    tone: 'info',
    effectClass: 'tp-ev-soon',
  },
  resetDone5h: {
    light: {
      message: 'Hồi chiêu hoàn tất · Mana 5g ({pool}) đã đầy',
      detail: 'Sẵn sàng vào giao tranh tổng',
    },
    full: {
      message: 'HỒI CHIÊU HOÀN TẤT! Thanh Mana ({pool}) đã đầy 100%!',
      detail: 'Anh Hùng đã sẵn sàng tung chuỗi combo quyết định!',
    },
    tone: 'ok',
    effectClass: 'tp-ev-burst',
  },
  resetDoneWeekly: {
    light: {
      message: 'Mùa giải tuần mới ({pool}) đã khởi tranh',
      detail: 'Toàn bộ hạn mức Mana tuần đã hồi phục',
    },
    full: {
      message: 'MÙA GIẢI MỚI BẮT ĐẦU! Hạn mức tuần ({pool}) đã mở khóa hoàn toàn!',
      detail: 'Chúc Anh Hùng leo hạng thần tốc!',
    },
    tone: 'ok',
    effectClass: 'tp-ev-evolve',
  },
  quotaLow: {
    light: {
      message: 'Cảnh báo hết Mana ({pool} đã dùng {used}%)',
      detail: 'Nên Biến về Bệ Đá Cổ chờ hồi phục',
    },
    full: {
      message: 'HẾT MANA! ({pool} đã tiêu hao {used}%) — Không thể tung chiêu!',
      detail: 'Khuyến nghị Biến về (B) hoặc chờ Bùa Xanh hồi phục.',
    },
    tone: 'warn',
    effectClass: 'tp-ev-low',
  },
});
