/**
 * @fileoverview Quota milestone events for Arknights: Endfield theme pack.
 */

export const THEME_PACK_ENDFIELD_EVENTS = Object.freeze({
  resetSoon5h: {
    light: {
      message: 'Lưới năng lượng 5g ({pool}) sắp đồng bộ',
      detail: 'Dự kiến tái nạp hoàn toàn sau {time}',
    },
    full: {
      message: '[AIC SYNC] Lưới năng lượng 5g ({pool}) chuẩn bị đồng bộ lại!',
      detail: 'PRTS-EF dự báo khôi phục công suất 100% sau {time}.',
    },
    tone: 'info',
    effectClass: 'tp-ev-soon',
  },
  resetDone5h: {
    light: {
      message: 'Đồng bộ hoàn tất · Lưới 5g ({pool}) đã đạt 100%',
      detail: 'Sẵn sàng tiếp tục triển khai tác vụ',
    },
    full: {
      message: '[GRID READY] Đồng bộ hoàn tất! Lưới ({pool}) đã tái nạp tối đa.',
      detail: 'Endministrator có thể tiếp tục vận hành toàn bộ phân khu.',
    },
    tone: 'ok',
    effectClass: 'tp-ev-burst',
  },
  resetDoneWeekly: {
    light: {
      message: 'Chu kỳ lưới tuần mới ({pool}) đã được mở',
      detail: 'Toàn bộ hạn mức năng lượng tuần đã khôi phục',
    },
    full: {
      message: '[CYCLE RESET] Mở chu kỳ vận hành tuần mới trên Talos-II ({pool}).',
      detail: 'Toàn bộ tổ máy AIC đã về mức dự trữ 100%.',
    },
    tone: 'ok',
    effectClass: 'tp-ev-evolve',
  },
  quotaLow: {
    light: {
      message: 'Cảnh báo tải cao · Lưới ({pool}) đã dùng {used}%',
      detail: 'Nên giảm mật độ tác vụ chờ đồng bộ',
    },
    full: {
      message: '[ALERT] Năng lượng lưới ({pool}) xuống thấp nguy hiểm ({used}% tải)!',
      detail: 'Khuyến nghị Endministrator chuyển chế độ tiết kiệm tải.',
    },
    tone: 'warn',
    effectClass: 'tp-ev-low',
  },
});
