# Website Oola

Website tĩnh của **Oola Ecopark**, trà ô long đậm vị. Màu của quán: nền kem, nâu đồng `#9A4E1E`, nâu than và vàng đèn theo biển hiệu và nội thất, logo chữ Oola có hai chiếc lá.

Giao diện “gọi và đáp”: mỗi phần mở bằng một câu khách gọi (chữ viết tay Patrick Hand, trong ngoặc kép “ ”) và câu quán đáp (chữ Philosopher đậm trong một ô nâu đồng hình chiếc lá). Ly đứng trên một vạch kệ sẫm, ruột vòng đứng cạnh, tên và giá nằm dưới vạch. Mọi câu chữ nằm trong `src/templates/strings.mjs`.

Đang chạy ở https://oola.io.vn/. Muốn đăng bản mới phải có chủ quán đồng ý trước.

| Tiếng Việt | English | Nội dung |
|---|---|---|
| `index.html` | `en/index.html` | Banner của màn hình đầu (“Khát rồi, uống gì đây?” và hình mặt tiền quán), cuộn xuống là món của ngày trong chữ O của logo lớn, rồi năm ly trên kệ, món mới trên dải cát, topping, Pan và tấm bản đồ tự lật, quán ở Ecopark, kệ khép trang |
| `thuc-don.html` | `en/menu.html` | “Oola ơi, hôm nay uống gì?”: 47 món và 6 topping trong 10 nhóm, mỗi món một ruột vòng đứng trên dòng chấm. Từ 900 px các nhóm xếp hai cột theo thứ tự của `menu.json`: đọc hết cột trái rồi sang cột phải, cắt ở chỗ hai cột dài gần bằng nhau nhất |
| `tim-quan.html` | `en/find-us.html` | Địa chỉ cũ, tự chuyển về trang chủ |

## Đổi logo

Chữ Oola đang dùng là bản vẽ lại theo ảnh biển hiệu của quán. **Nét của logo nằm ở hai nơi, đổi logo phải đổi cả hai:**

- `scripts/draw/logo.mjs`. Từ đây `pnpm draw` ghi ba tệp trong `src/logo/` (`logo.svg` nền sáng ở đầu trang, `logo-dem.svg` ở chân trang nền tối, `bieu-tuong.svg` hình vuông cho thẻ trình duyệt và điện thoại) và logo lớn của trang chủ `src/art/ten-oola.svg`.
- `scripts/draw/mat-tien.mjs` (các hằng `LOGO_…`): biển hiệu trên hình mặt tiền quán của banner mang một bản chép riêng của các nét đó.

Sửa nét ở cả hai tệp rồi chạy `pnpm draw`, `pnpm icons` và `pnpm build`. Nếu chỉ thay ba tệp trong `src/logo/` (giữ nguyên tên; hình dài hay vuông đều được, cỡ tự đọc từ tệp) thì đầu trang, chân trang và biểu tượng đổi, còn logo lớn, biển hiệu trên banner và ảnh chia sẻ vẫn là logo cũ, và lần `pnpm draw` sau sẽ ghi đè ba tệp đó bằng bản trong `logo.mjs`.

Logo lớn ở trang chủ là chữ của logo với chữ O hoa để trống: trang đặt ruột của món của ngày vào đó. Ảnh chia sẻ `src/static/og.png` cũng dùng chữ này, trong chữ O là ruột của món mà trang hiện khi tắt JavaScript. `pnpm icons` vẽ ảnh ấy từ thực đơn, từ hình ruột và từ chỗ đặt ruột ghi trong `src/css/main.css`, nên đổi một trong ba thứ đó thì chạy lại `pnpm icons`.

## Banner

Banner cùng đầu trang là màn hình đầu; cuộn xuống là món của ngày. Banner xếp theo hình dáng của cửa sổ, không chỉ theo chiều rộng:

- Cửa sổ rộng từ 760 px và rộng ít nhất gấp 1,2 lần chiều cao (6:5): chữ đứng trên cao bên trái, hình mặt tiền quán cao bằng cả banner, bám mép phải.
- Mọi cửa sổ khác (điện thoại, máy tính bảng cầm dọc, cửa sổ gần vuông như 1000 x 900): chữ ở trên, hình ở dưới trong phần còn lại của màn hình đầu, không thấp hơn 9 rem (144 px), nền đất của hình nằm ngay trên thanh dưới của điện thoại.

