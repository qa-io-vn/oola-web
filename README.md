# Website Oola

Website tĩnh của **Oola Ecopark**, trà ô long đậm vị. Giao diện làm theo sổ thương hiệu của quán: nền kem, nâu đồng `#9A4E1E` và nâu than theo biển hiệu và nội thất của quán, logo chữ Oola có hai chiếc lá.

Đang chạy ở https://oola.io.vn/. Muốn đăng bản mới phải có chủ quán đồng ý trước.

| Tiếng Việt | English | Nội dung |
|---|---|---|
| `index.html` | `en/index.html` | Tiếng reo và chữ oola lớn (chạm vào vòng để đổi ruột), năm ly trên kệ, món mới, topping, quán ở Ecopark |
| `thuc-don.html` | `en/menu.html` | Cả thực đơn: 53 món trong 10 nhóm, mỗi món một vòng có ruột |
| `tim-quan.html` | `en/find-us.html` | Địa chỉ cũ, tự chuyển về trang chủ |

## Đổi logo

**Logo chỉ nằm ở một chỗ: thư mục `src/logo/`** (`logo.svg` nền sáng, `logo-dem.svg` chân trang nền tối, `bieu-tuong.svg` hình vuông cho thẻ trình duyệt và điện thoại). Thay ba tệp, giữ nguyên tên, rồi chạy `pnpm icons` và `pnpm build`; hình dài hay vuông đều được, cỡ tự đọc từ tệp.

Chữ oola lớn ở trang chủ và ảnh chia sẻ là chữ của logo có thêm ruột ly trong hai chữ o (`src/art/ten-oola.svg`), vẽ bằng `scripts/draw/logo.mjs`.

## Sửa nội dung

Chỉ sửa tệp trong `data/` rồi chạy `pnpm build`. Ghi sai thì lệnh dừng và nói ô nào sai. Điều gì chưa chắc thì để `null` hay `[]`: phần đó ẩn hẳn, không để lại chỗ trống. Không bao giờ ghi điều đoán, không đăng số tài khoản hay mã QR trả tiền. Website không nhận đơn.

### `data/menu.json`

Chép từ thực đơn song ngữ của quán. Mỗi món: `vi`, `en`, `desc` (thành phần, `{ "vi", "en" }`), `price` (viết đủ, `45000`), và các dấu:

| Ô | Nghĩa |
|---|---|
| `star` | ngôi sao “Nên thử” |
| `new` | nhãn “Mới”; ba món đầu hiện ở trang chủ |
| `shelf` | đứng trên kệ trang chủ, nhiều nhất năm món, phải có `cup` |
| `core` | ruột vòng, tên một tệp `src/art/ruot-….svg` |
| `cup` | hình ly, tên một tệp `src/art/ly-….svg` |

Nhóm có `"addOn": true` là topping (giá viết `+10.000đ`). Ba ô còn trống vì quán chưa xác nhận: `options` (mức ngọt, mức đá, ví dụ `[0, 30, 50, 70, 100]`), `sizes` (tên hai cỡ ly, đi cùng `priceLarge`), `note` (một dòng về giá).

### `data/shop.json`: khi nào phần nào hiện

| Ô | Hiện ra |
|---|---|
| `area`, `line` | “Quán ở Ecopark.”, “Trà ô long đậm vị.” |
| `address` | mục **Quán ở đâu?**, nút Chỉ đường, chân trang |
| `mapsLink` | nút Chỉ đường đi thẳng tới quán (bỏ phần `?g_st=…`) |
| `phone` | mục Quán ở đâu, chân trang, nút **Gọi quán** ở thanh dưới điện thoại |
| `hours`, `holidays` | giờ mở cửa và dòng “Đang mở”, theo giờ Việt Nam. Một dòng: `{ "days": [1,2,3], "vi": "Thứ Hai – Thứ Tư", "en": "Mon – Wed", "open": "08:00", "close": "22:00" }`, 0 là Chủ Nhật |
| `zalo`, `facebook`, `parking`, `seating` | mỗi ô một dòng hay một liên kết |
| `legalName` | dòng hộ kinh doanh ở chân trang |
| `tray` | `true`: mục khay hai ly |

`data/site.json`: `url` là địa chỉ của trang. Có tên miền thì đổi `url` và thêm `src/static/CNAME`.

## Hình vẽ

Ruột vòng, ly và chữ oola lớn do `scripts/draw/` vẽ, cùng nét với sổ thương hiệu. Món mới cần ruột mới: thêm vào `scripts/draw/cores.mjs`, chạy `pnpm draw`. Ruột chỉ vẽ thứ có trong ly; bài kiểm tra so từng ruột với tên và thành phần của món.

Phông chữ Philosopher và Lexend, giấy phép SIL OFL 1.1, nằm trong `src/fonts/` kèm giấy phép. Trang không tải gì từ nơi khác.

## Lệnh

```sh
pnpm install
pnpm preview     # dựng rồi mở ở http://localhost:4173/
pnpm test        # dựng, quét khóa bí mật, liên kết, HTML, unit test, Playwright
pnpm draw        # vẽ lại src/art/
pnpm icons       # vẽ lại biểu tượng và ảnh chia sẻ từ src/logo/ và src/art/
node scripts/screenshots.mjs <thư mục> dist index.html@390 index.html@1440
node scripts/check-secrets.mjs --history   # chạy một lần trước lần đẩy đầu tiên lên kho công khai
```

Cài trình duyệt cho Playwright một lần: `pnpm exec playwright install chromium`.

`pnpm test` kiểm: thực đơn chép hai lần và so nhau; từng thông tin lúc có và lúc không; 19 cỡ màn hình từ 320 đến 3840 px không tràn, không cắt chữ, không chồng chữ; chữ phóng 150% sạch ở mọi cỡ, phóng 200% không đẩy trang chạy ngang từ 360 px (điện thoại 320 px phóng 200% còn chật); nút cao 44 px, không bị hình nào che; WCAG 2.2 AA; bàn phím; tắt JavaScript; trang chủ dưới 400 kB; CSP chặt, không gọi ra ngoài, không cookie; không ngoặc vuông, không chữ mẫu, không điều chưa xác nhận.

`.github/workflows/pages.yml` chỉ đăng khi bấm tay; `test.yml` chạy kiểm tra. Thư viện Playwright, axe và html-validate chỉ để kiểm tra, không nằm trong trang.

`src/static/menu.jpg` là ảnh thực đơn cũ: Google Maps của quán đang dẫn tới `oola.io.vn/menu.jpg`, nên phải giữ địa chỉ này cho tới khi đổi liên kết trên Google.
