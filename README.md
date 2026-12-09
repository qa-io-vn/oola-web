# Website Oola

Website tĩnh của **Oola** · “Một ngụm, ô la!” · Trà · Đồ uống · Ecopark. Giao diện làm theo **bộ nhận diện Oola v1.0** (`FNB/brands/oola/design/kit/`, hướng B “Ô la!”): nền kem sữa, một màu nhấn Hồng thanh long (ban đêm là Hồng kẹo) chỉ cho nút chính, giá và mục đang chọn; băng đầu trang hồng có vòng sóng và ba ly vẽ; đĩa tròn; nút bo tròn; chân trang Nâu trân châu.

**Chưa đăng ở đâu cả.** Kho này chỉ nằm trên máy. Muốn đăng (GitHub Pages hay tên miền riêng) phải có chủ quán đồng ý trước.

Ba trang, mỗi trang có bản tiếng Việt và tiếng Anh, cộng trang 404:

| Tiếng Việt | English | Nội dung |
|---|---|---|
| `index.html` | `en/index.html` | Băng đầu trang (khẩu hiệu, ba ly vẽ); món hay gọi; pha theo ý bạn; về Oola; ghé Oola (địa chỉ, giờ, điện thoại, chỉ đường, Zalo) |
| `thuc-don.html` | `en/menu.html` | Thực đơn theo nhóm, giá ly vừa / ly lớn, mức đường đá, topping |
| `tim-quan.html` | `en/find-us.html` | Địa chỉ, giờ mở cửa và dòng “Đang mở”, điện thoại, gửi xe, chỗ ngồi, nút Google Maps, gọi quán, Zalo, Facebook |

## Chỉ đăng điều đã chắc chắn

Hiện chỉ có ba điều đã xác nhận: tên **Oola**, khẩu hiệu **“Một ngụm, ô la!” / “One sip, oh-la!”** và dòng **“Trà · Đồ uống · Ecopark”**. Mọi thông tin khác trong `data/` đang là `null` hoặc danh sách rỗng `[]`.

- Phần nào **chưa có dữ liệu thì ẩn hẳn**: không có chữ trong ngoặc vuông kiểu `[SĐT]`, không món mẫu, không giá giả, không đánh giá giả, không khuyến mãi, không tuyển dụng.
- Khi chưa có gì, trang vẫn đầy đủ: băng đầu trang hồng với khẩu hiệu và ba ly vẽ, một dòng “Thực đơn, địa chỉ và giờ mở cửa: Oola sẽ đăng sớm.” cùng năm ly vẽ của bộ nhận diện; trang Thực đơn và Tìm quán mỗi trang một dòng “sẽ đăng sớm”.
- Tên món trong bộ nhận diện (Trà sữa trân châu, Trà đào cam sả…) chỉ là **mẫu để dàn trang**, không được chép vào `data/menu.json` khi chưa phải thực đơn thật.
- Câu giới thiệu trong bộ nhận diện (“Trà pha mới, ngọt và đá theo ý bạn…”) có lời hứa chưa xác nhận, nên không có sẵn trên trang. Khi chủ quán duyệt câu nào thì ghi câu đó vào `intro`.
- **Không** có nút đặt món, giỏ hàng hay chữ “gọi món online”: quán chưa chọn cách bán online. **Không bao giờ** đăng mã QR ngân hàng hay số tài khoản.
- Tiếng Việt viết trước, tiếng Anh ở dưới và không lớn quá 3/4 cỡ chữ tiếng Việt (bài test đo cỡ chữ thật trên trang).

## Điền thông tin

Chỉ sửa tệp trong `data/`, rồi chạy `pnpm build`. Tệp có chỗ sai thì lệnh dựng **dừng lại và báo ô nào sai** (ví dụ `Build refused: data/shop.json: phone must look like a Vietnamese number`). Ô viết sai tên cũng bị báo (`unknown field`). Ô có tên bắt đầu bằng `_` là ghi chú, được bỏ qua.

Chữ có hai thứ tiếng viết dạng `{ "vi": "…", "en": "…" }`. Thiếu tiếng Anh thì trang tiếng Anh dùng tiếng Việt.

### `data/shop.json`: thông tin quán

