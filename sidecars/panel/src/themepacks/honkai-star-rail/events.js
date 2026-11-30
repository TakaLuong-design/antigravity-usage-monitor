/**
 * @fileoverview Quota milestone events for Honkai: Star Rail theme pack.
 */

export const THEME_PACK_HSR_EVENTS = Object.freeze({
  resetSoon5h: {
    light: {
      message: 'Tàu Astral sắp tới trạm ({pool})',
      detail: 'Sức mạnh Khai Phá hồi đầy sau {time}',
    },
    full: {
      message: 'Pom-Pom thông báo: Tàu sắp cập trạm kế tiếp ({pool})!',
      detail: 'Quý hành khách vui lòng thắt dây an toàn, hồi đầy sau {time}.',
    },
    tone: 'info',
    effectClass: 'tp-ev-soon',
  },
  resetDone5h: {
    light: {
      message: 'Đã cập trạm · Sức mạnh Khai Phá ({pool}) đã đầy',
      detail: 'Sẵn sàng thực hiện Bước Nhảy kế tiếp',
    },
    full: {
      message: 'Đã đến trạm! Sức mạnh Khai Phá ({pool}) đã hồi phục 100%!',
      detail: 'Pom-Pom chúc Nhà Khai Phá một chặng hành trình rực rỡ!',
    },
    tone: 'ok',
    effectClass: 'tp-ev-burst',
  },
  resetDoneWeekly: {
    light: {
      message: 'Mở tuyến đường tuần mới ({pool})',
      detail: 'Toàn bộ Sức mạnh Khai Phá tuần đã được nạp lại',
    },
    full: {
      message: 'Bước Nhảy Ngân Hà thành công! Mở tuyến đường tuần mới ({pool})!',
      detail: 'Đội Tàu Astral đã sẵn sàng chinh phục chòm sao kế tiếp.',
    },
    tone: 'ok',
    effectClass: 'tp-ev-evolve',
  },
  quotaLow: {
    light: {
      message: 'Sức mạnh Khai Phá ({pool}) sắp cạn ({used}%)',
      detail: 'Nên nghỉ ngơi tại khoang tàu chờ nạp lại',
    },
    full: {
      message: 'Pom-Pom nhắc nhở: Sức mạnh Khai Phá ({pool}) chỉ còn rất ít ({used}% đã dùng)!',
      detail: 'Nhà Khai Phá hãy uống tách trà ở toa ngắm cảnh chờ tới trạm nhé.',
    },
    tone: 'warn',
    effectClass: 'tp-ev-low',
  },
});
