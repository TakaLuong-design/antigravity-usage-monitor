/**
 * @fileoverview Quota milestone & event scripts for Tensei Slime (Manas: Ciel) theme pack.
 * Supports both `light` and `full` roleplay tones.
 */

export const THEME_PACK_SLIME_EVENTS = Object.freeze({
  resetSoon5h: {
    light: {
      message: 'Sắp tiến hóa bể ma tố 5g ({pool})',
      detail: 'Còn khoảng {time} nữa sẽ hồi đầy ma tố',
    },
    full: {
      message: 'Thông báo: Bể ma tố 5g ({pool}) chuẩn bị tiến hóa!',
      detail: 'Ciel dự báo ma tố sẽ hồi phục hoàn toàn sau {time}.',
    },
    tone: 'info',
    effectClass: 'tp-ev-soon',
  },
  resetDone5h: {
    light: {
      message: 'Tiến hóa hoàn tất · Ma tố 5g ({pool}) đã hồi đầy',
      detail: 'Sẵn sàng tiếp tục thi triển kỹ năng',
    },
    full: {
      message: 'Thông báo: Tiến hóa hoàn tất! Ma tố ({pool}) đã đạt mức tối đa.',
      detail: 'Ciel xác nhận bể ma tố 5g đã được thanh lọc và phục hồi 100%.',
    },
    tone: 'ok',
    effectClass: 'tp-ev-burst',
  },
  resetDoneWeekly: {
    light: {
      message: 'Đại tiến hóa hoàn tất · Chu kỳ tuần ({pool}) đã mở mới',
      detail: 'Toàn bộ hạn mức ma tố tuần đã được khôi phục',
    },
    full: {
      message: 'Thông báo: Đại tiến hóa thành công! Mở ra chu kỳ ma tố tuần mới ({pool}).',
      detail: 'Manas Ciel xác nhận toàn bộ giới hạn tuần đã được giải phóng hoàn toàn.',
    },
    tone: 'ok',
    effectClass: 'tp-ev-evolve',
  },
  quotaLow: {
    light: {
      message: 'Ma tố ({pool}) sắp cạn kiệt (đã dùng {used}%)',
      detail: 'Cần giảm tốc độ niệm hoặc chờ tiến hóa',
    },
    full: {
      message: 'Cảnh báo: Mật độ ma tố ({pool}) xuống thấp nguy hiểm ({used}% đã tiêu hao)!',
      detail: 'Đề xuất của Ciel: Thưa chủ nhân, nên tạm tĩnh dưỡng chờ chu kỳ hồi phục.',
    },
    tone: 'warn',
    effectClass: 'tp-ev-low',
  },
});