| Ô | Ví dụ | Hiện ở đâu khi đã điền |
|---|---|---|
| `intro` | `{ "vi": "…", "en": "…" }` | Đoạn ngắn dưới khẩu hiệu ở trang chủ (chủ quán duyệt câu chữ) |
| `address` | `{ "vi": "Số …, Khu đô thị Ecopark, Hưng Yên", "en": "…" }` | Ghé Oola, Tìm quán, chân trang; nút **Chỉ đường** (tìm địa chỉ trên Google Maps) |
| `addressParts` | `{ "streetAddress": "…", "addressLocality": "…", "addressRegion": "Hưng Yên" }` | Cho Google (schema.org), không hiện chữ |
| `mapsLink` | `"https://maps.app.goo.gl/…"` | Nút Chỉ đường đi thẳng tới quán; hình bản đồ vẽ bấm được. Bỏ phần `?g_st=…` ở cuối liên kết |
| `phone` | `"0912 345 678"` hoặc `"+84 912 345 678"` | Ghé Oola, Tìm quán (nút **Gọi quán**), chân trang |
| `zalo` | `"https://zalo.me/…"` | Nút **Nhắn Zalo**, chân trang |
| `facebook` | `"https://www.facebook.com/…"` | Tìm quán, chân trang |
| `legalName` | `"Hộ kinh doanh …"` | Dòng pháp lý ở chân trang |
| `hours` | `[{ "days": [1,2,3,4,5], "vi": "Thứ Hai – Thứ Sáu", "en": "Mon – Fri", "open": "08:00", "close": "22:00" }]` | Bảng giờ mở cửa, dòng “Đang mở · đến 22:00” (theo giờ Việt Nam) |
| `holidays` | `{ "vi": "Nghỉ mùng 1 Tết", "en": "…" }` | Dòng cuối bảng giờ |
| `parking` | `{ "vi": "Gửi xe máy trước cửa", "en": "…" }` | Tìm quán |
| `seating` | `{ "vi": "…", "en": "…" }` | Tìm quán; ô “Ngồi lại hay mang đi” ở Về Oola |
| `story` | `{ "vi": "Đoạn 1\n\nĐoạn 2", "en": "…" }` | Về Oola (chủ quán viết; dòng trống ngăn đoạn) |
| `brewedDaily` | `true` | Ô “Trà pha trong ngày” ở Về Oola. Chỉ ghi `true` khi chủ quán xác nhận đây là lời hứa giữ được |

`days`: 0 = Chủ Nhật, 1 = Thứ Hai … 6 = Thứ Bảy; mỗi ngày chỉ ở một dòng. Giờ viết `HH:MM` 24 giờ (`00:00` đến `23:59`); giờ đóng nhỏ hơn giờ mở nghĩa là mở qua nửa đêm.

### `data/menu.json`: thực đơn

| Ô | Ghi chú |
|---|---|
| `categories` | Các nhóm: `id` (chữ thường, số, gạch nối, ví dụ `tra-sua`), `vi`, `en`, `art` (hình vẽ cho cả nhóm), `items` |
| món trong `items` | `vi` (bắt buộc), `en`, `desc` (`{ "vi", "en" }`), `price` (giá ly vừa, viết đủ `35000`, bội số của 500), `priceLarge` (giá ly lớn), `art`, `featured: true` (hiện ở “Hay gọi ở Oola”, tối đa 4 món) |
| `art` | Một trong `trasua`, `traicay`, `matcha`, `daxay`, `tranong` (hình vẽ của bộ nhận diện). Không ghi thì dùng hình của nhóm, rồi tới dấu hiệu Oola |
| `options` | `sugar`: mức đường theo phần trăm, tăng dần, ví dụ `[0, 30, 50, 70, 100]`; `ice` và `size`: danh sách `{ "vi": "Ít đá", "en": "Less ice" }`. Có ít nhất một mức thì hiện phần **Pha theo ý bạn** |
| `toppings` | `{ "vi": "…", "en": "…", "price": 5000 }`; hiện cuối trang thực đơn |
| `note` | Một dòng dưới tiêu đề Thực đơn, ví dụ ghi chú về giá |

Món chưa có giá thì không hiện giá (không bao giờ hiện `[GIÁ]` hay `xx.000đ`). Giá hiện dạng `35.000đ`.

### Khi nào phần nào hiện (bảng quyết định)

| Phần | Hiện khi |
|---|---|
| Đoạn giới thiệu | có `intro` |
| Nút Xem thực đơn (đầu trang) | thực đơn có ít nhất một món |
| Nút Chỉ đường (đầu trang và Ghé Oola) | có `address` hoặc `mapsLink` |
| Dòng “Đang mở / Đang nghỉ” | có `hours` |
| Dòng “Oola sẽ đăng sớm” | còn thiếu thực đơn, hoặc thiếu cả địa chỉ lẫn giờ |
| Hay gọi ở Oola | có món `featured: true` |
| Pha theo ý bạn | có mức đường, đá hoặc ly |
| Về Oola | có `story`, `brewedDaily: true`, `seating` hoặc mức đường/đá |
| Ghé Oola | có địa chỉ, giờ, điện thoại, Zalo hoặc liên kết bản đồ |
| Hình bản đồ vẽ | có địa chỉ hoặc `mapsLink` (hình chỉ là tranh, bấm vào mở Google Maps thật) |
| Dòng pháp lý chân trang | có `legalName`, địa chỉ hoặc điện thoại |
| Dòng mô tả của trang Thực đơn và trang Tìm quán (hiện ở kết quả tìm kiếm và khi gửi liên kết qua Zalo, Facebook) | trang còn trống thì mô tả cũng chỉ ghi câu “sẽ đăng sớm”; có thực đơn, hoặc có thông tin quán, thì ghi mô tả đầy đủ của trang đó |