Câu gọi và câu đáp của banner mỗi câu luôn một dòng, và câu đáp của banner không nhỏ hơn câu đáp nào bên dưới. Banner không cao quá 1100 px và không bao giờ cắt chữ, nên có ba trường hợp nó dài hơn màn hình đầu:

- Cửa sổ nằm ngang thấp hơn 600 px mà chưa đủ điều kiện xếp ngang (điện thoại cầm ngang, 667 x 375): chữ kín màn hình, hình có một màn hình riêng ngay dưới, cao ít nhất 300 px.
- Cửa sổ xếp ngang mà thấp (844 x 390, 1280 x 420): hình giữ chiều cao 28 rem (448 px).
- Khách phóng to chữ mà cửa sổ hẹp hơn 45 rem: chữ đứng trên hình như ở điện thoại, vì cạnh quán không còn chỗ cho chữ.
- Cửa sổ lùn sát các ngưỡng trên, nơi chữ cần nhiều chỗ hơn màn hình có: 759 x 600, 760 x 600, 760 x 633, 800 x 600 và 320 x 480 dài hơn màn hình đầu từ 3 đến 37 px.

## Món của ngày

Chữ O hoa của logo lớn chứa ruột của một món, bên dưới là tên món (dẫn tới dòng của món trên thực đơn), giá, thành phần và nút “Đổi món khác”.

- Món nào được chọn: mọi món có `core`, trừ nhóm topping, theo thứ tự của thực đơn (hôm nay là 47 món).
- Mỗi ngày một món, ai mở trang cũng thấy cùng món: `d` là số ngày tròn kể từ 1970-01-01 theo giờ Việt Nam (UTC+7), món thứ `(Math.imul(d, 2654435761) >>> 0) % số món`. Ngày đổi lúc 0 giờ Việt Nam, khách ở múi giờ nào cũng vậy.
- Nút “Đổi món khác” dưới dòng thành phần (do script đặt vào) hiện ngẫu nhiên một món khác, không bao giờ lặp lại món đang hiện; tên và giá được đọc lên một lần cho trình đọc màn hình. Bấm hay chạm vào chữ O cũng vậy: đó là lối tắt cho chuột và ngón tay, còn bàn phím và trình đọc màn hình chỉ có một nút là nút “Đổi món khác”. Đổi món thì chữ O, nút và mọi phần quanh khối chữ của món đứng yên một chỗ. Từ 900 px, cửa sổ càng thấp thì logo lớn và khoảng trống càng nhỏ lại (cỡ chữ giữ nguyên) để nút vẫn nằm trong màn hình.
- Tắt JavaScript: hiện một món cố định (món có `star` đầu tiên, không có thì món đầu tiên), không có nút, cũng không có chỗ trống dành cho nút. Chỉ có một món để chọn thì cũng không có nút.
- Không món nào có `core` thì cả phần này ẩn.

Ba hàm chọn món nằm trong `src/js/mon-cua-ngay.mjs` (unit test đọc thẳng tệp này); lệnh dựng ghép chúng vào đầu `assets/site.js`.

Con số trong “47 món, mời bạn chọn.” và “Xem cả 47 món” **không tính topping**. Thực đơn chưa đủ hai món thì hai câu không ghi số (“Mời bạn chọn.”, “Xem thực đơn”).

## Pan và tấm bản đồ tự lật

Mục “Ai là chủ quán thế?” đứng ngay trước mục “Quán ở đâu nhỉ?” của trang chủ, cả hai tiếng: Pan, cô chủ của ba quán, chỉ lên một tấm thẻ hai mặt, mặt Việt Nam và mặt Ecopark. Bỏ mục này: để `"pan": null` trong `data/shop.json`.

