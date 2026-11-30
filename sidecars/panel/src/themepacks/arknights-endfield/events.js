/**
 * @fileoverview Quota milestone events for Arknights: Endfield (Lõi Giao Thức / Quản Lý Viên).
 */

export const THEME_PACK_ENDFIELD_EVENTS = Object.freeze({
  resetSoon5h: {
    light: {
      message: 'Lõi Giao Thức 5g ({pool}) sắp tái nạp',
      detail: 'Dự kiến hồi đầy công suất Lưới Điện sau {time}',
    },
    full: {
      message: '[LÕI GIAO THỨC] Chuẩn bị tái nạp công suất 5g ({pool})!',
      detail: 'Perlica báo cáo Quản Lý Viên: Lưới Điện AIC sẽ đạt 100% sau {time}.',
    },
    tone: 'info',
    effectClass: 'tp-ev-soon',
  },
  resetDone5h: {
    light: {
      message: 'Tái nạp hoàn tất · Lõi Giao Thức 5g ({pool}) đạt 100%',
      detail: 'Sẵn sàng điều động Cán viên tiếp tục tác chiến',
    },
    full: {
      message: '[AIC ONLINE] Lõi Giao Thức ({pool}) đã tái nạp đầy 100%!',
      detail: 'Quản Lý Viên có thể tiếp tục điều phối toàn bộ Cán viên trên Talos-II.',
    },
    tone: 'ok',
    effectClass: 'tp-ev-burst',
  },
  resetDoneWeekly: {
    light: {
      message: 'Chu kỳ Khai Hoang tuần mới ({pool}) đã mở',
      detail: 'Toàn bộ công suất Lưới Điện AIC tuần đã khôi phục',
    },
    full: {
      message: '[CHU KỲ MỚI] Khai mở chu kỳ Khai Hoang tuần mới trên Talos-II ({pool})!',
      detail: 'Hệ thống Đế Giang xác nhận toàn bộ Lõi Giao Thức đã về mức dự trữ 100%.',
    },
    tone: 'ok',
    effectClass: 'tp-ev-evolve',
  },
  quotaLow: {
    light: {
      message: 'Cảnh báo quá tải Lõi ({pool} đã dùng {used}%)',
      detail: 'Nên giảm số Cán viên xuất kích chờ tái nạp',
    },
    full: {
      message: '[QUÁ TẢI] Công suất Lõi Giao Thức ({pool}) xuống thấp ({used}% tải)!',
      detail: 'Perlica khuyến nghị Quản Lý Viên chuyển chế độ tiết kiệm điện lưới.',
    },
    tone: 'warn',
    effectClass: 'tp-ev-low',
  },
});