Chữ trong ngoặc vuông viết hoa kiểu `[SĐT]`, `[ĐỊA CHỈ THẬT]` được coi như còn trống, nên phần đó vẫn ẩn.

### `data/site.json`

`url` là địa chỉ của trang. Hiện đặt tạm `https://qa-io-vn.github.io/oola-web/` (chưa có kho GitHub nào ở đó). Khi có tên miền, đổi `url`, thêm tệp `src/static/CNAME` chứa đúng tên miền, rồi dựng lại. Có thể thử địa chỉ khác bằng `SITE_URL=https://… pnpm build`; mọi liên kết là tương đối nên trang chạy được ở cả gốc tên miền lẫn thư mục con.

## Lệnh

```sh
pnpm install
pnpm build          # data/ + src/ -> dist/
pnpm serve          # http://localhost:4173/oola-web/ (phục vụ dist/ như GitHub Pages)
pnpm preview        # dựng rồi phục vụ
pnpm test           # dựng, quét khóa bí mật, kiểm tra liên kết, kiểm tra HTML, unit test, Playwright
pnpm check:secrets  # quét khóa bí mật trong các tệp của kho và trong dist/ (chạy sau pnpm build)
pnpm import-kit     # chép lại logo, hình vẽ, biểu tượng, theme từ bộ nhận diện (khi bộ nhận diện đổi)
pnpm og             # vẽ lại ảnh chia sẻ src/static/og.png (1200 × 630)
node scripts/screenshots.mjs <thư mục> [dist|dist-filled] [trang@rộng[@dark] …]   # ảnh chụp để xem bằng mắt
```

Trên máy này (Node portable, pnpm qua npx):

```sh
export PATH="$(cygpath -u "$LOCALAPPDATA")/fnb-node/node-v22.23.5-win-x64:$PATH"
cd "D:/Working place/Projects/oola-web"
npx -y pnpm@9.15.3 install && npx -y pnpm@9.15.3 preview
```

## Kiểm tra (theo ISTQB, kèm bảo mật)

| Kiểm tra | Lệnh | Chứng minh điều gì |
|---|---|---|
| Dựng | `pnpm build` | Dữ liệu sai bị từ chối kèm lời giải thích |
| Liên kết | `pnpm check:links` | Mọi liên kết, hình, `#id`, `url()` trong CSS, canonical, hreflang, sitemap, Open Graph trỏ tới tệp có thật; không liên kết bắt đầu bằng `/`; không tệp thừa; mọi hình có `alt`, `width`, `height` |
| HTML | `pnpm check:html` | `html-validate` trên mọi trang |
| Khóa bí mật | `pnpm check:secrets` | Không tệp nào của kho hay của bản dựng chứa thứ trông giống khóa API, token, khóa riêng, mật khẩu hay địa chỉ có kèm mật khẩu. Có thì lệnh dừng, chỉ báo tệp, dòng và loại, **không in giá trị**. Thư mục dựng không có thì lệnh cũng dừng. `node scripts/check-secrets.mjs --history` quét thêm mọi phiên bản cũ của mọi tệp trong lịch sử git và lời ghi commit: chạy một lần trước lần đẩy đầu tiên lên kho công khai, vì kho công khai cho xem toàn bộ lịch sử |
| Unit | `pnpm test:unit` | Kiểm tra dữ liệu theo lớp tương đương và giá trị biên (số điện thoại 9/10/11/12 chữ số, giờ `00:00`/`23:59`/`24:00`, ngày 0/6/7, mức đường 0/100/101, giá 499/500/10.000.000, liên kết chỉ `https` đúng tên miền, từ chối `javascript:`, `http:`); bảng quyết định ẩn/hiện từng phần; bản dựng trống, bản dựng đủ, dữ liệu độc (thẻ `<script>` trong tên món) đều được thoát ký tự; dòng mô tả của từng trang theo đúng những gì trang đó đang hiện; bộ quét khóa bí mật (mỗi loại khóa một mẫu ghép lúc chạy, thiếu một ký tự thì không tính, không bao giờ in giá trị) |
| End to end | `pnpm test:e2e` | Mọi trang ở 1440 px và 390 px, ở cả bản trống (`tests/fixtures/empty/`) lẫn bản đủ (`tests/fixtures/filled/`, **dữ liệu bịa chỉ để test**): tải sạch, nút VI/EN hai chiều, menu điện thoại, Tab hiện viền focus, không tràn ngang ở 360 và 390 px, tiếng Anh ≤ 3/4 tiếng Việt, mọi liên kết nội bộ trả 200, trang 404 (kể cả nút “Bỏ qua, tới nội dung” của nó), nút và liên kết trên điện thoại rộng và cao ít nhất 44 px, tắt JavaScript vẫn tới được mọi trang và không có nút bấm không ra gì, axe (WCAG 2.2 AA) ở theme sáng và tối |
| Bảo mật | trong `test:e2e` | CSP chặt (`default-src 'none'`, không máy chủ ngoài), không mã hay style viết thẳng trong trang, không `onclick`, liên kết ngoài có `rel="noopener noreferrer"`, bản trống không có ngoặc vuông, chữ “mẫu”/“sample”, đặt món, giỏ hàng hay số tài khoản; quét khóa bí mật trong kho và bản dựng; không gọi mạng ra ngoài, không cookie, không lưu trữ |