- Thẻ lật mỗi 5 giây, chỉ khi đang nằm trên màn hình. Khách chọn một mặt thì thẻ đứng ở mặt đó; nút cuối dừng hay cho lật tiếp. Máy đặt “giảm chuyển động” thì thẻ không tự lật; tắt JavaScript thì hiện mặt Việt Nam, không có nút.
- **Hoàng Sa và Trường Sa luôn có tên trên bản đồ Việt Nam, ở mọi cỡ màn hình.** Dòng “© OpenStreetMap” ở mặt Ecopark là điều kiện của giấy phép dữ liệu bản đồ: không được bỏ; nó có một nền giấy nhỏ riêng vì nằm trên đường và nước.
- Mặt Ecopark chỉ vẽ gần khu có ba quán, không vẽ cả Ecopark: phía trên là nửa dưới công viên hồ Thiên Nga, bên trái là West Bay, bên phải là sân bóng Edison và trường Edison ngay dưới sân. Khu có ba quán màu đồng, nên ghim của Oola màu vàng, hai ghim kia màu giấy.
- HTML ở `src/templates/pan.mjs`, kiểu ở `src/css/pan.css`, cách chạy ở `src/js/pan.js`, hình ở `src/pan/` (hai bản đồ, hai dáng của Pan mỗi dáng ba cỡ, logo ba quán). Chỉ trang chủ tải các tệp này. Chỗ của bản đồ trên thẻ ghi ở hai nơi, `pan.css` (`--x`, `--y`, `--k`) và `pan.mjs` (`CARDS`, đường chấm từ ngón tay Pan tới ghim của quán); hình giọt của ghim cũng vậy (`--dx`, `--dy`, `--gr` và `PIN_HEADS`, `HEAD_RADIUS`): đổi một nơi thì đổi cả hai. Thay tệp bản đồ thì số đầu của `viewBox` phải đúng là số mà `.pan-bd` trừ đi (210 và 420).
- Bốn cách xếp, theo chỗ trống giữa hai lề trang, tính bằng rem nên chữ phóng to thì tự về cách xếp hẹp hơn: dưới 20 rem bảng chú thích nằm dưới bản đồ, tới 43 rem thẻ đứng, từ 43 rem (cửa sổ 768 px) thẻ nằm dưới chữ, từ 61,1 rem (cửa sổ 1100 px) thẻ nằm bên phải chữ. Trình duyệt cũ không biết container query thì luôn thấy thẻ đứng. Bóng đổ phẳng dưới chân Pan là một phần hình vẽ của cô, cái bóng duy nhất trên trang.

## Sửa nội dung

Chỉ sửa tệp trong `data/` rồi chạy `pnpm build`. Ghi sai thì lệnh dừng và nói ô nào sai. Điều gì chưa chắc thì để `null` hay `[]`: phần đó ẩn hẳn, không để lại chỗ trống. Không bao giờ ghi điều đoán, không đăng số tài khoản hay mã QR trả tiền. Website không nhận đơn.

### `data/menu.json`

Chép từ thực đơn song ngữ của quán. Mỗi món: `vi`, `en`, `desc` (thành phần, `{ "vi", "en" }`), `price` (viết đủ, `45000`), và các dấu:

| Ô | Nghĩa |
|---|---|
| `star` | ngôi sao “Nên thử” |
| `new` | nhãn “Mới”; ba món đầu hiện ở trang chủ. Món chưa có hình (`cup`, `core`) đứng bằng một vòng trống, chưa có `price` thì không ghi giá |
| `shelf` | đứng trên kệ trang chủ, nhiều nhất năm món, phải có `cup` |
| `core` | ruột vòng, tên một tệp `src/art/ruot-….svg` |
| `cup` | hình ly, tên một tệp `src/art/ly-….svg` |

Nhóm có `"addOn": true` là topping (giá viết `+10.000đ`). Mọi topping cùng giá thì trang chủ đáp “Topping nào cũng 10.000đ.” và gắn một thẻ giá lên hình hai ly; khác giá thì đáp “Thêm topping nhé.” và mỗi ô ghi giá riêng. Ba ô còn trống vì quán chưa xác nhận: `options` (mức ngọt, mức đá, ví dụ `[0, 30, 50, 70, 100]`), `sizes` (tên hai cỡ ly, đi cùng `priceLarge`), `note` (một dòng về giá).

### `data/shop.json`: khi nào phần nào hiện

