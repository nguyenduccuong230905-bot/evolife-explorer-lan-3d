# Quy tắc giao diện EvoLife Explorer

Áp dụng cho mọi thay đổi trong `frontend/src/**/*.jsx` và file CSS.

## Chữ
- Mỗi màn hình hoặc modal chỉ có 1 tiêu đề và tối đa 1 dòng mô tả (không quá 15 từ). Phần giải thích dài chuyển vào nút "Cách chơi" hoặc tooltip, không hiện sẵn.
- Không đưa tên thuật toán (Markov, Q-Learning, RAM Pool, TCP, WebSocket...) hay con số kỹ thuật (1.081 câu, 93 thực thể...) lên giao diện người chơi. Những thông tin này chỉ để ở trang giới thiệu hoặc Admin.
- Không lặp lại cùng một thông tin trên một màn hình.
- CHỮ IN HOA chỉ dùng cho nhãn nhỏ dưới 3 từ. Tiêu đề và nút viết hoa chữ đầu câu.
- Dùng từ đời thường: "Đăng nhập" thay vì "Khởi chạy", "Mật khẩu" thay vì "Mật mã", "Tên đăng nhập" thay vì "Tên định danh".

## Màu và hiệu ứng
- Chỉ dùng 1 màu nhấn chính (cyan), 1 màu cảnh báo (đỏ) và 2 màu đội (đỏ cho Phe A, xanh dương cho Phe B). Không tô màu viền riêng cho từng nút.
- Mỗi màn hình có đúng 1 nút chính. Nút chính được phát sáng, các nút còn lại dùng kiểu viền mảnh hoặc trong suốt.
- Không dùng glow neon cho chữ thường hoặc khung thường.

## Hình và biểu tượng
- Không dùng emoji làm icon trong nút, tiêu đề hay thẻ. Dùng một bộ icon duy nhất (lucide-react).
- Sinh vật phải hiển thị bằng ảnh thumbnail render từ chính model .glb của nó, không dùng emoji thay thế.

## Bố cục
- Thiết kế cho 1366x768 và máy chiếu 1280x720 trước tiên. Phần quan trọng nhất (câu hỏi, đấu trường 3D, mã PIN) phải nằm trọn trong màn hình đầu, không phải cuộn.
- Panel nổi không được chồng lên nhau. Panel phụ (radar, danh sách sinh vật, bàn cờ 20 ô) mặc định thu gọn khi đang hỏi đáp hoặc đánh nhau.
- Ở sảnh chờ, mã PIN cao ít nhất 96px và QR rộng ít nhất 280px để đọc và quét được từ cuối lớp.
- Khoảng cách theo thang 4/8/16/24/32px. Chữ nội dung tối thiểu 14px.

## Khi sửa
- Chỉ sửa JSX và CSS phần trình bày. Không đổi logic, state, API, tên message WebSocket.
- Ưu tiên xóa, gộp, ẩn hơn là thêm. Không thêm tính năng mới khi chưa được yêu cầu.
- Sửa xong phải mở trình duyệt, chụp màn hình ở 1366x768 và 390x844, rồi đối chiếu lại với các quy tắc trên.
