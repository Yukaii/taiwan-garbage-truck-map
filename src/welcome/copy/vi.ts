import type { WelcomeCopy } from './types';

export const vi: WelcomeCopy = {
  meta: {
    title: 'Hướng dẫn đổ rác & Lịch xe rác Đài Loan | Bản đồ Xe Rác',
    description:
      'Nghe tiếng nhạc Für Elise đầu ngõ? Tìm hiểu cách đổ rác ở Đài Loan và xem lịch, điểm dừng xe rác tại Đài Bắc, Tân Bắc, Đài Trung, Cao Hùng và nhiều thành phố khác.',
    siteName: 'Bản đồ Xe Rác Đài Loan',
  },
  skipToContent: 'Chuyển đến nội dung chính',
  nav: {
    brand: 'Bản đồ Xe Rác',
    openMap: 'Mở bản đồ',
    langLabel: 'Chọn ngôn ngữ',
    toggleThemeLight: 'Chuyển sang chế độ sáng',
    toggleThemeDark: 'Chuyển sang chế độ tối',
  },
  hero: {
    badge: 'Nét sinh hoạt quen thuộc mỗi chiều ở Đài Loan',
    titleLine1: 'Nghe thấy tiếng nhạc?',
    titleLine2: 'Ra đón xe rác ngay thôi!',
    subtitle:
      'Xe rác màu vàng phát bản Für Elise hoặc Lời Cầu Nguyện Của Thiếu Nữ, cả xóm xách túi rác ra chờ. Đừng đoán giờ nữa: mở bản đồ để xem ngay điểm dừng, tuyến xe và giờ đến.',
    ctaPrimary: 'Mở bản đồ xe rác',
    ctaSecondary: 'Xem giao diện bản đồ',
    sceneAriaLabel:
      'Minh họa con ngõ buổi tối ở Đài Loan với xe rác màu vàng phát nhạc, xe tái chế chạy phía sau, hàng xóm xách túi rác và người đi xe máy đuổi theo xe rác ban đêm',
    game: {
      prompt: 'Khởi động tay nào: ném túi rác trúng thùng xe!',
      tossButton: 'Ném túi rác!',
      scoreLabel: (n) => `Đã ném trúng ${n} túi`,
      ranks: {
        idle: 'Nhấn nút hoặc chạm vào tranh để ném thử',
        first: 'Chuẩn xác! Kịp ngay chuyến xe hôm nay rồi.',
        good: 'Cao thủ đầu ngõ, hàng xóm vỗ tay rần rần!',
        great: 'Đường bóng đỉnh như ném vòng chợ đêm!',
        master: 'Bậc thầy săn xe rác! Chuẩn dân bản địa Đài Loan.',
      },
      hitFeedback: ['Vào!', 'Chuẩn!', 'Đẹp!', 'Kịp!'],
      ariaAnnouncement: (count, feedback) => `${feedback} Đã ném trúng ${count} túi.`,
    },
  },
  showcase: {
    eyebrow: 'Khi mở bản đồ',
    title: 'Đếm ngược giờ đến cho từng điểm dừng',
    subtitle: 'Mỗi điểm dừng đều có đồng hồ đếm ngược, và từng tuyến hiển thị đầy đủ thứ tự các điểm.',
    card: {
      title: 'Thẻ điểm dừng',
      body: 'Còn mấy phút xe tới, hôm nay thu loại rác nào; chỉ đường, lưu điểm hoặc chia sẻ chỉ với một chạm.',
    },
    route: {
      title: 'Toàn bộ tuyến xe',
      body: 'Xếp theo đúng thứ tự xe chạy, điểm đã qua chuyển màu xám. Vị trí xe ước tính theo lịch trình chính thức (Tân Bắc và Đài Trung có thêm GPS trực tiếp).',
    },
    demoNote: 'Màn hình minh họa: tên đường hiển thị tiếng Anh/tiếng Trung, còn giao diện theo ngôn ngữ bạn chọn.',
  },
  story: {
    eyebrow: 'Cảm hứng tạo nên bản đồ',
    quote: '“Chờ xe rác bị động quá, mình sẽ tự đi tìm xe rác!”',
    nightBadge: '22:00 · Cao Hùng',
    summary:
      'Một chị người Hàn sống tại Đài Loan rất muốn tự tay ném rác lên xe rác, nhưng chung cư ở Cao Hùng lại có phòng rác nên chẳng bao giờ gặp xe. Thế là 10 giờ tối, chị nhờ chồng nổ xe máy đi tìm xe rác. Bản đồ này ra đời để ai cũng có thể mở lên là tìm thấy chuyến xe kế tiếp.',
    creditPrefix: 'Lấy cảm hứng từ truyện tranh Instagram của ',
    creditAuthorHandle: '@yun_san1208',
    creditMiddle: ' mang tên ',
    creditComicTitle: '“Danh sách ước mơ ở Đài Loan của người Hàn: Đi đổ rác”',
    creditSuffix: '. Cảm ơn bạn đã vẽ đời sống Đài Loan thật dễ thương.',
    creditAriaPost: 'Xem bài đăng truyện tranh gốc của @yun_san1208 trên Instagram',
    creditAriaAuthor: 'Ghé thăm trang Instagram của @yun_san1208',
  },
  cities: {
    eyebrow: 'Phạm vi hỗ trợ',
    title: 'Hỗ trợ 11 thành phố & huyện tại Đài Loan',
    subtitle: 'Hơn 90.000 khung giờ điểm dừng chính thức, tự động cập nhật hàng tuần từ dữ liệu mở của chính phủ, kèm bảng giờ theo quận (tiếng Trung).',
    scheduleCta: 'Xem lịch trình',
    mapCta: 'Khám phá tất cả điểm dừng trên bản đồ',
  },
  tips: {
    eyebrow: 'Cẩm nang đổ rác tại Đài Loan',
    title: '5 điều cần nhớ trước khi mang rác đi đổ',
    items: [
      {
        title: 'Phân loại sẵn 3 nhóm trước khi ra ngoài',
        body: 'Tách riêng rác sinh hoạt, đồ tái chế (giấy, chai nhựa, kim loại…) và rác thực phẩm. Đổ trực tiếp rác thực phẩm vào thùng trên xe, không ném túi nilon vào.',
      },
      {
        title: 'Đài Bắc & Tân Bắc bắt buộc dùng túi rác chuyên dụng',
        body: 'Rác sinh hoạt ở Đài Bắc và Tân Bắc phải đựng trong túi chuyên dụng (mua ở cửa hàng tiện lợi, siêu thị); đồ tái chế không cần. Cơ Long, Đào Viên, Tân Trúc, Đài Trung, Đài Nam, Cao Hùng, Nghi Lan, Chương Hóa & Vân Lâm dùng túi thường được.',
      },
      {
        title: 'Xe vàng thu rác sinh hoạt, xe trắng/xanh thu tái chế',
        body: 'Ném rác sinh hoạt lên xe vàng (thùng rác thực phẩm treo phía sau xe). Xe tái chế thường chạy ngay sau hoặc đi theo ngày quy định.',
      },
      {
        title: 'Chú ý ngày nghỉ (thường là Thứ Tư & Chủ Nhật)',
        body: 'Đài Bắc và Cao Hùng nghỉ Thứ Tư và Chủ Nhật; Tân Bắc, Đài Trung tùy từng điểm dừng. Hãy kiểm tra bản đồ trước khi mang rác ra.',
      },
      {
        title: 'Ra điểm hẹn sớm 5 phút',
        body: 'Tùy giao thông và lượng rác từng hôm, xe có thể đến sớm hoặc trễ vài phút.',
      },
    ],
  },
  bins: {
    eyebrow: 'Cần tìm thùng rác ngoài đường?',
    title: 'Thùng rác công cộng ở Đài Bắc nằm ở đâu?',
    body: 'Thùng rác công cộng ở Đài Bắc khá ít, chủ yếu ở trạm xe buýt, cửa ra MRT và dọc vỉa hè. Bản đồ có thể hiển thị hơn 600 thùng rác cho người đi bộ cùng hơn 100 địa điểm như ga MRT và công viên. Chỉ dùng cho rác nhỏ mang theo người; cấm bỏ rác sinh hoạt gia đình (phạt tối đa NT$6.000), hãy mang ra xe rác.',
    mapCta: 'Hiện thùng rác trên bản đồ',
    listCta: 'Danh sách theo quận (tiếng Trung)',
  },
  finalCta: {
    title: 'Sẵn sàng đón chuyến xe rác tối nay chưa?',
    body: 'Không cần tải app. Mở trực tiếp trên trình duyệt, lưu các điểm hay đổ và thêm vào màn hình chính để xem lịch ngay cả khi không có mạng.',
    button: 'Mở Bản đồ Xe Rác',
  },
  footer: {
    navLabel: 'Liên kết cuối trang',
    openMap: 'Bản đồ tương tác',
    llms: 'Hướng dẫn AI (llms.txt)',
    mcp: 'Máy chủ MCP',
    github: 'GitHub',
    privacy: 'Chính sách quyền riêng tư',
    disclaimer:
      'Lịch trình được tổng hợp từ dữ liệu mở của chính quyền địa phương và Bộ Môi trường Đài Loan. Giờ đến thực tế có thể thay đổi tùy tình hình giao thông.',
  },
};