| Ô | Hiện ra |
|---|---|
| `area`, `line` | câu đáp “Quán ở Ecopark.”, dòng “Trà ô long đậm vị.” dưới banner. `area` viết một chuỗi, hay `{ "vi", "en" }` khi tên khu ở hai tiếng khác nhau; tên quán “Oola Ecopark” ghép từ ô này |
| `address` | dòng địa chỉ ngắn dưới banner, mục **“Quán ở đâu nhỉ?”**, nút Chỉ đường, chân trang |
| `mapsLink` | nút Chỉ đường đi thẳng tới quán (bỏ phần `?g_st=…`) |
| `phone` | mục Quán ở đâu, chân trang, nút **Gọi quán** ở thanh dưới điện thoại |
| `hours`, `holidays` | giờ mở cửa và dòng “Đang mở”, theo giờ Việt Nam. Một dòng: `{ "days": [1,2,3], "vi": "Thứ Hai – Thứ Tư", "en": "Mon – Wed", "open": "08:00", "close": "22:00" }`, 0 là Chủ Nhật. Chỉ khi một dòng phủ đủ bảy ngày thì giờ mới hiện dưới banner |
| `zalo`, `facebook`, `parking`, `seating` | mỗi ô một dòng hay một liên kết |
| `legalName` | dòng hộ kinh doanh ở chân trang |
| `tray` | `true`: mục khay hai ly |
| `pan` | `true`: mục “Ai là chủ quán thế?”, Pan và tấm bản đồ tự lật |

`data/site.json`: `url` là địa chỉ của trang. Có tên miền thì đổi `url` và thêm `src/static/CNAME`.

## Hình vẽ

Mọi hình trong `src/art/` do `scripts/draw/` vẽ, `pnpm draw` vẽ lại tất cả: ruột vòng (`ruot-….svg`, `cores.mjs`) và ly (`ly-….svg`, `cups.mjs`) có viền mực nâu than, logo lớn (`ten-oola.svg`, `logo.mjs`), hình mặt tiền quán của banner (`mat-tien.svg`) và hình ghim bản đồ của mục quán ở đâu (`dia-diem.svg`), hai hình này do `matTien()` và `diaDiem()` trong `scripts/draw/mat-tien.mjs` vẽ, và khay hai ly (`khay-quai.svg`, `khayQuai()` trong `khay.mjs`, hai ly lấy từ `cups.mjs`). Unit test so danh sách tệp trong `src/art/` với danh sách mà `pnpm draw` vẽ ra: không tệp nào giữ bằng tay. Món mới cần ruột mới: thêm vào `scripts/draw/cores.mjs`, chạy `pnpm draw`. Ruột chỉ vẽ thứ có trong ly; bài kiểm tra so từng ruột với tên và thành phần của món. Hình của mục Pan nằm riêng ở `src/pan/`, chép từ bộ hình của Pan, không do `pnpm draw` vẽ.

Trang dựa vào khung của `mat-tien.svg`: rộng 1600, cao 900 đơn vị, mặt tiền quán chiếm 730 đơn vị bên phải, khoảng sân bên trái chỉ nằm trong 34,5% phía dưới, một nền đất chạy suốt chiều ngang. Nhờ vậy ở màn hình rộng chữ của banner đứng trên cao bên trái mà không chạm hình; ở điện thoại hình bị cắt từ bên trái. Thảm cỏ còn được vẽ tiếp về bên trái, ra ngoài khung, tới khoảng 905 đơn vị bên trái mép khung, và tệp ghi `preserveAspectRatio="xMaxYMax meet"`: khi cửa sổ rộng hơn hình (banner dẹt hơn 16:9), ô hình rộng bằng cả banner, hình vẫn bám mép phải và mép dưới, phần cỏ ngoài khung hiện ra tới mép trái nên không có dải trống. Chiều rộng và chiều cao đọc từ chính tệp. Hai hình chỉ gồm nét và mảng màu: không chữ, không ảnh, không gradient, không `style`; `mat-tien.svg` dưới 60 kB, `dia-diem.svg` dưới 10 kB.

Dải cát `#EBD8C0` (món mới, quán ở đâu) pha từ chính bảng màu: 77,5% kem, 17,5% vàng đèn, 5% nâu than; mọi cặp chữ và nền đạt AA, có unit test tính lại.

Ba phông chữ, đều theo giấy phép SIL OFL 1.1, nằm trong `src/fonts/` kèm giấy phép: Philosopher (câu đáp, tên nhóm, tên món của ngày, thẻ giá `+10.000đ` trên hình hai ly, và từ 900 px con số trong vòng mức ngọt), Patrick Hand (câu gọi) và Lexend (mọi chữ còn lại). Trang không tải gì từ nơi khác.

## Lệnh