Cài trình duyệt cho Playwright một lần: `pnpm exec playwright install chromium`.

## Kỹ thuật

- HTML tĩnh, một tệp CSS, một tệp JS nhỏ (`site.js`: menu điện thoại, dòng “đang mở”, nhóm món đang đọc, nút “Bỏ qua, tới nội dung” của trang 404). Không framework, không theo dõi, không CDN, không cookie. Tắt JavaScript thì mọi trang vẫn đọc được và đi lại được.
- **Không dùng phông web.** Chữ thường là phông của máy (Android Roboto, iPhone SF, Windows Segoe UI), như bộ nhận diện. Chữ “oola” và dòng “TRÀ · ĐỒ UỐNG · ECOPARK” của logo là nét vẽ SVG của bộ nhận diện, không cần tệp phông nào, nên kho không có tệp phông hay giấy phép OFL.
- `scripts/import-kit.mjs` chép từ bộ nhận diện: logo (`wordmark*.svg`, `mark*.svg`, `lockup-stacked.svg`), bản chữ màu tối cho ban đêm, năm hình ly, hình bản đồ vẽ, vòng sóng, biểu tượng app khách (favicon, biểu tượng iPhone) và `data/theme.json` (35 khóa, sáng và tối). Bộ nhận diện vẫn là nguồn; trang không đọc thẳng bộ nhận diện.
- **Nguồn gốc hình ảnh.** Logo, năm hình ly, hình bản đồ vẽ, vòng sóng, favicon, biểu tượng iPhone và ảnh chia sẻ `og.png` đều được vẽ riêng cho Oola bằng mã SVG của bộ nhận diện (`_src/lib.mjs`, `_src/art.mjs`). Không có ảnh chụp, ảnh mua, ảnh tải về hay bộ biểu tượng của bên thứ ba, nên không có giấy phép hình ảnh nào phải ghi kèm. Chữ trong `og.png` được vẽ bằng phông hệ thống của máy tạo ảnh (Windows: Segoe UI); ảnh chỉ là điểm ảnh, không kèm tệp phông. Các tệp PNG không mang siêu dữ liệu (chỉ có IHDR, IDAT, IEND).
- **Thư viện bên thứ ba chỉ dùng để kiểm tra**, không có gì của chúng nằm trong `dist/`: Playwright (Apache-2.0), axe-core và `@axe-core/playwright` (MPL-2.0), html-validate (MIT).
- Kho chưa kèm tệp giấy phép (`LICENSE`): khi không có giấy phép thì mặc định là giữ mọi quyền, tức người khác xem được nhưng không được phép dùng lại mã, logo hay hình vẽ. Có thêm giấy phép hay không là việc chủ quán quyết định.
- Theme sáng và tối theo cài đặt của máy (`prefers-color-scheme`).
- Dữ liệu schema.org `FoodEstablishment` chỉ ghi những gì đã có trong `data/`.
- `.github/workflows/pages.yml` chỉ đăng khi bấm tay (Actions → Deploy to GitHub Pages). Nó dựng, quét khóa bí mật, kiểm tra liên kết và HTML; một bước hỏng thì không đăng gì. `test.yml` chạy toàn bộ kiểm tra mỗi lần đẩy lên `main` (không đăng gì). Cả hai chỉ chạy khi kho đã có trên GitHub, việc này chờ chủ quán đồng ý.
