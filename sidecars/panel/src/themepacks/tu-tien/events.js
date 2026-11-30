/**
 * @fileoverview Quota milestone events for Tu Tiên theme pack.
 */

export const THEME_PACK_TUTIEN_EVENTS = Object.freeze({
  resetSoon5h: {
    light: {
      message: 'Sắp độ kiếp thành công · Chu thiên 5g ({pool})',
      detail: 'Lôi kiếp sắp qua, linh lực hồi đầy sau {time}',
    },
    full: {
      message: 'THIÊN KIẾP SẮP QUA! Đạo hữu chuẩn bị độ kiếp thành công ({pool})!',
      detail: 'Chỉ còn {time} nữa linh lực sẽ đại viên mãn!',
    },
    tone: 'info',
    effectClass: 'tp-ev-soon',
  },
  resetDone5h: {
    light: {
      message: 'Độ kiếp thành công · Linh lực 5g ({pool}) đại viên mãn',
      detail: 'Có thể tiếp tục vận công thi triển thần thông',
    },
    full: {
      message: 'ĐỘ KIẾP THÀNH CÔNG! Linh lực ({pool}) đã đạt cảnh giới Đại Viên Mãn!',
      detail: 'Chúc mừng Đạo Hữu xuất quan, thần thức sung mãn 100%!',
    },
    tone: 'ok',
    effectClass: 'tp-ev-burst',
  },
  resetDoneWeekly: {
    light: {
      message: 'Linh mạch tuần ({pool}) đã hồi phục hoàn toàn',
      detail: 'Đột phá cảnh giới, khai mở chu kỳ tu luyện mới',
    },
    full: {
      message: 'ĐỘT PHÁ ĐẠI CẢNH GIỚI! Linh mạch tuần ({pool}) đã hồi phục viên mãn!',
      detail: 'Thiên địa linh khí hội tụ, vạn pháp quy tông!',
    },
    tone: 'ok',
    effectClass: 'tp-ev-evolve',
  },
  quotaLow: {
    light: {
      message: 'Linh lực ({pool}) sắp cạn kiệt (đã hao {used}%)',
      detail: 'Nên tĩnh tọa điều tức chờ hồi phục',
    },
    full: {
      message: 'CẢNH BÁO TÂM MA! Linh lực ({pool}) đã tiêu hao {used}%, sắp khô kiệt!',
      detail: 'Khuyến nghị Đạo Hữu thu công tĩnh tọa, tránh tẩu hỏa nhập ma.',
    },
    tone: 'warn',
    effectClass: 'tp-ev-low',
  },
});