```sh
pnpm install
pnpm preview     # dựng rồi mở ở http://localhost:4173/
pnpm test        # dựng, quét khóa bí mật, liên kết, HTML, unit test, Playwright
pnpm draw        # vẽ lại src/art/ (ruột, ly, logo lớn, mặt tiền quán, ghim bản đồ, khay hai ly) và ba tệp src/logo/
pnpm icons       # vẽ lại biểu tượng và ảnh chia sẻ từ src/logo/, src/art/, thực đơn và main.css
node scripts/screenshots.mjs <thư mục> dist index.html@390 index.html+ecopark@390 index.html@1440   # +ecopark: mặt Ecopark của tấm bản đồ
node scripts/check-secrets.mjs --history   # chạy một lần trước lần đẩy đầu tiên lên kho công khai
```

Cài trình duyệt cho Playwright một lần: `pnpm exec playwright install chromium`.

`pnpm test` kiểm: thực đơn chép hai lần và so nhau; từng thông tin lúc có và lúc không; câu đáp nào cũng khớp dữ liệu ở cả ba bản dựng; banner theo đúng mục Banner ở trên: ở 15 cửa sổ xếp ngang và 13 cửa sổ xếp dọc, banner cùng đầu trang kết thúc đúng ở mép dưới màn hình đầu (ở điện thoại là mép trên của thanh dưới, lệch không quá 1 px), chữ không chạm hình, câu gọi và câu đáp mỗi câu một dòng; ở 3 cửa sổ nằm ngang thấp thì hình có màn hình riêng dưới chữ; cửa sổ xếp ngang mà thấp thì hình giữ 28 rem; câu đáp của banner không nhỏ hơn câu đáp nào bên dưới ở 18 cửa sổ, cả hai tiếng; cửa sổ rộng hơn hình thì thảm cỏ vẫn chạy tới mép trái, quán vẫn bám mép phải; món của ngày theo đúng quy tắc (cùng ngày cùng món, 23:59 và 0:00 giờ Việt Nam khác món, nút “Đổi món khác” bằng chuột, ngón tay và bàn phím, chữ O bằng chuột và ngón tay, chữ O, nút và các phần quanh khối chữ không xê dịch khi đổi món; ở 13 cửa sổ rộng từ 900 px và cao từ 700 px, phần này kể cả nút nằm gọn trong một màn hình, ở 2 cửa sổ thấp hơn vẫn thấy trọn nút, ở 6 cỡ điện thoại nút nằm trên thanh dưới); 27 cỡ màn hình từ 320 đến 3840 px không tràn, không cắt chữ, không chồng chữ; chữ phóng 150% và 200% đều sạch ở 12 cỡ từ 320 px: trang không chạy ngang, không cắt chữ, không chồng chữ, logo và các câu lớn còn nguyên; người đọc tự giãn dòng và giãn chữ (WCAG 1.4.12) thì không mất chữ nào ở 6 cỡ; các ô topping cao bằng nhau; thực đơn hai cột đọc theo thứ tự của `menu.json`; nút cao 44 px, không bị hình nào che; tấm bản đồ của Pan lật đúng 5 giây một mặt và chỉ khi đang nằm trên màn hình, chọn mặt nào thì đứng ở mặt đó, lúc đang lật vẫn luôn thấy một mặt, không chữ nào, không ghim nào và không bảng chú thích nào bị cắt hay bị che ở 17 cỡ từ 320 đến 1920 px, cả khi chữ phóng 200%; dòng “© OpenStreetMap” nằm trọn trên nền riêng; ghim đứng đúng chỗ, đường chấm đi từ tay Pan tới ghim của quán này, mỗi dòng chú thích đúng màu của chỗ ấy trên bản đồ, tên Hoàng Sa và Trường Sa nằm ngay dưới quần đảo của mình, ngoài biển; WCAG 2.2 AA; bàn phím; tắt JavaScript; trang chủ dưới 480 kB; CSP chặt, không gọi ra ngoài, không cookie; không ngoặc vuông, không chữ mẫu, không điều chưa xác nhận.

`.github/workflows/pages.yml` chỉ đăng khi bấm tay; `test.yml` chạy kiểm tra. Thư viện Playwright, axe và html-validate chỉ để kiểm tra, không nằm trong trang.

`src/static/menu.jpg` là ảnh thực đơn cũ: Google Maps của quán đang dẫn tới `oola.io.vn/menu.jpg`, nên phải giữ địa chỉ này cho tới khi đổi liên kết trên Google.
