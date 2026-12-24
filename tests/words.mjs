// Words that must never reach the site, shared by the unit and the browser tests.

/** Any capitalised word or words in square brackets, as the brand book writes its place-holders ([ĐỊA CHỈ], [SỐ]). */
export const ANY_TOKEN = /\[[\p{Lu}\d][\p{Lu}\d\s.…‑-]*\]/u;

/** Never on any page, whatever the data: sample markers, fillers, web orders, payment, the owner's older brand name. */
export const FORBIDDEN = [
  /\bmẫu\b/iu,
  /\bsample/i,
  /đề xuất|bản vẽ/iu,
  /coming soon|đang cập nhật|lorem|\bTBD\b/i,
  /đặt món|đặt hàng|gọi món online|giỏ hàng|thêm vào đơn|\border online\b|\bcart\b|\bcheckout\b/iu,
  /số tài khoản|account number|VietQR|chuyển khoản|\bQR\b/iu,
  new RegExp(['xo', 'fa'].join(''), 'i'),
];

/** In the visible words of the real site: facts of the mock-ups that nobody has confirmed. */
export const UNCONFIRMED = [
  /mức ngọt|mức đá|ngọt bao nhiêu|\d\s?%|sugar level|how sweet/iu,
  /ly vừa|ly lớn|\d+\s?ml\b|\bregular\b|\blarge\b/iu,
  /hôm nay|\btoday\b/iu,
  /(^|\s)24(\s|$)/,
  /thuế|\btax\b/iu,
  /giờ mở cửa|mở cửa|opening hours|đang mở|open now/iu,
  /chỉ đường|directions|gọi quán|call us/iu,
  /điều khoản|\bterms\b|giữ dữ liệu/iu,
  /\bkhay\b|\btray\b/iu,
  /giao hàng|giao tận|delivery|miễn phí|giảm giá|khuyến mãi/iu,
  /hộ kinh doanh|household business/iu,
];
