(() => {
  const STORAGE_KEY = 'cavet_ai_ops_autopilot_v3';
  const SHEET_URL = 'https://docs.google.com/spreadsheets/d/1Auw2S1p4H8Dri-_eVolPjxJjCeKgd52XL3lnQrAiff0/edit';

  const ROLES = {
    admin: { label: 'Giám đốc / Admin', name: 'Lương Minh Hiếu', perms: ['approve', 'crm_edit', 'settings'] },
    advisor: { label: 'Cố vấn duyệt', name: 'Trần Minh Khoa', perms: ['approve', 'crm_edit'] },
    sale: { label: 'Sale hiện trường', name: 'Nguyễn Thị Hạnh', perms: [] },
  };

  const GROUP_LIST = [
    ['Hội Sử Dụng & Mua Bán Toyota Vios VN', 'Ô tô', 'Toàn quốc', 142000],
    ['Cộng Đồng Vay Tiêu Dùng Nhanh HCM - Bình Dương', 'Vay tiêu dùng', 'TP.HCM', 98400],
    ['Hội Anh Em Lái Xe Công Nghệ & Dịch Vụ Miền Nam', 'Ô tô dịch vụ', 'TP.HCM', 186000],
    ['Hội Chủ Xe Honda Vision & Lead Toàn Quốc', 'Xe máy', 'Toàn quốc', 112500],
    ['Hội Mê Xe Bán Tải Ford Ranger - Hilux VN', 'Ô tô', 'Toàn quốc', 164000],
    ['Hội Mitsubishi Xpander Club Vietnam', 'Ô tô', 'Toàn quốc', 135200],
    ['Chợ Xe Máy Cũ TP.HCM - Bình Dương - Đồng Nai', 'Xe máy', 'TP.HCM', 228000],
    ['Hội Tài Xế GrabCar - BeCar - XanhSM Hà Nội', 'Ô tô dịch vụ', 'Hà Nội', 154300],
    ['Cộng Đồng Vay Tiền Nhanh Hà Nội & Miền Bắc', 'Vay tiêu dùng', 'Hà Nội', 87600],
    ['Hội Mazda 3 & CX-5 Vietnam Official', 'Ô tô', 'Toàn quốc', 129000],
    ['Hội Hyundai Accent & SantaFe Việt Nam', 'Ô tô', 'Toàn quốc', 118400],
    ['Hội Honda SH 150i / 160i / SH Mode Club VN', 'Xe máy', 'Toàn quốc', 173000],
    ['Chợ Mua Bán Ô Tô Cũ Đà Nẵng & Miền Trung', 'Ô tô', 'Đà Nẵng', 91200],
    ['Hội Vay Vốn Kinh Doanh Nhỏ & Tiểu Thương VN', 'Vay tiêu dùng', 'Toàn quốc', 104800],
    ['Hội Kia Seltos - Sonet - K3 Club Vietnam', 'Ô tô', 'Toàn quốc', 84500],
    ['Hội Xe Hợp Đồng Du Lịch 4-7-16 Chỗ Miền Tây', 'Ô tô dịch vụ', 'Cần Thơ', 67900],
    ['Hội Honda Air Blade & Vario Việt Nam', 'Xe máy', 'Toàn quốc', 149200],
    ['Hội Tài Xế Xe Tải Nhẹ & Bán Tải Bình Dương', 'Ô tô', 'Bình Dương', 76400],
    ['Hội Chủ Xe Toyota Fortuner & Innova Club', 'Ô tô', 'Toàn quốc', 121800],
    ['Hỗ Trợ Tài Chính Cá Nhân Đà Nẵng - Quảng Nam', 'Vay tiêu dùng', 'Đà Nẵng', 53200],
    ['Hội Thợ Sửa Xe Máy & Gara Chuyên Nghiệp VN', 'Cộng đồng thợ xe', 'Toàn quốc', 94100],
    ['Hội Chủ Gara & Kỹ Thuật Viên Ô Tô Việt Nam', 'Cộng đồng thợ xe', 'Toàn quốc', 78300],
    ['Hội VinFast VF5 - VF6 - VF8 Cộng Đồng Chủ Xe', 'Ô tô', 'Toàn quốc', 139600],
    ['Chợ Xe Máy Chính Chủ Hà Nội - Bắc Ninh', 'Xe máy', 'Hà Nội', 162000],
    ['Hội Vay Tiêu Dùng & Xoay Vốn Đồng Nai', 'Vay tiêu dùng', 'Đồng Nai', 61500],
    ['Hội Xe Dịch Vụ Sân Bay Nội Bài & Liên Tỉnh', 'Ô tô dịch vụ', 'Hà Nội', 58900],
    ['Hội Honda Winner X & Yamaha Exciter Club VN', 'Xe máy', 'Toàn quốc', 132400],
    ['Hội Vespa Sprint & Primavera Vietnam', 'Xe máy', 'TP.HCM', 64800],
    ['Hội Chủ Xe Kia Morning & Hyundai i10 VN', 'Ô tô', 'Toàn quốc', 115700],
    ['Cộng Đồng Tài Chính & Xoay Vốn Cần Thơ', 'Vay tiêu dùng', 'Cần Thơ', 49300],
    ['Hội Honda City & Civic Vietnam Club', 'Ô tô', 'Toàn quốc', 96700],
    ['Chợ Ô Tô Cũ Hải Phòng - Quảng Ninh', 'Ô tô', 'Hải Phòng', 83100],
    ['Hội Mua Bán Xe Máy Cũ Cần Thơ & Miền Tây', 'Xe máy', 'Cần Thơ', 108900],
    ['Hội Tài Chính & Cầm Đồ Minh Bạch TP.HCM', 'Vay tiêu dùng', 'TP.HCM', 72400],
    ['Hội Anh Em Shipper & Xe Máy Công Nghệ HCM', 'Xe máy', 'TP.HCM', 194500],
    ['Hội Anh Em Shipper & Xe Máy Công Nghệ Hà Nội', 'Xe máy', 'Hà Nội', 168200],
    ['Hội Kinh Doanh Vật Liệu & Chủ Xe Tải Đồng Nai', 'Ô tô', 'Đồng Nai', 44600],
    ['Hội Yêu Xe Mercedes - BMW - Audi Đã Qua Sử Dụng', 'Ô tô', 'Toàn quốc', 88900],
    ['Hội Hỗ Trợ Vốn Tiểu Thương Chợ Đầu Mối HCM', 'Vay tiêu dùng', 'TP.HCM', 57100],
    ['Hội Vay Vốn Nhanh Hải Phòng - Hải Dương', 'Vay tiêu dùng', 'Hải Phòng', 46200],
    ['Hội Chủ Xe Ford Everest & Territory VN', 'Ô tô', 'Toàn quốc', 79800],
    ['Hội Yamaha Grande - NVX - Janus Việt Nam', 'Xe máy', 'Toàn quốc', 62300],
    ['Hội Tài Xế Đường Dài & Xe Ghép Bắc Nam', 'Ô tô dịch vụ', 'Nghệ An', 81500],
    ['Cộng Đồng Mua Bán Xe Máy Đà Nẵng - Huế', 'Xe máy', 'Đà Nẵng', 74900],
    ['Hội Hỗ Trợ Tài Chính Bắc Ninh - Bắc Giang', 'Vay tiêu dùng', 'Bắc Ninh', 52800],
    ['Hội Xe Gia Đình Toyota Corolla Cross VN', 'Ô tô', 'Toàn quốc', 93400],
    ['Hội Chủ Xe Suzuki XL7 & Ertiga Club', 'Ô tô', 'Toàn quốc', 58700],
    ['Cộng Đồng Kinh Doanh Quán Ăn & Chủ Xe HCM', 'Vay tiêu dùng', 'TP.HCM', 69100],
    ['Hội Thợ Sơn Gò Hàn & Chăm Sóc Xe Detailing VN', 'Cộng đồng thợ xe', 'Toàn quốc', 66400],
    ['Hội Chủ Xe Honda Wave Alpha & Future VN', 'Xe máy', 'Toàn quốc', 119300],
    ['Hội Tài Xế Xe Hợp Đồng Nha Trang - Khánh Hòa', 'Ô tô dịch vụ', 'Khánh Hòa', 41800],
    ['Hội Mua Bán Ô Tô Cũ Nghệ An - Hà Tĩnh', 'Ô tô', 'Nghệ An', 73600],
    ['Cộng Đồng Vay Nhanh Không Giữ Xe Toàn Quốc', 'Vay tiêu dùng', 'Toàn quốc', 127400],
    ['Hội Độ Đèn & Phụ Kiện Ô Tô Miền Bắc', 'Cộng đồng thợ xe', 'Hà Nội', 85200],
    ['Hội Độ Xe & Bảo Dưỡng Xe Máy Bình Dương', 'Cộng đồng thợ xe', 'Bình Dương', 54900],
    ['Hội Chủ Xe Doanh Nghiệp Nhỏ & Vốn Lưu Động VN', 'Vay tiêu dùng', 'Toàn quốc', 91700],
  ];

  const AUTO_SCENARIOS = {
    signals: [
      { groupName: 'Hội Tài Xế GrabCar - BeCar Hà Nội', customerName: 'Trịnh Quang Huy', province: 'Hà Nội', postExcerpt: 'Xe Hyundai Accent 2021 biển vàng chạy dịch vụ, cần xoay gấp 160tr sửa nhà, cầm cavet không giữ xe ở Hà Đông.' },
      { groupName: 'Chợ Xe Máy Cũ TP.HCM - Bình Dương', customerName: 'Nguyễn Ngọc Bảo Trâm', province: 'TP.HCM', postExcerpt: 'Em có Honda Lead 2023 chính chủ ở Gò Vấp, cần vay nhanh 20 triệu giải ngân trong ngày vẫn giữ xe đi làm.' },
      { groupName: 'Hội Mazda 3 & CX-5 Vietnam', customerName: 'Hoàng Đức Mạnh', province: 'Hải Phòng', postExcerpt: 'CX-5 2021 không nợ bank cần vay lưu động theo cavet 380 triệu thủ tục nhanh gọn bảo mật.' },
      { groupName: 'Hội Xe Hợp Đồng Du Lịch Miền Tây', customerName: 'Phan Thanh Điền', province: 'Cần Thơ', postExcerpt: 'Đang cần 240tr đặt cọc hợp đồng xe du lịch Tết, có Toyota Innova 2020 chính chủ tại Ninh Kiều không giữ xe.' },
      { groupName: 'Hội Honda SH 150i / 160i Club VN', customerName: 'Vũ Quốc Khánh', province: 'Bắc Ninh', postExcerpt: 'SH 160i 2024 biển 99 chính chủ vay cavet được bao nhiêu? Cần gấp 45tr giải ngân hôm nay.' },
    ],
    zaloIntakes: [
      { advisor: 'Trần Minh Khoa', text: 'Khách anh Nguyễn Thành Đạt 0909.812.345 ở Thủ Đức HCM, xe Mazda CX-5 2022 biển 51K-771.28 cavet chính chủ đề xuất vay 420tr đang thẩm định.' },
      { advisor: 'Nguyễn Thị Hạnh', text: 'Lên hồ sơ chị Phạm Thị Thu Thảo sđt 0975332198 Cầu Giấy Hà Nội. Xe Honda SH 160i 2024 biển 29B2-668.19 chính chủ, đã giải ngân 45 triệu CK xong!' },
      { advisor: 'Phạm Gia Bảo', text: 'Tiếp nhận gấp anh Võ Minh Hải 0914228765 Biên Hòa Đồng Nai xe Xpander 2021 biển 60A-904.12 vay 210tr chờ ký HĐ chiều nay.' },
    ],
    incomingChats: [
      { channel: 'Fanpage Messenger', customerName: 'Lê Minh Khang', text: 'Shop ơi mình có xe Toyota Vios 2022 chính chủ ở Bình Dương muốn vay 200tr, số 0916448822, chiều nay 14h30 chạy xe qua được không?' },
      { channel: 'Website Widget 24/7', customerName: 'Đỗ Thị Ngọc Mai', text: 'Xe Honda City 2021 của mình đang trả góp ngân hàng có cavet photo muốn vay thêm 120tr được không? SĐT 0984551209 ở Hà Nội' },
    ],
  };

  function createSeed() {
    return {
      role: 'admin',
      autoPilot: {
        enabled: true,
        intervalSec: 18,
        autoPromoteScore: 88,
        autoApproveSmallMoto: false,
        autoSendDueCare: true,
        stepCursor: 0,
        cyclesRun: 0,
        lastNightlyCronAt: '',
      },
      settings: {
        brandName: 'CavetAI Finance',
        hotline: '1900 6886',
        motoMin: 3000000,
        motoMax: 50000000,
        carMin: 50000000,
        carMax: 2000000000,
        maxLtvPercent: 75,
        monthlyRatePercent: 1.6,
        monthlyFeePercent: 1.2,
        nightlyScanWindow: '01:00 – 05:45 hằng đêm (GitHub Actions + Auto-Pilot)',
        geminiApiKey: '',
        geminiModel: 'gemini-4-hydrogen',
        sheetsScriptUrl: '',
        lastSheetsSyncAt: '',
      },
      autoLogs: [
        { time: nowTime(), agent: 'Hệ thống Auto-Pilot', status: 'SẴN SÀNG', text: 'Đã bật chế độ Tự động vận hành 6 AI Agent liên hoàn (chu kỳ 18 giây + lịch đêm 01:00 VN).' },
      ],
      branches: [
        { id: 'BR-01', name: 'PGD Tân Bình', province: 'TP.HCM', address: '188 Cộng Hòa, Q. Tân Bình', manager: 'Trần Minh Khoa', hotline: '0908 688 101' },
        { id: 'BR-02', name: 'PGD TP. Thủ Đức', province: 'TP.HCM', address: '245 Võ Văn Ngân, TP. Thủ Đức', manager: 'Lê Quốc Tuấn', hotline: '0908 688 102' },
        { id: 'BR-03', name: 'PGD Cầu Giấy', province: 'Hà Nội', address: '112 Trần Duy Hưng, Cầu Giấy', manager: 'Nguyễn Thị Hạnh', hotline: '0982 688 201' },
        { id: 'BR-04', name: 'PGD Thủ Dầu Một', province: 'Bình Dương', address: '420 Đại lộ Bình Dương', manager: 'Đoàn Văn Thắng', hotline: '0918 688 301' },
        { id: 'BR-05', name: 'PGD Biên Hòa', province: 'Đồng Nai', address: '98 Phạm Văn Thuận, Biên Hòa', manager: 'Võ Thanh Lâm', hotline: '0919 688 401' },
        { id: 'BR-06', name: 'PGD Hải Châu', province: 'Đà Nẵng', address: '76 Nguyễn Văn Linh, Hải Châu', manager: 'Phạm Gia Bảo', hotline: '0905 688 501' },
        { id: 'BR-07', name: 'PGD Ninh Kiều', province: 'Cần Thơ', address: '54 Đường 30/4, Ninh Kiều', manager: 'Huỳnh Tấn Phát', hotline: '0939 688 601' },
      ],
      vehicleCatalog: [
        { id: 'VEH-01', label: 'Honda SH 150i/160i', type: 'Xe máy', basePrice: 82000000, keywords: ['sh 150', 'sh150', 'sh 160', 'sh160'] },
        { id: 'VEH-02', label: 'Honda SH Mode', type: 'Xe máy', basePrice: 54000000, keywords: ['sh mode', 'shmode'] },
        { id: 'VEH-03', label: 'Vespa Sprint/Primavera', type: 'Xe máy', basePrice: 64000000, keywords: ['vespa', 'sprint'] },
        { id: 'VEH-04', label: 'Honda Air Blade', type: 'Xe máy', basePrice: 40000000, keywords: ['air blade', 'ab 160', 'ab160', 'ab 125'] },
        { id: 'VEH-05', label: 'Honda Lead', type: 'Xe máy', basePrice: 36000000, keywords: ['lead'] },
        { id: 'VEH-06', label: 'Honda Vision', type: 'Xe máy', basePrice: 28000000, keywords: ['vision'] },
        { id: 'VEH-07', label: 'Honda Winner X / Exciter', type: 'Xe máy', basePrice: 32000000, keywords: ['winner', 'exciter'] },
        { id: 'VEH-08', label: 'Toyota Vios', type: 'Ô tô', basePrice: 410000000, keywords: ['vios'] },
        { id: 'VEH-09', label: 'Hyundai Accent', type: 'Ô tô', basePrice: 405000000, keywords: ['accent'] },
        { id: 'VEH-10', label: 'Honda City', type: 'Ô tô', basePrice: 445000000, keywords: ['city'] },
        { id: 'VEH-11', label: 'Mitsubishi Xpander', type: 'Ô tô', basePrice: 480000000, keywords: ['xpander'] },
        { id: 'VEH-12', label: 'Kia Seltos / Corolla Cross', type: 'Ô tô', basePrice: 580000000, keywords: ['seltos', 'cross'] },
        { id: 'VEH-13', label: 'Mazda 3', type: 'Ô tô', basePrice: 520000000, keywords: ['mazda 3', 'mazda3'] },
        { id: 'VEH-14', label: 'Mazda CX-5 / Tucson', type: 'Ô tô', basePrice: 720000000, keywords: ['cx-5', 'cx5', 'tucson'] },
        { id: 'VEH-15', label: 'Ford Ranger / Hilux', type: 'Ô tô', basePrice: 640000000, keywords: ['ranger', 'hilux'] },
        { id: 'VEH-16', label: 'Toyota Fortuner / SantaFe', type: 'Ô tô', basePrice: 860000000, keywords: ['fortuner', 'santafe'] },
        { id: 'VEH-17', label: 'Toyota Innova / Veloz', type: 'Ô tô', basePrice: 560000000, keywords: ['innova', 'veloz'] },
        { id: 'VEH-18', label: 'VinFast VF5 / VF8', type: 'Ô tô', basePrice: 520000000, keywords: ['vf5', 'vf8', 'vinfast'] },
      ],
      groups: GROUP_LIST.map(([name, category, province, members], i) => ({
        id: 'GRP-' + String(i + 1).padStart(2, '0'),
        name, category, province, members,
        active: true,
        postsScanned: 38 + ((i * 19) % 82),
      })),
      signalLeads: [
        {
          id: 'SIG-101', scannedAt: '05:30', groupName: 'Hội Sử Dụng & Mua Bán Toyota Vios VN',
          customerName: 'Nguyễn Văn Hùng', province: 'Hà Nội', assetType: 'Cavet Ô tô',
          vehicleModel: 'Toyota Vios G 2021', requestedAmount: 180000000, signalScore: 94,
          postExcerpt: 'Cần xoay gấp 180tr nhập hàng Tết, xe Vios 2021 chính chủ vẫn cần chạy dịch vụ mỗi ngày, không gửi bãi',
          draftGreeting: 'Chào anh Hùng, bên em chuyên hỗ trợ vay bằng cavet Vios 2021 giải ngân 2h, chỉ giữ đăng ký gốc (cấp giấy đi đường hợp lệ) nên anh vẫn chạy xe bình thường. Em gửi bảng tính gói 180tr chi tiết anh tham khảo nhé?',
          status: 'Chờ duyệt gửi',
        },
        {
          id: 'SIG-102', scannedAt: '05:35', groupName: 'Cộng Đồng Vay Tiêu Dùng Nhanh HCM - Bình Dương',
          customerName: 'Trần Thị Minh Thư', province: 'TP.HCM', assetType: 'Cavet Xe máy',
          vehicleModel: 'Honda SH 150i 2022', requestedAmount: 35000000, signalScore: 91,
          postExcerpt: 'Mình ở Bình Thạnh cần vay 35tr bằng cavet SH150i chính chủ, có chỗ nào làm trong ngày không giữ xe ko ạ?',
          draftGreeting: 'Chào chị Thư ạ, cavet SH 150i đời 2022 bên em định giá hỗ trợ tới 45tr, giải ngân 30 phút tại Bình Thạnh và chị vẫn giữ xe đi lại bình thường. Chị cho em xin SĐT Zalo gửi bảng góp rõ ràng nhé!',
          status: 'Chờ duyệt gửi',
        },
        {
          id: 'SIG-103', scannedAt: '05:42', groupName: 'Hội Anh Em Lái Xe Công Nghệ & Dịch Vụ Miền Nam',
          customerName: 'Lê Hoàng Nam', province: 'Bình Dương', assetType: 'Cavet Ô tô',
          vehicleModel: 'Mitsubishi Xpander 2020', requestedAmount: 220000000, signalScore: 88,
          postExcerpt: 'Xe Xpander 2020 biển 61 đang chạy hợp đồng, muốn cầm đăng ký xoay vốn 200-220tr khoảng 12 tháng',
          draftGreeting: 'Chào anh Nam, dòng Xpander 2020 biển 61 bên em duyệt nhanh hạn mức đến 250tr theo cavet, không giữ xe để anh chạy hợp đồng liên tục. Anh nhắn Zalo em tư vấn mức trả góp nhẹ nhất nhé!',
          status: 'Đã chuyển Tư vấn',
        },
        {
          id: 'SIG-104', scannedAt: '05:48', groupName: 'Hội Chủ Xe Honda Vision & Lead Toàn Quốc',
          customerName: 'Phạm Quốc Đạt', province: 'Đà Nẵng', assetType: 'Cavet Xe máy',
          vehicleModel: 'Honda Vision 2023', requestedAmount: 15000000, signalScore: 84,
          postExcerpt: 'Cần mượn tạm 15 triệu đóng viện phí cho người nhà, có cavet Vision 2023 chính chủ tại Hải Châu',
          draftGreeting: 'Chào anh Đạt, chia sẻ với gia đình ạ. Với cavet Vision 2023 chính chủ tại Đà Nẵng, bên em duyệt ưu tiên 20 phút, giữ cavet không giữ xe. Anh để lại SĐT em hỗ trợ ngay nhé!',
          status: 'Chờ duyệt gửi',
        },
        {
          id: 'SIG-105', scannedAt: '05:54', groupName: 'Hội Mê Xe Bán Tải Ford Ranger - Hilux VN',
          customerName: 'Võ Thanh Tùng', province: 'Đồng Nai', assetType: 'Cavet Ô tô',
          vehicleModel: 'Ford Ranger XLS 2022', requestedAmount: 350000000, signalScore: 86,
          postExcerpt: 'Cần vốn quay vòng công trình 350tr, có bán tải Ranger 2022 tên cá nhân không nợ ngân hàng',
          draftGreeting: 'Chào anh Tùng, Ranger XLS 2022 không vướng bank bên em hỗ trợ tới 450tr chỉ cần cavet gốc, giải ngân trong ngày kịp tiến độ công trình. Em gửi anh phương án lãi ưu đãi gói trên 300tr nhé!',
          status: 'Chờ duyệt gửi',
        },
      ],
      chatSessions: [
        {
          id: 'CHAT-201', channel: 'Fanpage Messenger', customerName: 'Đặng Minh Quân',
          phone: '0908451279', vehicleModel: 'Honda Air Blade 160 (2023)', requestedAmount: 22000000,
          appointmentTime: '10:30 hôm nay', branch: 'Quận Tân Bình, TP.HCM',
          escalated: false, escalationReason: '', status: 'Đã chốt lịch hẹn',
          messages: [
            { role: 'customer', text: 'Shop ơi mình có con Air Blade 160 đời 2023 chính chủ muốn vay 22tr bằng cavet có giữ xe không?', time: '08:31' },
            { role: 'ai', text: 'Chào anh Quân! Với Honda Air Blade 160 đời 2023 chính chủ, bên em hỗ trợ vay từ 22–30 triệu, CHỈ GIỮ CAVET GỐC (không giữ xe, anh vẫn đi làm bình thường) và giải ngân 20–30 phút ạ. Anh đang ở khu vực nào và cho em xin SĐT để giữ suất thẩm định nhanh hôm nay nhé?', time: '08:31' },
            { role: 'customer', text: 'Mình ở Tân Bình, số mình 0908451279. Sáng nay 10h30 mình chạy xe qua được không?', time: '08:36' },
            { role: 'ai', text: 'Dạ tuyệt vời anh Quân! Em đã xác nhận lịch hẹn 10:30 hôm nay tại PGD Tân Bình. Anh nhớ mang theo CCCD gắn chip + Cavet gốc + xe để đối chiếu 15 phút và chuyển khoản ngay ạ!', time: '08:36' },
          ],
        },
        {
          id: 'CHAT-202', channel: 'Website Widget 24/7', customerName: 'Bùi Thị Lan Anh',
          phone: '0973882104', vehicleModel: 'Mazda 3 Luxury 2020 (đang trả góp bank)', requestedAmount: 150000000,
          appointmentTime: 'Chờ cố vấn gọi lại', branch: 'Cầu Giấy, Hà Nội',
          escalated: true, escalationReason: 'Xe đang thế chấp ngân hàng / cavet photo có biên nhận — cần thẩm định đáo hạn & pháp lý chuyên sâu',
          status: 'Chờ người thật gọi',
          messages: [
            { role: 'customer', text: 'Chào bạn, xe Mazda 3 Luxury 2020 của mình đang trả góp ngân hàng chỉ có cavet photo có biên nhận thế chấp, muốn vay thêm 150tr hoặc đáo hạn được không? SĐT 0973882104', time: '09:10' },
            { role: 'ai', text: 'Chào chị Lan Anh! Trường hợp xe đang thế chấp ngân hàng cần kiểm tra dư nợ gốc và phương án đáo hạn/pháp lý riêng. Em đã chuyển hồ sơ KHẨN cho Chuyên viên Thẩm định Ô tô tại Cầu Giấy gọi trực tiếp vào số 0973882104 trong 5 phút tới ạ!', time: '09:10', handoff: true },
          ],
        },
        {
          id: 'CHAT-204', channel: 'Website Widget 24/7', customerName: 'Trương Văn Khánh',
          phone: '0934118920', vehicleModel: 'Honda Winner X 2021 (không chính chủ)', requestedAmount: 12000000,
          appointmentTime: 'Chờ cố vấn gọi lại', branch: 'Thủ Dầu Một, Bình Dương',
          escalated: true, escalationReason: 'Xe không chính chủ / giấy viết tay — cần kiểm tra hồ sơ ủy quyền & xác minh trực tiếp',
          status: 'Chờ người thật gọi',
          messages: [
            { role: 'customer', text: 'Xe Winner X 2021 mua lại có giấy viết tay chưa sang tên chính chủ vay 12tr được không bạn? Số 0934118920 ở Bình Dương', time: '09:41' },
            { role: 'ai', text: 'Chào anh Khánh! Với xe mua lại chưa sang tên chính chủ, bên em vẫn có thể xem xét nếu có hợp đồng mua bán/ủy quyền hoặc xác minh nguồn gốc hợp lệ. Em đã chuyển thông tin cho Cố vấn PGD Thủ Dầu Một gọi lại số 0934118920 hướng dẫn chi tiết giúp anh nhé!', time: '09:41', handoff: true },
          ],
        },
      ],
      approvals: [
        {
          id: 'APR-301', leadId: 'SIG-101', customerName: 'Nguyễn Văn Hùng', channel: 'Zalo / Messenger',
          assetSummary: 'Toyota Vios G 2021 (Định giá ~370tr)', proposedAmount: 180000000, termMonths: 12, estimatedMonthly: 17800000,
          draftMessage: 'Chào anh Hùng, phương án vay 180tr theo cavet Vios G 2021 (chỉ giữ cavet, xe anh vẫn chạy bình thường): giải ngân trong 2 giờ, kỳ hạn 12 tháng trả góp ~17,8tr/tháng, tất toán trước hạn rõ ràng. Anh ghé PGD Cầu Giấy hoặc đặt thẩm định tận nơi nhé!',
          advisorName: '', approvedAt: '', status: 'Chờ cố vấn duyệt',
        },
        {
          id: 'APR-302', leadId: 'SIG-102', customerName: 'Trần Thị Minh Thư', channel: 'Zalo',
          assetSummary: 'Honda SH 150i 2022 (Định giá ~72tr)', proposedAmount: 35000000, termMonths: 12, estimatedMonthly: 3450000,
          draftMessage: 'Chào chị Thư, gói vay 35tr bằng cavet SH 150i 2022 tại Bình Thạnh: chỉ cần CCCD + cavet gốc, duyệt 30 phút, nhận tiền chuyển khoản ngay và chị vẫn giữ xe đi làm bình thường ạ.',
          advisorName: '', approvedAt: '', status: 'Chờ cố vấn duyệt',
        },
        {
          id: 'APR-303', leadId: 'SIG-103', customerName: 'Lê Hoàng Nam', channel: 'Zalo',
          assetSummary: 'Mitsubishi Xpander 2020 (Định giá ~410tr)', proposedAmount: 220000000, termMonths: 12, estimatedMonthly: 21600000,
          draftMessage: 'Chào anh Nam, bên em đã lên bảng tính gói 220tr cho Xpander 2020 biển 61 (giữ cavet + cấp giấy lưu hành đầy đủ). Trưa nay anh ghé PGD Thủ Dầu Một kiểm tra xe 20 phút nhận tiền luôn nhé!',
          advisorName: 'Trần Minh Khoa', approvedAt: '08:15', status: 'Đã duyệt & Đã gửi',
        },
      ],
      dossiers: [
        {
          id: 'HS-2026-001', createdAt: '15/12 16:40', zaloGroup: 'Zalo Tiếp Nhận - KV Miền Nam', advisorName: 'Trần Minh Khoa',
          customerName: 'Lê Văn Cường', phone: '0903771829', province: 'TP.HCM', assetType: 'Ô tô',
          vehicleModel: 'Kia Seltos 1.4 Luxury 2022', licensePlate: '51K-482.19', chassisNumber: 'RL4BT9F39N4011209', engineNumber: 'G4LDM88120',
          cavetStatus: 'Chính chủ, gốc đủ', loanAmount: 250000000, status: 'Đã giải ngân', aiNotes: 'Bóc tách tự động từ nhóm Zalo, đủ ảnh cavet + CCCD',
        },
        {
          id: 'HS-2026-002', createdAt: '15/12 18:10', zaloGroup: 'Zalo Tiếp Nhận - KV Miền Bắc', advisorName: 'Nguyễn Thị Hạnh',
          customerName: 'Đỗ Hoàng Long', phone: '0982615043', province: 'Hà Nội', assetType: 'Xe máy',
          vehicleModel: 'Honda SH Mode 2023', licensePlate: '29E2-914.55', chassisNumber: 'RLHJK0145PY002311', engineNumber: 'JK01E224019',
          cavetStatus: 'Chính chủ, gốc đủ', loanAmount: 28000000, status: 'Đã giải ngân', aiNotes: 'Nhận chuyển khoản ngay, xe giữ lại đi làm',
        },
        {
          id: 'HS-2026-003', createdAt: '16/12 09:05', zaloGroup: 'Zalo Tiếp Nhận - KV Miền Nam', advisorName: 'Trần Minh Khoa',
          customerName: 'Đặng Minh Quân', phone: '0908451279', province: 'TP.HCM', assetType: 'Xe máy',
          vehicleModel: 'Honda Air Blade 160 2023', licensePlate: '59P3-228.74', chassisNumber: '', engineNumber: '',
          cavetStatus: 'Chính chủ, gốc đủ', loanAmount: 22000000, status: 'Đang thẩm định', aiNotes: 'Từ lịch hẹn Giám đốc Chốt Đơn AI CHAT-201',
        },
        {
          id: 'HS-2026-004', createdAt: '16/12 09:30', zaloGroup: 'Zalo Tiếp Nhận - KV Miền Trung', advisorName: 'Phạm Gia Bảo',
          customerName: 'Huỳnh Tấn Tài', phone: '0905129844', province: 'Đà Nẵng', assetType: 'Ô tô',
          vehicleModel: 'Toyota Fortuner 2019', licensePlate: '43A-512.08', chassisNumber: '', engineNumber: '',
          cavetStatus: 'Chính chủ, gốc đủ', loanAmount: 320000000, status: 'Chờ ký hợp đồng', aiNotes: 'Cố vấn gửi ảnh chụp cavet + ghi chú Zalo',
        },
      ],
      zaloGroupFeed: [
        { sender: 'Phạm Gia Bảo (Cố vấn KV Miền Trung)', role: 'advisor', time: '09:30', text: 'Nhóm tạo giúp hồ sơ anh Huỳnh Tấn Tài 0905129844 Đà Nẵng, Fortuner 2019 biển 43A-512.08 cavet gốc chính chủ đề xuất 320 triệu, chờ ký HĐ.' },
        { sender: 'Agent Tiếp Nhận AI', role: 'agent', time: '09:30', text: '✅ Đã tự động nhập hồ sơ HS-2026-004 vào CRM (không ghi sổ gõ lại)!\n• Khách: Huỳnh Tấn Tài — 0905129844 (Đà Nẵng)\n• Tài sản: Toyota Fortuner 2019 | Biển: 43A-512.08\n• Đề xuất: 320.000.000đ | Trạng thái: Chờ ký hợp đồng.' },
      ],
      careTasks: [
        {
          id: 'CS-501', dossierId: 'HS-2026-001', customerName: 'Lê Văn Cường', phone: '0903771829', vehicleModel: 'Kia Seltos 2022',
          milestone: 'D+1 Hỏi thăm sau giải ngân', scheduledDate: 'Hôm nay',
          message: 'Chào anh Cường, em là Trợ lý CSKH CavetAI. Hôm qua anh nhận giải ngân 250tr gói cavet Seltos có thuận tiện không ạ? Giấy đi đường và lịch thanh toán đã gửi rõ trên Zalo, cần hỗ trợ cứ nhắn em nhé!',
          customerReply: 'Khách đánh giá 5 sao, hài lòng thủ tục nhanh', status: 'Đã gửi Zalo',
        },
        {
          id: 'CS-502', dossierId: 'HS-2026-002', customerName: 'Đỗ Hoàng Long', phone: '0982615043', vehicleModel: 'Honda SH Mode 2023',
          milestone: 'D+1 Hỏi thăm sau giải ngân', scheduledDate: 'Hôm nay',
          message: 'Chào anh Long ạ, bên em nhắn hỏi thăm sau khi giải ngân gói cavet SH Mode hôm qua. Anh kiểm tra lại lịch kỳ đầu trên hợp đồng, cần đổi ngày đóng lương cho tiện thì báo em hỗ trợ sớm nhé!',
          customerReply: '', status: 'Chờ gửi hôm nay',
        },
        {
          id: 'CS-503', dossierId: 'HS-2025-889', customerName: 'Nguyễn Thị Mai Phương', phone: '0912445098', vehicleModel: 'Honda Lead 2022',
          milestone: 'T-3 Nhắc kỳ thanh toán nhẹ nhàng', scheduledDate: 'Ngày mai',
          message: 'Chào chị Phương, em nhắc nhẹ kỳ thanh toán tháng 12 là ngày 20/12 (2.150.000đ) để chị chủ động tránh phí trễ hạn. Chị đóng đúng hạn 3 kỳ liên tiếp đang đủ điều kiện nâng hạn mức ưu đãi ạ!',
          customerReply: 'Chị hỏi thêm thủ tục giới thiệu em trai vay xe máy', status: 'Khách có nhu cầu mới',
        },
      ],
      communityPartners: [
        {
          id: 'COM-601', name: 'Anh Tuấn Gara 88', role: 'Chủ gara sửa ô tô', province: 'Bình Dương', phone: '0918224019',
          channel: 'Nhóm Zalo Vay Tiền & Chủ Xe Miền Nam', referralsCount: 4, status: 'Đang mang về KHM',
          inviteScript: 'Chào anh Tuấn Gara 88, em bên cộng đồng Hỗ trợ Vốn Chủ Xe Miền Nam. Nhiều chủ xe đại tu máy cần xoay vốn nhanh theo cavet không giữ xe — mời anh tham gia nhóm Zalo đối tác Gara để chia sẻ chính sách hoa hồng giới thiệu minh bạch nhé!',
        },
        {
          id: 'COM-602', name: 'Nguyễn Văn Sơn', role: 'Thợ độ xe & mua bán xe máy cũ', province: 'Hà Nội', phone: '0976105582',
          channel: 'Nhóm Cộng Đồng Xe & Vốn Miền Bắc', referralsCount: 2, status: 'Đã vào nhóm',
          inviteScript: 'Chào anh Sơn, thấy anh chuyên xe máy lướt khu vực Hà Nội. Mời anh tham gia nhóm Cộng Đồng Thợ Xe & Giải Pháp Vốn — duyệt cavet 20 phút, thưởng CTV thanh toán ngay trong ngày ạ!',
        },
        {
          id: 'COM-603', name: 'Lâm Minh Trí', role: 'Admin hội mê xe bán tải miền Tây', province: 'Cần Thơ', phone: '0939881724',
          channel: 'Zalo / Facebook', referralsCount: 0, status: 'Chờ duyệt kết bạn',
          inviteScript: 'Chào anh Trí, bên em có gói ưu đãi riêng dành cho anh em chủ bán tải miền Tây cần vốn lưu động bằng cavet không giữ xe. Em kết bạn mời anh giao lưu trong nhóm cộng đồng nhé!',
        },
      ],
      competitorIntel: [
        {
          id: 'INT-604', competitor: 'Chuỗi Cầm Đồ F-Fast', province: 'TP.HCM & Hà Nội', priority: 'Cao', status: 'Cần phản ứng ngay',
          detail: 'Đang chạy chiến dịch giảm 15% phí thẩm định ô tô cuối năm, nhưng khách phản ánh thời gian duyệt hồ sơ >300tr bị chậm (4–6 tiếng).',
          counterStrategy: 'Đẩy mạnh cam kết duyệt gói ô tô >300tr trong 90 phút + thẩm định tận nơi miễn phí để đánh thẳng vào điểm chậm của F-Fast.',
        },
        {
          id: 'INT-605', competitor: 'Tài Chính Xe Nhanh 24h', province: 'Đồng Nai & Bình Dương', priority: 'Cao', status: 'Đã báo Ban Giám đốc',
          detail: 'Tăng hoa hồng CTV lên 1,5% cho hồ sơ cavet ô tô; tuy nhiên yêu cầu lắp định vị GPS bắt buộc khiến nhiều chủ xe ngại.',
          counterStrategy: 'Nhấn mạnh thông điệp "Không gắn thiết bị xâm lấn xe / bảo mật riêng tư tuyệt đối" và thưởng nóng 1,5% cho đối tác Gara từ 3 hồ sơ/tháng.',
        },
      ],
    };
  }

  function nowTime() {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  let state = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const seed = createSeed();
        return {
          ...seed,
          ...parsed,
          autoPilot: { ...seed.autoPilot, ...(parsed.autoPilot || {}) },
          settings: { ...seed.settings, ...(parsed.settings || {}) },
          autoLogs: Array.isArray(parsed.autoLogs) ? parsed.autoLogs : seed.autoLogs,
        };
      }
    } catch {}
    return createSeed();
  })();

  let currentView = 'overview';
  let selectedChatId = state.chatSessions[0]?.id || null;
  let chatFilter = 'ALL';
  let settingsTab = 'automation';
  let widgetSessionId = null;
  let shouldScrollChatBottom = false;
  let countdown = state.autoPilot.intervalSec || 18;

  const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} };
  const esc = (s = '') => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const fmtVnd = (n) => new Intl.NumberFormat('vi-VN').format(Math.round(Number(n) || 0)) + 'đ';
  const fmtShort = (n) => {
    const v = Number(n) || 0;
    if (v >= 1e9) return (v / 1e9).toFixed(2).replace(/\.00$/, '') + ' tỷ';
    if (v >= 1e6) return (v / 1e6).toFixed(1).replace(/\.0$/, '') + ' tr';
    return fmtVnd(v);
  };
  const hasPerm = (p) => state.role === 'admin' || (ROLES[state.role]?.perms || []).includes(p);

  function pushLog(agent, status, text) {
    state.autoLogs.unshift({ time: nowTime(), agent, status, text });
    if (state.autoLogs.length > 40) state.autoLogs.length = 40;
  }

  function toast(msg, isErr = false) {
    const box = document.getElementById('toastStack');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast' + (isErr ? ' error' : '');
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  function tagCls(status = '') {
    const s = status.toLowerCase();
    if (s.includes('giải ngân') || s.includes('đã duyệt') || s.includes('chốt lịch') || s.includes('mang về') || s.includes('đã gửi') || s.includes('auto')) return 'tag-brand';
    if (s.includes('người thật') || s.includes('phản ứng') || s.includes('hủy') || s.includes('từ chối') || s.includes('khẩn')) return 'tag-rose';
    if (s.includes('chờ') || s.includes('thẩm định') || s.includes('nhu cầu mới')) return 'tag-warn';
    return 'tag-sky';
  }

  function isUserTyping() {
    const el = document.activeElement;
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
  }

  // ============================================================
  // DIRECT GEMINI 4 HYDROGEN LIVE API (Text + Multimodal Vision OCR!)
  // ============================================================
  async function callGeminiDirect({ systemInstruction, promptText, imageBase64 = '', mimeType = 'image/jpeg', jsonMode = false }) {
    const key = (state.settings.geminiApiKey || '').trim();
    if (!key) return null;
    const model = state.settings.geminiModel || 'gemini-4-hydrogen';

    const inputParts = [];
    if (imageBase64) {
      inputParts.push({
        type: 'image',
        mime_type: mimeType || 'image/jpeg',
        data: String(imageBase64).replace(/^data:[^;]+;base64,/, ''),
      });
    }
    inputParts.push({ type: 'text', text: promptText });

    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': key,
        },
        body: JSON.stringify({
          model,
          system_instruction: systemInstruction,
          input: inputParts,
          ...(jsonMode ? { response_format: { type: 'text', mime_type: 'application/json' } } : {}),
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const steps = data.steps || [];
      for (let i = steps.length - 1; i >= 0; i--) {
        if (steps[i].type === 'model_output') {
          const texts = (steps[i].content || []).filter((c) => c.type === 'text').map((c) => c.text);
          if (texts.length) return texts.join('\n').trim();
        }
      }
      const outputs = data.outputs || [];
      const outTexts = outputs.filter((o) => o.type === 'text').map((o) => o.text);
      if (outTexts.length) return outTexts.join('\n').trim();
      return data.output_text || null;
    } catch {
      return null;
    }
  }

  // ============================================================
  // DIRECT FREE GOOGLE SHEETS AUTO-SYNC VIA APPS SCRIPT BRIDGE
  // ============================================================
  async function syncToGoogleSheetsBridge(silent = false) {
    const url = (state.settings.sheetsScriptUrl || '').trim();
    if (!url) {
      if (!silent) toast('Chưa dán Google Apps Script URL — vào mục Kết nối AI, Sheets & n8n để gắn trong 60 giây!', true);
      return false;
    }
    const fmtN = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0);
    const tabs = {
      '1_Signal_KHM_Sang': [
        ['Mã Signal', 'Ngày quét', 'Hội nhóm nguồn', 'Tên nick / KHM', 'Tỉnh/TP', 'Loại tài sản', 'Dòng xe / Đời xe', 'Nhu cầu vay (VNĐ)', 'Điểm tín hiệu', 'Trích đoạn nhu cầu', 'Tin chào AI soạn sẵn', 'Trạng thái'],
        ...state.signalLeads.map((l) => [l.id, l.scannedAt, l.groupName, l.customerName, l.province, l.assetType, l.vehicleModel, fmtN(l.requestedAmount), String(l.signalScore), l.postExcerpt, l.draftGreeting, l.status]),
      ],
      '2_ChotDon_LichHen': [
        ['Mã phiên', 'Kênh', 'Tên khách', 'Số điện thoại', 'Loại xe / Đời xe', 'Số tiền cần vay (VNĐ)', 'Thời gian hẹn mang xe', 'Chi nhánh / Khu vực', 'Chuyển người thật?', 'Lý do chuyển / Ghi chú', 'Trạng thái'],
        ...state.chatSessions.map((s) => [s.id, s.channel, s.customerName, s.phone || '', s.vehicleModel || '', fmtN(s.requestedAmount), s.appointmentTime || '', s.branch || '', s.escalated ? 'CÓ' : 'Không', s.escalationReason || '', s.status]),
      ],
      '3_Duyet_TuVan': [
        ['Mã phiếu duyệt', 'Mã KHM', 'Tên khách', 'Kênh gửi', 'Tài sản & Định giá', 'Hạn mức đề xuất (VNĐ)', 'Kỳ hạn & Trả góp dự kiến', 'Nội dung tư vấn AI soạn', 'Cố vấn duyệt', 'Thời gian duyệt', 'Trạng thái'],
        ...state.approvals.map((a) => [a.id, a.leadId || '', a.customerName, a.channel, a.assetSummary, fmtN(a.proposedAmount), `${a.termMonths}T — ~${fmtN(a.estimatedMonthly)}đ`, a.draftMessage, a.advisorName || 'Chưa duyệt', a.approvedAt || '', a.status]),
      ],
      '4_HoSo_TiepNhan_CRM': [
        ['Mã hồ sơ', 'Ngày tiếp nhận', 'Nguồn nhóm Zalo', 'Cố vấn gửi', 'Họ tên KHM', 'Số điện thoại', 'Tỉnh/TP', 'Loại xe', 'Dòng xe / Năm SX', 'Biển số xe', 'Tình trạng cavet', 'Số tiền vay (VNĐ)', 'Trạng thái hồ sơ', 'Ghi chú bóc tách AI'],
        ...state.dossiers.map((d) => [d.id, d.createdAt, d.zaloGroup, d.advisorName, d.customerName, d.phone, d.province, d.assetType, d.vehicleModel, d.licensePlate, d.cavetStatus, fmtN(d.loanAmount), d.status, d.chassisNumber ? `${d.aiNotes} | SK: ${d.chassisNumber}` : d.aiNotes]),
      ],
      '5_ChamSoc_Zalo': [
        ['Mã chăm sóc', 'Mã hồ sơ', 'Họ tên khách', 'SĐT / Zalo', 'Dòng xe', 'Mốc chăm sóc', 'Ngày dự kiến gửi', 'Nội dung tin nhắn Zalo', 'Phản hồi / Nhu cầu mới', 'Trạng thái'],
        ...state.careTasks.map((c) => [c.id, c.dossierId || '', c.customerName, c.phone, c.vehicleModel, c.milestone, c.scheduledDate, c.message, c.customerReply || '', c.status]),
      ],
      '6_CongDong_DoiThu': [
        ['Mã mục', 'Phân loại', 'Họ tên / Đối thủ', 'Vai trò / Thương hiệu', 'Tỉnh/TP', 'Kênh / Nhóm', 'Nội dung chi tiết / Chính sách đối thủ', 'Số khách giới thiệu', 'Mức ưu tiên', 'Trạng thái'],
        ...state.communityPartners.map((p) => [p.id, 'Đối tác Cộng đồng', p.name, p.role, p.province, p.channel, p.inviteScript, String(p.referralsCount || 0), 'Cao', p.status]),
        ...state.competitorIntel.map((i) => [i.id, 'Tin tình báo Đối thủ', i.competitor, 'Đối thủ', i.province, 'Cộng đồng', `${i.detail} | Phản ứng: ${i.counterStrategy}`, '0', i.priority, i.status]),
      ],
    };

    try {
      await fetch(url, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ tabs }),
      });
      state.settings.lastSheetsSyncAt = nowTime();
      pushLog('Google Sheets Sync', 'AUTO-SYNC', 'Đã tự động đẩy toàn bộ 6 tab CRM lên Google Sheets của bạn.');
      save();
      if (!silent) toast('Đã đồng bộ tự động toàn bộ 6 tab lên Google Sheets!');
      return true;
    } catch (err) {
      if (!silent) toast('Lỗi gọi Apps Script URL: ' + err.message, true);
      return false;
    }
  }

  // ============================================================
  // VIETNAMESE AUTO-FINANCE DOMAIN ENGINE
  // ============================================================
  function extractEntities(text = '') {
    const clean = text.replace(/\s+/g, ' ').trim();
    const lower = clean.toLowerCase();
    const phoneM = clean.match(/(?:\+?84|0)[\s.-]?(?:3|5|7|8|9)(?:[\s.-]?\d){8}/);
    const phone = phoneM ? phoneM[0].replace(/[^\d]/g, '').replace(/^84/, '0') : '';
    const plateM = clean.match(/\b\d{2}[A-ZĐ]{1,2}\d?[\s-]?\d{3,5}(?:\.\d{2})?\b/i);
    const licensePlate = plateM ? plateM[0].toUpperCase().replace(/\s+/g, '-') : '';
    let amount = 0;
    const ty = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:tỷ|ty|tỉ)/);
    const tr = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:triệu|trieu|tr|củ)\b/);
    if (ty) amount = Math.round(parseFloat(ty[1].replace(',', '.')) * 1e9);
    else if (tr) amount = Math.round(parseFloat(tr[1].replace(',', '.')) * 1e6);
    const yearM = clean.match(/\b(201[5-9]|202[0-6])\b/);
    const year = yearM ? Number(yearM[1]) : 2022;
    const veh = state.vehicleCatalog.find((v) => (v.keywords || []).some((k) => lower.includes(k)));
    const provs = [
      ['TP.HCM', ['hcm', 'sài gòn', 'thủ đức', 'bình thạnh', 'tân bình', 'gò vấp', 'q7', 'quận 7']],
      ['Hà Nội', ['hà nội', 'hn', 'cầu giấy', 'hà đông', 'long biên']],
      ['Bình Dương', ['bình dương', 'thủ dầu một', 'dĩ an', 'thuận an']],
      ['Đồng Nai', ['đồng nai', 'biên hòa']],
      ['Đà Nẵng', ['đà nẵng', 'hải châu']],
      ['Cần Thơ', ['cần thơ', 'ninh kiều', 'miền tây']],
      ['Hải Phòng', ['hải phòng']],
      ['Bắc Ninh', ['bắc ninh']],
    ];
    let province = '';
    for (const [p, ks] of provs) if (ks.some((k) => lower.includes(k))) { province = p; break; }
    const timeM = clean.match(/(\d{1,2}\s*(?:h|giờ|:)\s*\d{0,2}|sáng nay|chiều nay|sáng mai|chiều mai|hôm nay|ngày mai)/i);
    const nameM = clean.match(/(?:[Kk]hách|[Aa]nh|[Cc]hị|[Tt]ên)\s+([A-ZÀ-Ỹ][a-zà-ỹ]+(?:\s+[A-ZÀ-Ỹ][a-zà-ỹ]+){1,3})/);
    const assetType = veh?.type || (amount > 55000000 || lower.includes('ô tô') ? 'Ô tô' : 'Xe máy');
    const vehicleModel = veh ? `${veh.label} ${year}` : (assetType === 'Ô tô' ? `Ô tô cá nhân ${year}` : `Xe máy ${year}`);
    let cavetStatus = 'Chính chủ, gốc đủ';
    if (lower.includes('ngân hàng') || lower.includes('bank') || lower.includes('trả góp')) cavetStatus = 'Đang thế chấp bank / cavet photo';
    else if (lower.includes('không chính chủ') || lower.includes('viết tay') || lower.includes('chưa sang tên')) cavetStatus = 'Chưa sang tên / không chính chủ';
    return {
      customerName: nameM ? nameM[1].trim() : '',
      phone, licensePlate, requestedAmount: amount, year, assetType, vehicleModel, province, cavetStatus,
      appointmentHint: timeM ? timeM[0] : '',
    };
  }

  function estimateOffer(vehicleName, requestedAmount = 0, termMonths = 12) {
    const lower = (vehicleName || '').toLowerCase();
    const matched = state.vehicleCatalog.find((v) => (v.keywords || []).some((k) => lower.includes(k)));
    const isCar = matched ? matched.type === 'Ô tô' : Number(requestedAmount) > 55000000;
    const base = matched ? matched.basePrice : (isCar ? 450000000 : 34000000);
    const valuation = Math.round((base * 0.85) / 1e6) * 1e6;
    const cap = Math.min(Math.round((valuation * (state.settings.maxLtvPercent || 75)) / 100 / 1e6) * 1e6, isCar ? state.settings.carMax : state.settings.motoMax);
    const amount = requestedAmount ? Math.min(Number(requestedAmount), cap) : Math.round((cap * 0.8) / 1e6) * 1e6;
    const rate = ((state.settings.monthlyRatePercent || 1.6) + (state.settings.monthlyFeePercent || 1.2)) / 100;
    const monthly = Math.round(((amount / termMonths) + amount * rate * 0.65) / 10000) * 10000;
    return {
      assetType: isCar ? 'Ô tô' : 'Xe máy',
      vehicleLabel: vehicleName || matched?.label || (isCar ? 'Ô tô cá nhân' : 'Xe máy chính chủ'),
      valuation, maxApproved: cap, recommendedAmount: amount, termMonths, estimatedMonthly: monthly,
      disbursementTime: isCar ? '1–2 giờ' : '15–30 phút',
    };
  }

  function detectToughQuestion(text = '') {
    const l = text.toLowerCase();
    if (['trả góp', 'ngân hàng', 'thế chấp', 'cavet photo', 'đáo hạn', 'bank'].some((k) => l.includes(k))) return 'Xe đang thế chấp ngân hàng / cavet photo có biên nhận — cần chuyên viên thẩm định đáo hạn gọi lại';
    if (['không chính chủ', 'ko chính chủ', 'giấy viết tay', 'chưa sang tên', 'mất cavet'].some((k) => l.includes(k))) return 'Xe không chính chủ / giấy viết tay / mất cavet — cần chuyên viên xác minh hồ sơ trực tiếp';
    if (['nợ xấu', 'cic', 'nhóm 3', 'nhóm 4', 'nhóm 5', 'khiếu nại'].some((k) => l.includes(k))) return 'Khách hỏi nợ xấu CIC / điều kiện đặc biệt — cần cố vấn gọi điện tư vấn riêng';
    if (['600 triệu', '700 triệu', '800 triệu', '1 tỷ', '2 tỷ', 'gặp giám đốc'].some((k) => l.includes(k))) return 'Hạn mức đặc biệt >500 triệu hoặc thương lượng lãi riêng — chuyển quản lý chi nhánh gọi lại';
    return '';
  }

  async function closerReplyAsync(session, userText) {
    const ent = extractEntities(userText);
    const escReason = detectToughQuestion(userText);
    const phone = ent.phone || session.phone || '';
    const vehicle = ent.vehicleModel || session.vehicleModel || '';
    const amount = ent.requestedAmount || session.requestedAmount || 0;
    const branch = ent.province || session.branch || '';
    const appt = ent.appointmentHint || session.appointmentTime || '';
    const offer = estimateOffer(vehicle, amount, 12);

    // Thử gọi Gemini 4 Hydrogen thật nếu người dùng đã nhập GEMINI_API_KEY
    if (state.settings.geminiApiKey) {
      const liveText = await callGeminiDirect({
        systemInstruction: `Bạn là Giám đốc Chốt Đơn AI 24/7 của ${state.settings.brandName}, tư vấn vay bằng cavet xe máy (3-50tr) & ô tô (50tr-2 tỷ), CHỈ GIỮ CAVET KHÔNG GIỮ XE. Trả lời ngắn gọn 2-3 câu, thân thiện như cố vấn dịch vụ. ${escReason ? 'Đây là CÂU KHÓ (' + escReason + '), hãy trấn an khách và báo đã chuyển chuyên viên thật gọi lại ngay.' : 'Báo định giá sơ bộ (~' + fmtShort(offer.valuation) + ', tối đa ' + fmtShort(offer.maxApproved) + ', góp 12T ~' + fmtVnd(offer.estimatedMonthly) + '/tháng), xin SĐT và chốt lịch hẹn mang xe.'}`,
        promptText: `Khách nhắn: "${userText}". Đã biết: SĐT=${phone || 'chưa'}, Xe=${vehicle || 'chưa'}, Lịch hẹn=${appt || 'chưa'}.`,
      });
      if (liveText) {
        return {
          escalated: Boolean(escReason), reason: escReason, phone,
          vehicle: offer.vehicleLabel, amount: amount || offer.recommendedAmount,
          branch: branch || 'PGD gần nhất', appt: escReason ? 'Chờ cố vấn gọi lại' : appt,
          booked: Boolean(!escReason && phone && appt), reply: liveText, isLiveGemini: true,
        };
      }
    }

    if (escReason) {
      return {
        escalated: true, reason: escReason, phone, vehicle, amount, branch, appt: 'Chờ cố vấn gọi lại', booked: false,
        reply: `Dạ cảm ơn anh/chị đã chia sẻ rõ tình trạng xe! Trường hợp này (${escReason.split('—')[0].trim()}) cần chuyên viên thẩm định kiểm tra trực tiếp để đưa phương án lợi nhất cho mình. Em đã chuyển KHẨN cho Cố vấn thật gọi lại ${phone ? 'số ' + phone + ' trong 5 phút tới' : '— anh/chị nhắn em SĐT ngay tại đây nhé'}!`,
      };
    }
    if (phone && appt) {
      return {
        escalated: false, reason: '', phone, vehicle: offer.vehicleLabel, amount: amount || offer.recommendedAmount, branch: branch || 'PGD gần nhất', appt, booked: true,
        reply: `Dạ tuyệt vời anh/chị! Em đã chốt lịch hẹn mang xe lúc ${appt} tại khu vực ${branch || 'PGD gần nhất'} cho SĐT ${phone} (gói dự kiến ${fmtShort(amount || offer.recommendedAmount)} theo cavet ${offer.vehicleLabel}). Anh/chị mang CCCD + Cavet gốc để nhận giải ngân trong ${offer.disbursementTime} và vẫn chạy xe về bình thường ạ!`,
      };
    }
    if (phone) {
      return {
        escalated: false, reason: '', phone, vehicle: offer.vehicleLabel, amount: amount || offer.recommendedAmount, branch, appt, booked: false,
        reply: `Dạ em đã ghi nhận SĐT ${phone}! Với ${offer.vehicleLabel}, bên em hỗ trợ tới ${fmtShort(offer.maxApproved)} (chỉ giữ cavet không giữ xe, góp 12T khoảng ${fmtVnd(offer.estimatedMonthly)}/tháng). Anh/chị tiện khung giờ nào hôm nay hoặc ngày mai chạy xe qua PGD để em đặt lịch ưu tiên nhé?`,
      };
    }
    return {
      escalated: false, reason: '', phone, vehicle: offer.vehicleLabel, amount: amount || offer.recommendedAmount, branch, appt, booked: false,
      reply: `Chào anh/chị! Với dòng ${offer.vehicleLabel}, bên em định giá khoảng ${fmtShort(offer.valuation)}, hỗ trợ hạn mức tới ${fmtShort(offer.maxApproved)} (CHỈ GIỮ CAVET GỐC, không giữ xe, giải ngân ${offer.disbursementTime}). Với gói ${fmtShort(amount || offer.recommendedAmount)}/12 tháng, góp tham khảo ~${fmtVnd(offer.estimatedMonthly)}/tháng. Anh/chị cho em xin SỐ ĐIỆN THOẠI và khung giờ tiện chạy xe qua điểm nhé!`,
    };
  }

  // ============================================================
  // AUTONOMOUS 6-AGENT AUTO-PILOT ENGINE
  // ============================================================
  function runSingleAutoStep(stepIndex) {
    const step = stepIndex % 6;

    // 0: Agent 1 Signal quét mới & tự đẩy khách >= 88 điểm sang Agent 3!
    if (step === 0) {
      const candidate = AUTO_SCENARIOS.signals.find((p) => !state.signalLeads.some((l) => l.customerName === p.customerName));
      if (candidate) {
        const ent = extractEntities(candidate.postExcerpt);
        const off = estimateOffer(ent.vehicleModel, ent.requestedAmount, 12);
        const score = 88 + Math.floor(Math.random() * 8);
        const sigId = 'SIG-' + (101 + state.signalLeads.length);
        const draft = `Chào anh/chị ${candidate.customerName.split(' ').slice(-1)[0]}, với ${off.vehicleLabel} tại ${candidate.province}, bên em hỗ trợ vay cavet tới ${fmtShort(off.maxApproved)}, giải ngân ${off.disbursementTime}, chỉ giữ cavet không giữ xe. Anh/chị nhắn SĐT Zalo em gửi bảng góp gói ${fmtShort(ent.requestedAmount || off.recommendedAmount)} nhé!`;
        const lead = {
          id: sigId, scannedAt: nowTime(), groupName: candidate.groupName, customerName: candidate.customerName,
          province: candidate.province, assetType: off.assetType === 'Ô tô' ? 'Cavet Ô tô' : 'Cavet Xe máy',
          vehicleModel: off.vehicleLabel, requestedAmount: ent.requestedAmount || off.recommendedAmount,
          signalScore: score, postExcerpt: candidate.postExcerpt, draftGreeting: draft, status: 'Đã chuyển Tư vấn',
        };
        state.signalLeads.unshift(lead);

        // Tự động chuyển sang Agent 3 chờ Cố vấn duyệt (Auto-Cascade!)
        const aprId = 'APR-' + (301 + state.approvals.length);
        state.approvals.unshift({
          id: aprId, leadId: sigId, customerName: lead.customerName, channel: 'Zalo / Messenger',
          assetSummary: `${off.vehicleLabel} (Định giá ~${fmtShort(off.valuation)})`,
          proposedAmount: off.recommendedAmount, termMonths: 12, estimatedMonthly: off.estimatedMonthly,
          draftMessage: draft, advisorName: '', approvedAt: '', status: 'Chờ cố vấn duyệt',
        });
        pushLog('Agent 01 → 03', 'AUTO', `Quét 56 nhóm thấy ${lead.customerName} (${score} điểm · ${lead.vehicleModel}) → Tự đẩy sang ${aprId} chờ Cố vấn duyệt.`);
        return `Agent 01 tự phát hiện ${lead.customerName} → đẩy sang ${aprId}`;
      }
      // Nếu đã quét hết pool mẫu, tự đẩy khách tín hiệu cao còn chờ sang Agent 3
      const hotPending = state.signalLeads.find((l) => l.status === 'Chờ duyệt gửi' && l.signalScore >= (state.autoPilot.autoPromoteScore || 88));
      if (hotPending) {
        const off = estimateOffer(hotPending.vehicleModel, hotPending.requestedAmount, 12);
        const aprId = 'APR-' + (301 + state.approvals.length);
        state.approvals.unshift({
          id: aprId, leadId: hotPending.id, customerName: hotPending.customerName, channel: 'Zalo / Messenger',
          assetSummary: `${off.vehicleLabel} (~${fmtShort(off.valuation)})`, proposedAmount: off.recommendedAmount,
          termMonths: 12, estimatedMonthly: off.estimatedMonthly, draftMessage: hotPending.draftGreeting,
          advisorName: '', approvedAt: '', status: 'Chờ cố vấn duyệt',
        });
        hotPending.status = 'Đã chuyển Tư vấn';
        pushLog('Agent 01 → 03', 'AUTO', `Tự đẩy KHM điểm cao ${hotPending.customerName} (${hotPending.signalScore}/100) sang hàng duyệt ${aprId}.`);
        return `Tự đẩy ${hotPending.customerName} sang ${aprId}`;
      }
      pushLog('Agent 01 Signal', 'SCAN OK', `Đang giám sát ${state.groups.filter((g) => g.active).length} hội nhóm — chưa có bài trùng mới.`);
      return 'Agent 01 đang giám sát 56 hội nhóm';
    }

    // 1: Agent 2 Giám đốc Chốt Đơn 24/7 tự tiếp nhận khách & tự chuyển CRM nếu đã chốt lịch
    if (step === 1) {
      const nextChat = AUTO_SCENARIOS.incomingChats.find((c) => !state.chatSessions.some((s) => s.customerName === c.customerName));
      if (nextChat) {
        const ent = extractEntities(nextChat.text);
        const escReason = detectToughQuestion(nextChat.text);
        const off = estimateOffer(ent.vehicleModel, ent.requestedAmount, 12);
        const id = 'CHAT-' + (201 + state.chatSessions.length);
        const booked = Boolean(!escReason && ent.phone && ent.appointmentHint);
        const aiText = escReason
          ? `Chào anh/chị ${nextChat.customerName}! Trường hợp này (${escReason.split('—')[0].trim()}) cần chuyên viên thẩm định kiểm tra trực tiếp. Em đã chuyển KHẨN cho Cố vấn gọi số ${ent.phone} trong 5 phút tới ạ!`
          : `Dạ tuyệt vời anh/chị ${nextChat.customerName}! Em đã chốt lịch mang xe ${off.vehicleLabel} lúc ${ent.appointmentHint} tại ${ent.province || 'PGD gần nhất'} cho SĐT ${ent.phone} (gói ${fmtShort(ent.requestedAmount || off.recommendedAmount)}, không giữ xe).`;

        const sess = {
          id, channel: nextChat.channel, customerName: nextChat.customerName, phone: ent.phone,
          vehicleModel: off.vehicleLabel, requestedAmount: ent.requestedAmount || off.recommendedAmount,
          appointmentTime: escReason ? 'Chờ cố vấn gọi lại' : ent.appointmentHint, branch: ent.province || 'TP.HCM',
          escalated: Boolean(escReason), escalationReason: escReason,
          status: escReason ? 'Chờ người thật gọi' : booked ? 'Đã chốt lịch hẹn' : 'Đang tư vấn AI',
          messages: [
            { role: 'customer', text: nextChat.text, time: nowTime() },
            { role: 'ai', text: aiText, time: nowTime(), handoff: Boolean(escReason) },
          ],
        };
        state.chatSessions.unshift(sess);

        if (booked) {
          const hsId = 'HS-2026-' + String(state.dossiers.length + 1).padStart(3, '0');
          state.dossiers.unshift({
            id: hsId, createdAt: 'Hôm nay ' + nowTime(), zaloGroup: `Tự động từ ${sess.channel}`, advisorName: 'Giám đốc Chốt Đơn AI',
            customerName: sess.customerName, phone: sess.phone, province: sess.branch,
            assetType: off.assetType, vehicleModel: sess.vehicleModel, licensePlate: 'Chờ chụp tại PGD',
            chassisNumber: '', engineNumber: '', cavetStatus: 'Chính chủ, gốc đủ',
            loanAmount: sess.requestedAmount, status: 'Đang thẩm định',
            aiNotes: `Auto-Pilot chốt lịch ${sess.appointmentTime} và tự lập hồ sơ CRM.`,
          });
          sess.status = 'Đã chuyển Hồ sơ';
          pushLog('Agent 02 → CRM', 'AUTO-BOOKED', `${sess.customerName} (${sess.phone}) hẹn ${sess.appointmentTime} → AI tự chốt & lập hồ sơ ${hsId}.`);
          return `Agent 02 chốt lịch ${sess.customerName} → tự lập ${hsId}`;
        }
        pushLog('Agent 02 Chốt Đơn', 'KHẨN', `Phát hiện câu khó từ ${sess.customerName} (${sess.phone}) → Tự bật chuyển người thật gọi lại.`);
        return `Agent 02 chuyển câu khó ${sess.customerName} cho người thật`;
      }
      pushLog('Agent 02 Chốt Đơn', '24/7 ONLINE', 'Đang trực Fanpage & Website Widget 24/7.');
      return 'Agent 02 đang trực 24/7';
    }

    // 2: Agent 3 Tự duyệt gói chuẩn nhỏ (nếu bật) hoặc nhắc cố vấn duyệt
    if (step === 2) {
      if (state.autoPilot.autoApproveSmallMoto) {
        const small = state.approvals.find((a) => a.status === 'Chờ cố vấn duyệt' && Number(a.proposedAmount) <= 30000000);
        if (small) {
          small.advisorName = 'Auto-Rule (<30tr)';
          small.approvedAt = nowTime();
          small.status = 'Đã duyệt & Đã gửi';
          pushLog('Agent 03 Tư Vấn', 'AUTO-RULE', `Tự duyệt & gửi gói chuẩn ${small.id} (${small.customerName} · ${fmtShort(small.proposedAmount)}).`);
          return `Agent 03 tự duyệt gói chuẩn ${small.id}`;
        }
      }
      const waitCnt = state.approvals.filter((a) => a.status === 'Chờ cố vấn duyệt').length;
      pushLog('Agent 03 Tư Vấn', 'HITL READY', `Giữ an toàn ${waitCnt} phiếu chờ Cố vấn con người bấm DUYỆT.`);
      return `Agent 03 giữ ${waitCnt} phiếu chờ Cố vấn duyệt`;
    }

    // 3: Agent 4 Tự đọc tin nhắn nhóm Zalo cố vấn → nhập CRM (và nếu giải ngân tự kích hoạt Agent 5!)
    if (step === 3) {
      const zMsg = AUTO_SCENARIOS.zaloIntakes.find((z) => !state.zaloGroupFeed.some((f) => f.text === z.text));
      if (zMsg) {
        const ent = extractEntities(zMsg.text);
        const off = estimateOffer(ent.vehicleModel, ent.requestedAmount, 12);
        const status = zMsg.text.toLowerCase().includes('đã giải ngân') ? 'Đã giải ngân' : zMsg.text.toLowerCase().includes('chờ ký') ? 'Chờ ký hợp đồng' : 'Đang thẩm định';
        const hsId = 'HS-2026-' + String(state.dossiers.length + 1).padStart(3, '0');
        const d = {
          id: hsId, createdAt: 'Hôm nay ' + nowTime(), zaloGroup: 'Nhóm Zalo Tiếp Nhận (Auto)', advisorName: zMsg.advisor,
          customerName: ent.customerName || 'Khách Zalo mới', phone: ent.phone || 'Chờ bổ sung',
          province: ent.province || 'TP.HCM', assetType: off.assetType, vehicleModel: ent.vehicleModel,
          licensePlate: ent.licensePlate || 'Chờ chụp', chassisNumber: '', engineNumber: '',
          cavetStatus: ent.cavetStatus, loanAmount: ent.requestedAmount || off.recommendedAmount, status,
          aiNotes: 'Auto-Pilot bóc tách tự động từ nhóm Zalo cố vấn.',
        };
        state.dossiers.unshift(d);
        state.zaloGroupFeed.push({ sender: `${zMsg.advisor} (Zalo)`, role: 'advisor', time: nowTime(), text: zMsg.text });
        state.zaloGroupFeed.push({
          sender: 'Agent Tiếp Nhận AI', role: 'agent', time: nowTime(),
          text: `✅ Auto-Pilot tự nhập ${hsId} vào CRM!\n• Khách: ${d.customerName} — ${d.phone} (${d.province})\n• Xe: ${d.vehicleModel} | Biển: ${d.licensePlate}\n• Số tiền: ${fmtVnd(d.loanAmount)} | Trạng thái: ${d.status}`,
        });
        if (d.status === 'Đã giải ngân') {
          state.careTasks.unshift({
            id: 'CS-' + (501 + state.careTasks.length), dossierId: hsId, customerName: d.customerName,
            phone: d.phone, vehicleModel: d.vehicleModel, milestone: 'D+1 Hỏi thăm sau giải ngân', scheduledDate: 'Hôm nay',
            message: `Chào anh/chị ${d.customerName.split(' ').slice(-1)[0]}, em bên CSKH ${state.settings.brandName}. Hỏi thăm sau khi anh/chị giải ngân ${fmtShort(d.loanAmount)} gói cavet ${d.vehicleModel} — cần hỗ trợ thêm cứ nhắn Zalo em nhé!`,
            customerReply: '', status: 'Chờ gửi hôm nay',
          });
        }
        pushLog('Agent 04 Zalo', 'AUTO-PARSED', `Tự đọc nhóm Zalo (${zMsg.advisor}) → Lập hồ sơ ${hsId} (${d.customerName} · ${d.licensePlate}).`);
        return `Agent 04 tự nhập hồ sơ Zalo ${hsId}`;
      }
      pushLog('Agent 04 Zalo', 'LISTENING', 'Đang trực nhóm Zalo / Telegram nhận hồ sơ & ảnh Cavet OCR.');
      return 'Agent 04 đang trực nhóm Zalo';
    }

    // 4: Agent 5 Tự động gửi tin chăm sóc Zalo đến hạn
    if (step === 4) {
      if (state.autoPilot.autoSendDueCare) {
        const due = state.careTasks.find((c) => c.status === 'Chờ gửi hôm nay');
        if (due) {
          due.status = 'Đã gửi Zalo';
          pushLog('Agent 05 Zalo Care', 'AUTO-SENT', `Tự gửi tin Zalo (${due.milestone}) tới ${due.customerName} (${due.phone}).`);
          return `Agent 05 tự gửi Zalo chăm sóc ${due.customerName}`;
        }
      }
      pushLog('Agent 05 Zalo Care', 'SCHEDULED', 'Toàn bộ lịch nhắn Zalo hôm nay đã xử lý xong.');
      return 'Agent 05 hoàn tất lịch Zalo hôm nay';
    }

    // 5: Agent 6 Cộng đồng & Đồng bộ Google Sheets tự động
    const p = state.communityPartners.find((x) => x.status === 'Chờ duyệt kết bạn');
    if (p) {
      p.status = 'Đã vào nhóm';
      pushLog('Agent 06 Cộng Đồng', 'AUTO-INVITE', `${p.name} (${p.province}) đã vào ${p.channel}.`);
      return `Agent 06 kết nối thành công ${p.name}`;
    }
    if (state.settings.sheetsScriptUrl) {
      syncToGoogleSheetsBridge(true);
    }
    pushLog('Agent 06 Cộng Đồng', 'MONITORING', `Đang theo dõi ${state.communityPartners.length} đối tác thợ/gara đa tỉnh & ${state.competitorIntel.length} tin đối thủ.`);
    return 'Agent 06 đang giám sát cộng đồng & đối thủ';
  }

  function runFull6AgentCycle() {
    const notes = [];
    for (let i = 0; i < 6; i++) {
      notes.push(runSingleAutoStep(i));
    }
    state.autoPilot.cyclesRun = (state.autoPilot.cyclesRun || 0) + 1;
    if (state.settings.sheetsScriptUrl) syncToGoogleSheetsBridge(true);
    save();
    toast(`Hoàn tất 1 chu kỳ tự động cả 6 Agent! (${notes[0]})`);
    renderAll();
  }

  // Nạp dữ liệu quét đêm tự động từ GitHub Actions (./live-signals.json)
  async function loadNightlyCronFeed() {
    try {
      const res = await fetch('./live-signals.json?t=' + Date.now());
      if (!res.ok) return;
      const feed = await res.json();
      if (!feed || !feed.generatedAt || feed.generatedAt === state.autoPilot.lastNightlyCronAt) return;
      let added = 0;
      (feed.leads || []).forEach((l) => {
        if (!state.signalLeads.some((x) => x.id === l.id || x.customerName === l.customerName)) {
          state.signalLeads.unshift(l);
          added++;
        }
      });
      state.autoPilot.lastNightlyCronAt = feed.generatedAt;
      if (added > 0) {
        pushLog('GitHub Actions 01:00', 'NIGHTLY CRON', `Tự động nạp ${added} KHM mới từ lịch quét đêm ${feed.generatedAt}.`);
        save();
        updateShell();
        if (currentView === 'overview' || currentView === 'signal') renderAll();
      }
    } catch {}
  }

  // ============================================================
  // KPIs & SHELL
  // ============================================================
  function computeKpis() {
    return {
      activeGroups: state.groups.filter((g) => g.active).length,
      signalCount: state.signalLeads.length,
      hotSignals: state.signalLeads.filter((l) => l.signalScore >= 85).length,
      booked: state.chatSessions.filter((s) => s.status === 'Đã chốt lịch hẹn' || s.status === 'Đã chuyển Hồ sơ').length,
      escalations: state.chatSessions.filter((s) => s.escalated && s.status === 'Chờ người thật gọi').length,
      pendingApprovals: state.approvals.filter((a) => a.status === 'Chờ cố vấn duyệt').length,
      approvedSent: state.approvals.filter((a) => a.status === 'Đã duyệt & Đã gửi').length,
      disbursedCount: state.dossiers.filter((d) => d.status === 'Đã giải ngân').length,
      disbursedVal: state.dossiers.filter((d) => d.status === 'Đã giải ngân').reduce((s, d) => s + Number(d.loanAmount || 0), 0),
      pipelineVal: state.dossiers.filter((d) => d.status !== 'Từ chối').reduce((s, d) => s + Number(d.loanAmount || 0), 0),
      pendingCare: state.careTasks.filter((c) => c.status !== 'Đã gửi Zalo').length,
      referrals: state.communityPartners.reduce((s, p) => s + Number(p.referralsCount || 0), 0),
      urgentIntel: state.competitorIntel.filter((i) => i.status === 'Cần phản ứng ngay').length,
    };
  }

  const VIEW_META = {
    overview: { title: 'Tổng quan & Auto-Pilot 6 AI Agent', sub: 'Tự động quét 56 hội nhóm, trực chốt đơn 24/7, duyệt tư vấn, OCR cavet và chăm sóc Zalo' },
    signal: { title: 'Agent 01 · Signal (Quét Đêm 56 Hội Nhóm)', sub: 'Đọc hội nhóm ô tô & vay tiêu dùng mỗi đêm — sáng ra sẵn KHM & tin chào tự đẩy sang duyệt' },
    closer: { title: 'Agent 02 · Giám Đốc Chốt Đơn AI (24/7)', sub: 'Trực Fanpage & Website 24/7 — xin SĐT, hẹn mang xe, câu khó tự chuyển người thật gọi lại' },
    advisor: { title: 'Agent 03 · Agent Tư Vấn (Cố Vấn Duyệt HITL)', sub: 'Cố vấn xem định giá, chỉnh sửa và bấm DUYỆT mới gửi khách (an toàn tuyệt đối)' },
    intake: { title: 'Agent 04 · Tiếp Nhận Nhóm Zalo & Vision OCR Ảnh Cavet', sub: 'Gửi ghi chú Zalo hoặc tải ảnh Cavet — AI đọc biển số, số khung, số máy nhập CRM tự động' },
    care: { title: 'Agent 05 · Agent Chăm Sóc Khách Hàng Qua Zalo', sub: 'Tự hỏi thăm D+1 sau giải ngân, nhắc kỳ nhẹ nhàng T-3 & xin giới thiệu D+30' },
    community: { title: 'Agent 06 · Agent Cộng Đồng & Tình Báo Đối Thủ', sub: 'Kết nối thợ xe & người mê xe nhiều tỉnh, mời nhóm Vay tiền thu KHM giới thiệu & tin đối thủ' },
    crm: { title: 'CRM Hồ Sơ Cavet Xe Máy & Ô Tô', sub: 'Đổi trạng thái Đã giải ngân tự kích hoạt lịch Zalo D+1, xuất CSV & đồng bộ Google Sheets' },
    settings: { title: 'Kết Nối Tự Động 24/7, Định Giá Xe, Chi Nhánh & n8n', sub: 'Gắn Gemini API Key thật, Google Apps Script tự đồng bộ Sheets 24/7, bảng giá xe & 3 file n8n' },
  };

  function updateAutoPilotUI() {
    const pill = document.getElementById('btnToggleAutoPilot');
    const dot = document.getElementById('autoPilotDot');
    const lbl = document.getElementById('autoPilotLabel');
    if (!pill || !dot || !lbl) return;
    if (state.autoPilot.enabled) {
      pill.classList.remove('paused');
      dot.classList.remove('off');
      lbl.textContent = `Tự động: BẬT (${countdown}s)`;
    } else {
      pill.classList.add('paused');
      dot.classList.add('off');
      lbl.textContent = 'Tự động: TẠM DỪNG';
    }
  }

  function updateShell() {
    const k = computeKpis();
    document.getElementById('sidebarBrandName').textContent = state.settings.brandName;
    document.getElementById('badge-signal').textContent = k.signalCount;
    document.getElementById('badge-closer').textContent = k.escalations || k.booked;
    document.getElementById('badge-closer').classList.toggle('urgent', k.escalations > 0);
    document.getElementById('badge-advisor').textContent = k.pendingApprovals;
    document.getElementById('badge-intake').textContent = state.dossiers.length;
    document.getElementById('badge-care').textContent = k.pendingCare;
    document.getElementById('badge-community').textContent = k.referrals + k.urgentIntel;

    const r = ROLES[state.role];
    document.getElementById('roleSelect').value = state.role;
    document.getElementById('roleMeta').textContent = `${r.name} · ${r.label}`;
    document.getElementById('aiEngineMeta').textContent = state.settings.geminiApiKey
      ? `Gemini Live (${state.settings.geminiModel})`
      : `Smart Engine · ${state.settings.sheetsScriptUrl ? 'Sheets Auto-Sync ✓' : 'Lưu cục bộ + CSV'}`;
    document.getElementById('nav-settings').style.display = hasPerm('settings') ? '' : 'none';
    document.querySelectorAll('.nav-item').forEach((b) => b.classList.toggle('active', b.dataset.view === currentView));
    updateAutoPilotUI();
  }

  // ============================================================
  // VIEW RENDERERS
  // ============================================================
  function renderOverview(root) {
    const k = computeKpis();
    const escList = state.chatSessions.filter((c) => c.escalated && c.status === 'Chờ người thật gọi');
    root.innerHTML = `
      <section class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">KHM Sáng Từ Agent Signal</div>
          <div class="kpi-value">${k.signalCount} <span style="font-size:12.5px;font-weight:500;color:var(--ink-muted)">(${k.hotSignals} nóng)</span></div>
          <div class="kpi-meta">Đang bật ${k.activeGroups}/${state.groups.length} hội nhóm quét đêm</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Giám đốc Chốt Đơn 24/7</div>
          <div class="kpi-value">${k.booked} lịch hẹn</div>
          <div class="kpi-meta">${k.escalations ? `<strong style="color:var(--rose)">${k.escalations} ca câu khó chờ người thật</strong>` : 'Không có ca tồn đọng'}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Hàng Đợi Cố Vấn Duyệt</div>
          <div class="kpi-value">${k.pendingApprovals} chờ duyệt</div>
          <div class="kpi-meta">Đã duyệt &amp; gửi: ${k.approvedSent} phương án</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng Giá Trị Hồ Sơ Cavet</div>
          <div class="kpi-value money">${fmtShort(k.pipelineVal)}</div>
          <div class="kpi-meta">Đã giải ngân: ${fmtShort(k.disbursedVal)} (${k.disbursedCount} hồ sơ)</div>
        </div>
      </section>

      ${escList.length ? `
        <div class="alert-banner alert-rose">
          <div><strong>Cảnh báo Chuyển Người Thật (${escList.length} ca câu khó):</strong> ${escList.map((c) => `${esc(c.customerName)} (${esc(c.phone)} — ${esc(c.vehicleModel)})`).join(' · ')}</div>
          <button class="btn btn-danger btn-sm" data-jump="closer">Xử lý ngay →</button>
        </div>
      ` : ''}

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2 class="panel-title">Bản đồ vận hành tự động 6 AI Agent</h2>
            <p class="panel-desc">Auto-Pilot đang ${state.autoPilot.enabled ? `chạy liên hoàn mỗi ${state.autoPilot.intervalSec}s` : 'tạm dừng'} · Nguồn quét đêm 01:00 VN: <code>live-signals.json</code></p>
          </div>
          <span class="tag tag-brand">Xe máy 3–50tr · Ô tô 50tr–2 tỷ · Chỉ giữ cavet</span>
        </div>
        <div class="panel-body">
          <div class="agent-flow-grid">
            ${[
              ['signal', 'AGENT 01 · SIGNAL', `${k.activeGroups} hội nhóm`, 'Agent Tìm Khách (Quét Đêm)', 'Mỗi đêm đọc 50–60 hội nhóm ô tô, vay tiêu dùng. Khách ≥88 điểm tự đẩy sang Agent 3 duyệt.', `${k.signalCount} KHM sáng nay`],
              ['closer', 'AGENT 02 · CLOSER 24/7', `${k.escalations} câu khó`, 'Giám đốc Chốt Đơn AI', 'Trực Fanpage & Website 24/7: tư vấn, xin SĐT, hẹn đưa xe. Đã chốt lịch tự lập hồ sơ CRM; câu khó chuyển người thật.', `${k.booked} lịch hẹn mang xe`],
              ['advisor', 'AGENT 03 · HITL DUYỆT', `${k.pendingApprovals} chờ duyệt`, 'Agent Tư Vấn (Cố vấn duyệt)', 'Lập bảng định giá & trả góp dự kiến. Cố vấn xem, chỉnh sửa & bấm DUYỆT mới gửi khách.', `${k.approvedSent} đã gửi`],
              ['intake', 'AGENT 04 · ZALO + OCR', `${state.dossiers.length} hồ sơ CRM`, 'Agent Tiếp Nhận & Vision OCR', 'Cố vấn nhắn nhóm Zalo hoặc tải ảnh Cavet → AI tự bóc tách nhập CRM, không ghi sổ gõ lại.', 'Đọc biển số, số khung, số máy'],
              ['care', 'AGENT 05 · ZALO CARE', `${k.pendingCare} lịch Zalo`, 'Agent Chăm Sóc Khách Zalo', 'Tự tạo lịch D+1 khi hồ sơ giải ngân và tự động gửi Zalo hỏi thăm, nhắc kỳ T-3 & xin giới thiệu D+30.', 'Tự động gửi theo lịch'],
              ['community', 'AGENT 06 · CỘNG ĐỒNG', `${k.referrals} KHM GT`, 'Agent Cộng Đồng & Đối Thủ', 'Kết nối thợ sửa xe, chủ gara, người mê xe đa tỉnh, mời nhóm Vay tiền thu khách & tin đối thủ.', `${k.urgentIntel} tin đối thủ khẩn`],
            ].map(([id, step, pill, title, desc, foot]) => `
              <article class="agent-card" data-jump="${id}">
                <div class="agent-card-top">
                  <span class="agent-step">${step}</span>
                  <span class="tag ${id === 'closer' && k.escalations ? 'tag-rose' : 'tag-brand'}">${pill}</span>
                </div>
                <h3>${title}</h3>
                <p>${desc}</p>
                <div class="agent-metric-row"><span>${foot}</span><span>Mở →</span></div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>

      <div class="split-2">
        <section class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">Hồ sơ cavet tiếp nhận mới nhất</h2></div>
            <button class="btn btn-ghost btn-sm" data-jump="crm">Xem toàn bộ CRM →</button>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mã HS</th><th>Khách hàng</th><th>Xe &amp; Biển số</th><th>Số tiền</th><th>Trạng thái</th></tr></thead>
              <tbody>
                ${state.dossiers.slice(0, 5).map((d) => `
                  <tr>
                    <td class="mono nowrap"><strong>${esc(d.id)}</strong></td>
                    <td><strong>${esc(d.customerName)}</strong><div class="mono" style="font-size:12px;color:var(--ink-muted)">${esc(d.phone)} · ${esc(d.province)}</div></td>
                    <td><div>${esc(d.vehicleModel)}</div><div class="mono" style="font-size:12px;color:var(--ink-muted)">${esc(d.licensePlate)}</div></td>
                    <td class="mono nowrap" style="font-weight:700;color:var(--brand)">${fmtVnd(d.loanAmount)}</td>
                    <td class="nowrap"><span class="tag ${tagCls(d.status)}">${esc(d.status)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head">
            <div>
              <h2 class="panel-title">Nhật ký Tự động hóa (Auto-Pilot Live)</h2>
              <p class="panel-desc">Hiển thị từng thao tác 6 Agent tự thực hiện theo thời gian thực</p>
            </div>
            <button class="btn btn-ghost btn-sm" data-jump="settings">Cài đặt AI / Sheets →</button>
          </div>
          <div class="panel-body" style="padding:10px 16px;max-height:330px;overflow-y:auto;display:flex;flex-direction:column;gap:9px">
            ${state.autoLogs.slice(0, 10).map((lg) => `
              <div style="padding-bottom:9px;border-bottom:1px solid var(--border-hairline);display:flex;flex-direction:column;gap:3px">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
                  <strong style="font-size:12.5px">${esc(lg.agent)}</strong>
                  <span class="tag ${tagCls(lg.status)} mono">${esc(lg.status)} · ${esc(lg.time)}</span>
                </div>
                <div style="font-size:12px;color:var(--ink-secondary)">${esc(lg.text)}</div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>
    `;
    root.querySelectorAll('[data-jump]').forEach((el) => el.addEventListener('click', () => { currentView = el.dataset.jump; renderAll(); }));
  }

  function renderSignal(root) {
    const activeG = state.groups.filter((g) => g.active).length;
    root.innerHTML = `
      <div class="alert-banner alert-brand">
        <div>
          <strong>Agent Signal · Quét đêm ${esc(state.settings.nightlyScanWindow)}</strong>
          <div style="font-size:12.5px;margin-top:2px">Đang theo dõi <strong>${activeG}/${state.groups.length} hội nhóm</strong>. KHM đạt ≥${state.autoPilot.autoPromoteScore} điểm sẽ tự động đẩy sang Agent 3 duyệt.</div>
        </div>
        <button class="btn btn-primary" id="btnRunNightScan">Chạy Quét Đêm ${activeG} Nhóm Ngay</button>
      </div>

      <div class="split-2">
        <section class="panel">
          <div class="panel-head">
            <div><h2 class="panel-title">Danh sách KHM Sáng Nay (${state.signalLeads.length})</h2><p class="panel-desc">Đã lọc nhiễu, chấm điểm tín hiệu và soạn sẵn tin chào theo đúng dòng xe</p></div>
          </div>
          <div class="panel-body">
            <div class="lead-list">
              ${state.signalLeads.map((l) => `
                <article class="lead-card">
                  <div class="lead-card-header">
                    <div>
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <strong style="font-size:15px">${esc(l.customerName)}</strong>
                        <span class="tag tag-sky">${esc(l.assetType)}</span>
                        <span class="tag">${esc(l.province)}</span>
                        <span class="tag ${tagCls(l.status)}">${esc(l.status)}</span>
                      </div>
                      <div style="font-size:12px;color:var(--ink-muted);margin-top:3px">Nguồn: <strong>${esc(l.groupName)}</strong> · ${esc(l.vehicleModel)}</div>
                    </div>
                    <div class="lead-card-right">
                      <span class="score-pill ${l.signalScore >= 88 ? 'hot' : ''}">Tín hiệu ${l.signalScore}/100</span>
                      <div class="mono" style="font-weight:700;color:var(--brand);margin-top:4px">${fmtVnd(l.requestedAmount)}</div>
                    </div>
                  </div>
                  <div class="excerpt-box"><strong>Bài đăng hội nhóm:</strong> “${esc(l.postExcerpt)}”</div>
                  <div class="field">
                    <label>Tin chào AI soạn sẵn:</label>
                    <textarea class="textarea" id="sig-g-${esc(l.id)}" rows="4">${esc(l.draftGreeting)}</textarea>
                  </div>
                  <div class="toolbar" style="justify-content:space-between">
                    <div class="toolbar">
                      <button class="btn btn-primary btn-sm" data-promote="${esc(l.id)}" ${l.status === 'Đã chuyển Tư vấn' ? 'disabled' : ''}>${l.status === 'Đã chuyển Tư vấn' ? 'Đã đẩy sang Agent 3' : 'Đẩy sang Agent 3 Duyệt →'}</button>
                      <button class="btn btn-secondary btn-sm" data-copy-sig="${esc(l.id)}">Copy tin chào</button>
                    </div>
                    <button class="btn btn-ghost btn-sm" data-dismiss="${esc(l.id)}">Loại nhiễu</button>
                  </div>
                </article>
              `).join('')}
            </div>
          </div>
        </section>

        <div style="display:flex;flex-direction:column;gap:18px">
          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Phân tích bài đăng hội nhóm tức thời</h2></div>
            <div class="panel-body">
              <form id="formSigPost" class="form-grid">
                <div class="field"><label>Tên khách / nick</label><input class="input" id="sigAuthor" placeholder="VD: Nguyễn Minh Đức" /></div>
                <div class="field"><label>Tỉnh / TP</label><input class="input" id="sigProv" placeholder="VD: Bình Dương" /></div>
                <div class="field full"><label>Nội dung bài đăng cần phân tích</label><textarea class="textarea" id="sigBody" placeholder="Dán bài khách hỏi vay cavet trong hội nhóm..."></textarea></div>
                <div class="field full"><button type="submit" class="btn btn-primary">Chấm điểm &amp; Soạn tin chào ngay</button></div>
              </form>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head">
              <h2 class="panel-title">Danh mục ${state.groups.length} Hội Nhóm Quét Đêm</h2>
              <input class="input" id="grpSearch" placeholder="Tìm nhóm / tỉnh..." style="width:170px;padding:6px 10px" />
            </div>
            <div class="groups-scroll">
              ${state.groups.map((g) => `
                <div class="group-row" data-gs="${esc((g.name + ' ' + g.province + ' ' + g.category).toLowerCase())}">
                  <div style="min-width:0">
                    <div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:270px">${esc(g.name)}</div>
                    <div style="font-size:11.5px;color:var(--ink-muted)">${esc(g.category)} · ${esc(g.province)} · ${(g.members / 1000).toFixed(0)}k TV</div>
                  </div>
                  <input type="checkbox" data-gtoggle="${esc(g.id)}" ${g.active ? 'checked' : ''} />
                </div>
              `).join('')}
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('#btnRunNightScan').addEventListener('click', () => {
      const msg = runSingleAutoStep(0);
      save(); toast(msg); renderAll();
    });
    root.querySelector('#formSigPost').addEventListener('submit', (e) => {
      e.preventDefault();
      const body = root.querySelector('#sigBody').value.trim();
      if (!body) return toast('Vui lòng dán nội dung bài đăng.', true);
      const ent = extractEntities(body);
      const name = root.querySelector('#sigAuthor').value.trim() || ent.customerName || 'Khách hội nhóm mới';
      const prov = root.querySelector('#sigProv').value.trim() || ent.province || 'TP.HCM';
      const off = estimateOffer(ent.vehicleModel, ent.requestedAmount, 12);
      state.signalLeads.unshift({
        id: 'SIG-' + (101 + state.signalLeads.length), scannedAt: nowTime(),
        groupName: 'Bài đăng phân tích tức thời', customerName: name, province: prov,
        assetType: off.assetType === 'Ô tô' ? 'Cavet Ô tô' : 'Cavet Xe máy',
        vehicleModel: off.vehicleLabel, requestedAmount: ent.requestedAmount || off.recommendedAmount,
        signalScore: 91, postExcerpt: body,
        draftGreeting: `Chào anh/chị ${name.split(' ').slice(-1)[0]}, với cavet ${off.vehicleLabel} tại ${prov}, bên em hỗ trợ tới ${fmtShort(off.maxApproved)}, giải ngân ${off.disbursementTime}, chỉ giữ cavet không giữ xe. Anh/chị nhắn SĐT Zalo em gửi bảng góp chi tiết nhé!`,
        status: 'Chờ duyệt gửi',
      });
      save(); toast(`Đã chấm điểm 91/100 và soạn tin chào cho ${name}!`); renderAll();
    });
    root.querySelector('#grpSearch').addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase();
      root.querySelectorAll('[data-gs]').forEach((el) => { el.style.display = !q || el.dataset.gs.includes(q) ? '' : 'none'; });
    });
    root.querySelectorAll('[data-gtoggle]').forEach((chk) => chk.addEventListener('change', () => {
      const g = state.groups.find((x) => x.id === chk.dataset.gtoggle);
      if (g) { g.active = chk.checked; save(); updateShell(); }
    }));
    root.querySelectorAll('[data-promote]').forEach((b) => b.addEventListener('click', () => {
      const l = state.signalLeads.find((x) => x.id === b.dataset.promote);
      if (!l) return;
      const draft = root.querySelector('#sig-g-' + l.id)?.value || l.draftGreeting;
      const off = estimateOffer(l.vehicleModel, l.requestedAmount, 12);
      state.approvals.unshift({
        id: 'APR-' + (301 + state.approvals.length), leadId: l.id, customerName: l.customerName,
        channel: 'Zalo / Messenger', assetSummary: `${off.vehicleLabel} (Định giá ~${fmtShort(off.valuation)})`,
        proposedAmount: off.recommendedAmount, termMonths: 12, estimatedMonthly: off.estimatedMonthly,
        draftMessage: draft, advisorName: '', approvedAt: '', status: 'Chờ cố vấn duyệt',
      });
      l.status = 'Đã chuyển Tư vấn'; save(); toast(`Đã chuyển ${l.customerName} sang Agent 3 duyệt!`); renderAll();
    }));
    root.querySelectorAll('[data-copy-sig]').forEach((b) => b.addEventListener('click', () => {
      navigator.clipboard?.writeText(root.querySelector('#sig-g-' + b.dataset.copySig)?.value || '').catch(() => {});
      toast('Đã copy tin chào!');
    }));
    root.querySelectorAll('[data-dismiss]').forEach((b) => b.addEventListener('click', () => {
      const l = state.signalLeads.find((x) => x.id === b.dataset.dismiss);
      if (l) { l.status = 'Không phù hợp'; save(); renderAll(); }
    }));
  }

  function renderCloser(root) {
    const sessions = state.chatSessions;
    const filtered = sessions.filter((s) => chatFilter === 'ESC' ? (s.escalated && s.status === 'Chờ người thật gọi') : chatFilter === 'BOOKED' ? (s.status === 'Đã chốt lịch hẹn' || s.status === 'Đã chuyển Hồ sơ') : true);
    if (!selectedChatId || !sessions.some((s) => s.id === selectedChatId)) selectedChatId = filtered[0]?.id || sessions[0]?.id;
    const active = sessions.find((s) => s.id === selectedChatId) || filtered[0];

    root.innerHTML = `
      <div class="toolbar" style="justify-content:space-between">
        <div class="tabs-inline">
          <button class="tab-btn ${chatFilter === 'ALL' ? 'active' : ''}" data-cf="ALL">Tất cả (${sessions.length})</button>
          <button class="tab-btn ${chatFilter === 'ESC' ? 'active' : ''}" data-cf="ESC">Ca khó (${sessions.filter((s) => s.escalated && s.status === 'Chờ người thật gọi').length})</button>
          <button class="tab-btn ${chatFilter === 'BOOKED' ? 'active' : ''}" data-cf="BOOKED">Đã chốt lịch (${sessions.filter((s) => s.status === 'Đã chốt lịch hẹn' || s.status === 'Đã chuyển Hồ sơ').length})</button>
        </div>
        <button class="btn btn-primary btn-sm" id="btnNewChat">+ Tạo phiên chat thử mới</button>
      </div>

      <div class="split-chat">
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Hộp thư 24/7 Fanpage &amp; Website</h2></div>
          <div class="session-list">
            ${filtered.map((s) => `
              <div class="session-item ${active?.id === s.id ? 'active' : ''} ${s.escalated && s.status === 'Chờ người thật gọi' ? 'escalated' : ''}" data-pick-chat="${esc(s.id)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
                  <strong>${esc(s.customerName)}</strong>
                  <span class="tag ${tagCls(s.status)}">${esc(s.status)}</span>
                </div>
                <div style="font-size:12px;color:var(--ink-secondary)">${esc(s.channel)} · ${esc(s.vehicleModel || 'Đang hỏi xe')}</div>
                <div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--ink-muted)">
                  <span class="mono">${esc(s.phone || 'Đang xin SĐT...')}</span>
                  <span>${esc(s.appointmentTime || '')}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <section class="panel">
          ${active ? `
            <div class="panel-head">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <h2 class="panel-title">${esc(active.customerName)} (${esc(active.id)})</h2>
                  <span class="tag ${tagCls(active.status)}">${esc(active.status)}</span>
                </div>
                <p class="panel-desc">SĐT: <strong class="mono">${esc(active.phone || 'Chưa có')}</strong> · Xe: <strong>${esc(active.vehicleModel || '—')}</strong> · Hẹn: <strong>${esc(active.appointmentTime || 'Chưa chốt')}</strong></p>
              </div>
              <button class="btn btn-secondary btn-sm" id="btnChatToCrm">Chuyển sang CRM →</button>
            </div>
            ${active.escalated ? `<div class="alert-banner alert-rose" style="border-radius:0;border-left:none;border-right:none;border-top:none"><div><strong>CA KHÓ — CHUYỂN NGƯỜI THẬT GỌI LẠI:</strong> ${esc(active.escalationReason)}</div></div>` : ''}
            <div class="chat-box">
              <div class="chat-messages" id="closerFeed">
                ${active.messages.map((m) => `
                  <div class="msg ${esc(m.role)} ${m.handoff ? 'handoff' : ''}">
                    <div class="msg-meta">
                      <span>${m.role === 'customer' ? esc(active.customerName) : m.role === 'human' ? esc(m.sender || 'Cố vấn thật') : 'Giám đốc Chốt Đơn AI'}</span>
                      <span class="mono">${esc(m.time || '')}</span>
                    </div>
                    <div class="msg-body">${esc(m.text)}</div>
                  </div>
                `).join('')}
              </div>
              <div class="chat-composer">
                <div class="quick-prompts">
                  <button class="chip-btn" data-qsim="Mình có xe Honda Vision 2023 chính chủ vay 18tr bằng cavet có giữ xe không shop?">Hỏi vay Vision 2023</button>
                  <button class="chip-btn" data-qsim="Số mình 0918776543 ở Gò Vấp HCM, chiều nay 15h30 mình mang xe qua chi nhánh được không?">Gửi SĐT &amp; Chốt hẹn</button>
                  <button class="chip-btn" data-qsim="Xe Toyota Vios 2021 đang trả góp ngân hàng có cavet photo muốn vay thêm 150tr được không? SĐT 0988112233">Câu khó: Thế chấp bank</button>
                </div>
                <form id="formSimCust" class="composer-row">
                  <input class="input" id="inpSimCust" placeholder="Nhập tin nhắn đóng vai KHÁCH HÀNG..." />
                  <button type="submit" class="btn btn-primary" id="btnSimCustSend">Gửi vai Khách</button>
                </form>
                <form id="formSimHuman" class="composer-row" style="padding-top:6px;border-top:1px dashed var(--border-hairline)">
                  <input class="input" id="inpSimHuman" placeholder="Cố vấn NGƯỜI THẬT tiếp quản trả lời / xác nhận đã gọi..." />
                  <button type="submit" class="btn btn-warn" ${hasPerm('approve') ? '' : 'disabled'}>Người thật tiếp quản</button>
                </form>
              </div>
            </div>
          ` : '<div class="panel-body">Chưa có phiên hội thoại nào.</div>'}
        </section>
      </div>
    `;

    const feed = root.querySelector('#closerFeed');
    if (feed) {
      feed.scrollTop = shouldScrollChatBottom ? feed.scrollHeight : 0;
      shouldScrollChatBottom = false;
    }

    root.querySelectorAll('[data-cf]').forEach((b) => b.addEventListener('click', () => { chatFilter = b.dataset.cf; renderAll(); }));
    root.querySelectorAll('[data-pick-chat]').forEach((el) => el.addEventListener('click', () => { selectedChatId = el.dataset.pickChat; shouldScrollChatBottom = false; renderAll(); }));
    root.querySelector('#btnNewChat').addEventListener('click', () => {
      const s = {
        id: 'CHAT-' + (201 + state.chatSessions.length), channel: 'Fanpage Messenger',
        customerName: 'Khách Fanpage #' + Math.floor(100 + Math.random() * 899),
        phone: '', vehicleModel: '', requestedAmount: 0, appointmentTime: '', branch: '',
        escalated: false, escalationReason: '', status: 'Đang tư vấn AI',
        messages: [{ role: 'ai', time: nowTime(), text: `Xin chào anh/chị! Em là Giám đốc Chốt Đơn AI của ${state.settings.brandName}, trực 24/7 vay bằng cavet xe máy & ô tô (chỉ giữ cavet, không giữ xe). Anh/chị đang đi dòng xe gì và dự kiến vay khoảng bao nhiêu ạ?` }],
      };
      state.chatSessions.unshift(s); selectedChatId = s.id; chatFilter = 'ALL'; save(); renderAll();
    });
    root.querySelectorAll('[data-qsim]').forEach((b) => b.addEventListener('click', () => {
      const i = root.querySelector('#inpSimCust'); if (i) { i.value = b.dataset.qsim; i.focus(); }
    }));
    root.querySelector('#formSimCust')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const txt = root.querySelector('#inpSimCust').value.trim();
      if (!txt || !active) return;
      const btn = root.querySelector('#btnSimCustSend');
      btn.disabled = true; btn.textContent = 'AI đang trả lời...';
      active.messages.push({ role: 'customer', text: txt, time: nowTime() });
      const r = await closerReplyAsync(active, txt);
      active.messages.push({ role: 'ai', text: r.reply, time: nowTime(), handoff: r.escalated });
      active.phone = r.phone || active.phone; active.vehicleModel = r.vehicle || active.vehicleModel;
      active.requestedAmount = r.amount || active.requestedAmount; active.appointmentTime = r.appt || active.appointmentTime;
      active.branch = r.branch || active.branch;
      if (r.escalated) { active.escalated = true; active.escalationReason = r.reason; active.status = 'Chờ người thật gọi'; toast('Phát hiện CÂU KHÓ — AI đã chuyển người thật gọi lại!', true); }
      else if (r.booked) { active.status = 'Đã chốt lịch hẹn'; toast('AI đã chốt lịch hẹn mang xe!'); }
      shouldScrollChatBottom = true;
      save(); renderAll();
    });
    root.querySelector('#formSimHuman')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = root.querySelector('#inpSimHuman').value.trim();
      if (!txt || !active) return;
      active.messages.push({ role: 'human', sender: ROLES[state.role].name, text: txt, time: nowTime() });
      active.status = 'Đã chốt lịch hẹn'; shouldScrollChatBottom = true; save(); toast('Cố vấn người thật đã tiếp quản!'); renderAll();
    });
    root.querySelector('#btnChatToCrm')?.addEventListener('click', () => {
      if (!active) return;
      const id = 'HS-2026-' + String(state.dossiers.length + 1).padStart(3, '0');
      state.dossiers.unshift({
        id, createdAt: 'Hôm nay ' + nowTime(), zaloGroup: active.channel, advisorName: ROLES[state.role].name,
        customerName: active.customerName, phone: active.phone || 'Chưa có', province: active.branch || 'TP.HCM',
        assetType: (active.requestedAmount || 0) > 55000000 ? 'Ô tô' : 'Xe máy',
        vehicleModel: active.vehicleModel || 'Xe cá nhân', licensePlate: 'Chờ chụp tại PGD',
        chassisNumber: '', engineNumber: '', cavetStatus: active.escalated ? 'Thẩm định chuyên sâu' : 'Chính chủ, gốc đủ',
        loanAmount: active.requestedAmount || 25000000, status: 'Đang thẩm định', aiNotes: `Tạo từ phiên chốt đơn ${active.id}`,
      });
      active.status = 'Đã chuyển Hồ sơ'; save(); toast(`Đã tạo hồ sơ ${id} trong CRM!`); renderAll();
    });
  }

  function renderAdvisor(root) {
    const pending = state.approvals.filter((a) => a.status === 'Chờ cố vấn duyệt');
    const done = state.approvals.filter((a) => a.status !== 'Chờ cố vấn duyệt');
    const canApprove = hasPerm('approve');

    root.innerHTML = `
      <div class="alert-banner alert-brand">
        <div><strong>Agent Tư Vấn (HITL — Cố vấn xem &amp; bấm DUYỆT mới gửi khách)</strong><div style="font-size:12.5px;margin-top:2px">Không gửi sai lãi suất hay điều khoản — cố vấn kiểm soát 100% trước khi phát tin.</div></div>
        <span class="tag tag-warn mono">${pending.length} chờ duyệt</span>
      </div>
      <div class="split-2">
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Hàng đợi Chờ Cố Vấn Duyệt (${pending.length})</h2></div>
          <div class="panel-body">
            <div class="lead-list">
              ${pending.map((a) => `
                <article class="lead-card">
                  <div class="lead-card-header">
                    <div>
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="mono" style="font-weight:700;color:var(--brand)">${esc(a.id)}</span>
                        <strong style="font-size:15px">${esc(a.customerName)}</strong>
                        <span class="tag tag-sky">${esc(a.channel)}</span>
                      </div>
                      <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:3px">${esc(a.assetSummary)}</div>
                    </div>
                    <div class="lead-card-right">
                      <div class="mono" style="font-size:16px;font-weight:700;color:var(--brand)">${fmtVnd(a.proposedAmount)}</div>
                      <div style="font-size:12px;color:var(--ink-muted)">${a.termMonths}T · ~${fmtVnd(a.estimatedMonthly)}/tháng</div>
                    </div>
                  </div>
                  <div class="form-grid">
                    <div class="field"><label>Kỳ hạn</label><select class="select" id="ap-term-${esc(a.id)}">${[6, 12, 18, 24].map((m) => `<option value="${m}" ${a.termMonths === m ? 'selected' : ''}>${m} tháng</option>`).join('')}</select></div>
                    <div class="field"><label>Ghi chú AI viết lại</label><div class="composer-row"><input class="input" id="ap-note-${esc(a.id)}" placeholder="VD: Thẩm định tận nơi..." /><button type="button" class="btn btn-secondary btn-sm" data-revise="${esc(a.id)}" ${canApprove ? '' : 'disabled'}>AI sửa</button></div></div>
                    <div class="field full"><label>Nội dung tư vấn AI soạn:</label><textarea class="textarea" id="ap-msg-${esc(a.id)}" rows="5">${esc(a.draftMessage)}</textarea></div>
                  </div>
                  <div class="toolbar" style="justify-content:space-between;padding-top:6px;border-top:1px solid var(--border-hairline)">
                    ${canApprove
                      ? `<button class="btn btn-primary" data-approve="${esc(a.id)}">✓ Bấm DUYỆT &amp; Gửi Khách Ngay</button><button class="btn btn-danger btn-sm" data-reject="${esc(a.id)}">Hủy phiếu</button>`
                      : `<span class="tag tag-warn">Vai trò Sale không có quyền bấm duyệt — chuyển sang Cố vấn hoặc Giám đốc</span>`}
                  </div>
                </article>
              `).join('') || '<div style="padding:20px;text-align:center;color:var(--ink-muted)">Tất cả phiếu tư vấn đã được duyệt xong!</div>'}
            </div>
          </div>
        </section>

        <div style="display:flex;flex-direction:column;gap:18px">
          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Soạn nhanh đề xuất tư vấn mới</h2></div>
            <div class="panel-body">
              <form id="formNewAppr" class="form-grid">
                <div class="field full"><label>Tên khách hàng</label><input class="input" id="naName" required placeholder="VD: Phan Quốc Việt" /></div>
                <div class="field"><label>Dòng xe</label><input class="input" id="naVeh" required placeholder="VD: Toyota Vios 2022" /></div>
                <div class="field"><label>Số tiền (VNĐ)</label><input class="input mono" id="naAmt" type="number" step="1000000" value="180000000" /></div>
                <div class="field full"><button type="submit" class="btn btn-primary">AI Tính Gói Vay &amp; Đưa Vào Hàng Duyệt</button></div>
              </form>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Lịch sử đã duyệt (${done.length})</h2></div>
            <div class="panel-body" style="padding:10px 16px;display:flex;flex-direction:column;gap:10px">
              ${done.map((h) => `
                <div style="padding-bottom:10px;border-bottom:1px solid var(--border-hairline);display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
                  <div>
                    <div><span class="mono" style="color:var(--ink-muted);font-size:12px">${esc(h.id)}</span> · <strong>${esc(h.customerName)}</strong></div>
                    <div class="mono" style="font-size:12.5px;color:var(--brand);font-weight:700">${fmtVnd(h.proposedAmount)} <span style="font-family:var(--font-sans);font-weight:400;color:var(--ink-muted)">· CV: ${esc(h.advisorName || '—')}</span></div>
                  </div>
                  <span class="tag ${tagCls(h.status)}">${esc(h.status)}</span>
                </div>
              `).join('')}
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-approve]').forEach((b) => b.addEventListener('click', () => {
      const a = state.approvals.find((x) => x.id === b.dataset.approve);
      if (!a) return;
      a.termMonths = Number(root.querySelector('#ap-term-' + a.id)?.value || 12);
      a.draftMessage = root.querySelector('#ap-msg-' + a.id)?.value || a.draftMessage;
      a.advisorName = ROLES[state.role].name; a.approvedAt = nowTime(); a.status = 'Đã duyệt & Đã gửi';
      pushLog('Agent 03 Tư Vấn', 'ĐÃ DUYỆT', `${a.advisorName} duyệt & gửi ${a.id} (${a.customerName}).`);
      save(); toast(`Cố vấn ${a.advisorName} đã DUYỆT & GỬI ${a.id}!`); renderAll();
    }));
    root.querySelectorAll('[data-revise]').forEach((b) => b.addEventListener('click', () => {
      const a = state.approvals.find((x) => x.id === b.dataset.revise);
      if (!a) return;
      const term = Number(root.querySelector('#ap-term-' + a.id)?.value || 12);
      const note = root.querySelector('#ap-note-' + a.id)?.value.trim() || 'nhấn mạnh giải ngân nhanh';
      const off = estimateOffer(a.assetSummary, a.proposedAmount, term);
      a.termMonths = term; a.estimatedMonthly = off.estimatedMonthly;
      a.draftMessage = `Chào anh/chị ${a.customerName.split(' ').slice(-1)[0]}, em cập nhật lại gói vay ${fmtShort(a.proposedAmount)} theo cavet (${a.assetSummary}): kỳ hạn ${term} tháng, trả góp dự kiến ~${fmtVnd(off.estimatedMonthly)}/tháng, chỉ giữ cavet không giữ xe. Đặc biệt theo yêu cầu (${note}), bên em ưu tiên hỗ trợ ngay trong ngày ạ!`;
      save(); toast(`AI đã viết lại phiếu ${a.id}!`); renderAll();
    }));
    root.querySelectorAll('[data-reject]').forEach((b) => b.addEventListener('click', () => {
      const a = state.approvals.find((x) => x.id === b.dataset.reject);
      if (a) { a.status = 'Hủy'; save(); renderAll(); }
    }));
    root.querySelector('#formNewAppr').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = root.querySelector('#naName').value.trim();
      const veh = root.querySelector('#naVeh').value.trim();
      const amt = Number(root.querySelector('#naAmt').value) || 100000000;
      const off = estimateOffer(veh, amt, 12);
      state.approvals.unshift({
        id: 'APR-' + (301 + state.approvals.length), leadId: 'MANUAL', customerName: name, channel: 'Zalo',
        assetSummary: `${off.vehicleLabel} (Định giá ~${fmtShort(off.valuation)})`,
        proposedAmount: off.recommendedAmount, termMonths: 12, estimatedMonthly: off.estimatedMonthly,
        draftMessage: `Chào anh/chị ${name.split(' ').slice(-1)[0]}, gói vay ${fmtShort(off.recommendedAmount)} bằng cavet ${off.vehicleLabel} (không giữ xe): góp 12 tháng dự kiến ~${fmtVnd(off.estimatedMonthly)}/tháng, giải ngân trong ${off.disbursementTime}. Anh/chị tiện lúc nào ghé PGD gần nhất nhé!`,
        advisorName: '', approvedAt: '', status: 'Chờ cố vấn duyệt',
      });
      save(); toast(`Đã soạn xong bản nháp cho ${name}!`); renderAll();
    });
  }

  function renderIntake(root) {
    root.innerHTML = `
      <section class="panel">
        <div class="panel-head">
          <div><h2 class="panel-title">Đọc Ảnh Chụp Cavet Xe Máy / Ô Tô Tự Động (Gemini Vision OCR)</h2><p class="panel-desc">Tải ảnh đăng ký xe thật từ điện thoại — ${state.settings.geminiApiKey ? 'đang bật Gemini 4 Vision đọc ảnh thật 100%' : 'chạy Smart OCR (gắn GEMINI_API_KEY ở mục Kết nối để đọc ảnh thật)'}</p></div>
          <button class="btn btn-secondary btn-sm" id="btnSampleOcr">Thử OCR Ảnh Cavet Mẫu (Vios 2022)</button>
        </div>
        <div class="panel-body">
          <form id="formOcr" class="ocr-dropzone">
            <div class="form-grid">
              <div class="field"><label>Chọn ảnh chụp Cavet / CCCD</label><input class="input" id="ocrFile" type="file" accept="image/*" style="background:#fff" /></div>
              <div class="field"><label>Ghi chú kèm của cố vấn (SĐT, số tiền, tỉnh)</label><input class="input" id="ocrNote" placeholder="VD: Anh Bảo 0909556677 Tân Bình vay 195tr" /></div>
            </div>
            <div class="toolbar" style="justify-content:space-between">
              <span style="font-size:12px;color:#065f46">Tự đọc Chủ xe, Biển số, Số khung (SK), Số máy (SM) và lập hồ sơ CRM trong 2 giây.</span>
              <button type="submit" class="btn btn-primary" id="btnOcrSubmit">Quét OCR &amp; Tự Tạo Hồ Sơ CRM</button>
            </div>
          </form>
        </div>
      </section>

      <div class="split-equal">
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Nhóm Zalo Tiếp Nhận Hồ Sơ Nội Bộ (Bỏ ghi sổ gõ lại)</h2></div>
          <div class="chat-box" style="height:440px">
            <div class="chat-messages" id="zaloFeedBox">
              ${state.zaloGroupFeed.map((m) => `
                <div class="msg ${esc(m.role)}">
                  <div class="msg-meta"><span>${esc(m.sender)}</span><span class="mono">${esc(m.time)}</span></div>
                  <div class="msg-body">${esc(m.text)}</div>
                </div>
              `).join('')}
            </div>
            <div class="chat-composer">
              <div class="quick-prompts">
                <button class="chip-btn" data-zs="Khách anh Nguyễn Thành Đạt 0909.812.345 ở Thủ Đức HCM, xe Mazda CX-5 2022 biển 51K-771.28 cavet chính chủ đề xuất vay 420tr đang thẩm định.">Mẫu 1: CX-5 420tr</button>
                <button class="chip-btn" data-zs="Lên hồ sơ chị Phạm Thị Thu Thảo sđt 0975332198 Cầu Giấy Hà Nội. Xe Honda SH 160i 2024 biển 29B2-668.19 chính chủ, đã giải ngân 45 triệu CK xong!">Mẫu 2: SH 160i Đã giải ngân</button>
              </div>
              <form id="formZaloMsg" class="composer-row">
                <input class="input" id="inpZaloMsg" placeholder="Nhập ghi chú cố vấn gửi nhóm Zalo..." />
                <button type="submit" class="btn btn-primary">Gửi Zalo</button>
              </form>
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Hồ sơ vừa được Agent tự nhập (${state.dossiers.length})</h2></div>
          <div class="table-wrap" style="max-height:440px;overflow-y:auto">
            <table class="data-table">
              <thead><tr><th>Mã HS</th><th>Khách hàng</th><th>Xe / Biển / SK</th><th>Số tiền &amp; Trạng thái</th></tr></thead>
              <tbody>
                ${state.dossiers.map((d) => `
                  <tr>
                    <td class="mono nowrap"><strong>${esc(d.id)}</strong></td>
                    <td><strong>${esc(d.customerName)}</strong><div class="mono" style="font-size:12px;color:var(--ink-muted)">${esc(d.phone)} · ${esc(d.province)}</div></td>
                    <td>
                      <div>${esc(d.vehicleModel)}</div>
                      <div class="mono" style="font-size:12px">${esc(d.licensePlate)}</div>
                      ${d.chassisNumber ? `<div class="mono" style="font-size:11px;color:var(--brand)">SK: ${esc(d.chassisNumber)}</div>` : ''}
                    </td>
                    <td class="nowrap">
                      <div class="mono" style="font-weight:700;color:var(--brand)">${fmtVnd(d.loanAmount)}</div>
                      <div style="margin-top:4px"><span class="tag ${tagCls(d.status)}">${esc(d.status)}</span></div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    `;

    const fbox = root.querySelector('#zaloFeedBox');
    if (fbox) fbox.scrollTop = fbox.scrollHeight;

    async function pushIntake({ rawText, isOcr = false, fileName = '', imageBase64 = '', mimeType = 'image/jpeg' }) {
      let ocrJson = null;
      if (isOcr && imageBase64 && state.settings.geminiApiKey) {
        const resTxt = await callGeminiDirect({
          systemInstruction: 'Đọc ảnh giấy đăng ký xe (cavet) / CCCD Việt Nam và trả về JSON thuần gồm các trường: customerName, phone, province, assetType (Xe máy hoặc Ô tô), vehicleModel, licensePlate, chassisNumber, engineNumber, loanAmount (số VNĐ).',
          promptText: `Ghi chú cố vấn kèm ảnh: "${rawText || 'Không có'}". Chỉ trả về JSON hợp lệ.`,
          imageBase64, mimeType, jsonMode: true,
        });
        if (resTxt) {
          try { ocrJson = JSON.parse(resTxt.replace(/```json|```/g, '').trim()); } catch {}
        }
      }

      const ent = extractEntities(rawText + ' ' + fileName);
      const off = estimateOffer(ocrJson?.vehicleModel || ent.vehicleModel, ocrJson?.loanAmount || ent.requestedAmount, 12);
      const isCar = off.assetType === 'Ô tô';
      const lower = rawText.toLowerCase();
      const status = lower.includes('đã giải ngân') ? 'Đã giải ngân' : lower.includes('chờ ký') ? 'Chờ ký hợp đồng' : 'Đang thẩm định';
      const id = 'HS-2026-' + String(state.dossiers.length + 1).padStart(3, '0');
      const d = {
        id, createdAt: 'Hôm nay ' + nowTime(), zaloGroup: ocrJson ? 'Gemini 4 Vision OCR Live' : isOcr ? 'Vision OCR Ảnh Cavet' : 'Zalo Tiếp Nhận Hồ Sơ',
        advisorName: ROLES[state.role].name,
        customerName: ocrJson?.customerName || ent.customerName || (isOcr ? 'Trần Quốc Bảo (OCR)' : 'Khách Zalo mới'),
        phone: ocrJson?.phone || ent.phone || 'Chờ bổ sung SĐT',
        province: ocrJson?.province || ent.province || 'TP.HCM',
        assetType: ocrJson?.assetType || off.assetType,
        vehicleModel: ocrJson?.vehicleModel || ent.vehicleModel,
        licensePlate: ocrJson?.licensePlate || ent.licensePlate || (isCar ? '51K-618.42' : '59P2-745.18'),
        chassisNumber: ocrJson?.chassisNumber || (isOcr ? (isCar ? 'RL4BT9F39N4028814' : 'RLHKF4205NY109248') : ''),
        engineNumber: ocrJson?.engineNumber || (isOcr ? (isCar ? '2NRX884120' : 'KF42E0189421') : ''),
        cavetStatus: ent.cavetStatus,
        loanAmount: Number(ocrJson?.loanAmount) || ent.requestedAmount || off.recommendedAmount,
        status,
        aiNotes: ocrJson ? `Gemini 4 Vision đọc ảnh "${fileName}" chính xác` : isOcr ? `OCR Ảnh "${fileName}" tự động` : 'Bóc tách tự động từ nhóm Zalo',
      };
      state.dossiers.unshift(d);
      state.zaloGroupFeed.push({ sender: ROLES[state.role].name, role: 'advisor', time: nowTime(), text: isOcr ? `📷 Ảnh Cavet "${fileName}"\n${rawText}` : rawText });
      state.zaloGroupFeed.push({
        sender: ocrJson ? 'Gemini 4 Vision OCR' : isOcr ? 'Agent Tiếp Nhận OCR' : 'Agent Tiếp Nhận AI', role: 'agent', time: nowTime(),
        text: `✅ Tự động nhập ${id} vào CRM!\n• Chủ xe: ${d.customerName} — ${d.phone} (${d.province})\n• Xe: ${d.vehicleModel} | Biển: ${d.licensePlate}${d.chassisNumber ? '\n• SK: ' + d.chassisNumber + ' | SM: ' + d.engineNumber : ''}\n• Số tiền: ${fmtVnd(d.loanAmount)} | Trạng thái: ${d.status}`,
      });
      if (d.status === 'Đã giải ngân') {
        state.careTasks.unshift({
          id: 'CS-' + (501 + state.careTasks.length), dossierId: id, customerName: d.customerName,
          phone: d.phone, vehicleModel: d.vehicleModel, milestone: 'D+1 Hỏi thăm sau giải ngân', scheduledDate: 'Hôm nay',
          message: `Chào anh/chị ${d.customerName.split(' ').slice(-1)[0]}, em là CSKH ${state.settings.brandName}. Hỏi thăm sau khi anh/chị nhận giải ngân ${fmtShort(d.loanAmount)} gói cavet ${d.vehicleModel} — giấy lưu hành và thủ tục có thuận tiện không ạ?`,
          customerReply: '', status: 'Chờ gửi hôm nay',
        });
        toast(`Đã nhập ${id} (Đã giải ngân) → Agent 5 tự tạo lịch Zalo D+1!`);
      } else toast(`Agent 4 đã nhập hồ sơ ${id} (${d.licensePlate})${ocrJson ? ' bằng Gemini Vision thật!' : '!'}`);
      pushLog('Agent 04 OCR/Zalo', ocrJson ? 'GEMINI OCR' : 'AUTO-PARSED', `Nhập hồ sơ ${id} (${d.customerName} · ${d.licensePlate}).`);
      save();
      if (state.settings.sheetsScriptUrl) syncToGoogleSheetsBridge(true);
      renderAll();
    }

    root.querySelector('#btnSampleOcr').addEventListener('click', () => pushIntake({ rawText: 'Khách anh Trần Quốc Bảo 0909556677 Tân Bình HCM xe Toyota Vios 2022 chính chủ vay 195tr thẩm định nhanh', isOcr: true, fileName: 'cavet_vios_2022_51K61842.jpg' }));
    root.querySelector('#formOcr').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = root.querySelector('#ocrFile').files?.[0];
      const note = root.querySelector('#ocrNote').value.trim();
      if (!f && !note) return toast('Chọn ảnh Cavet hoặc bấm Thử OCR Ảnh Cavet Mẫu.', true);
      const btn = root.querySelector('#btnOcrSubmit');
      btn.disabled = true; btn.textContent = 'Đang quét OCR...';
      if (f) {
        const reader = new FileReader();
        reader.onload = () => pushIntake({ rawText: note || 'Cavet xe chính chủ cần thẩm định nhanh', isOcr: true, fileName: f.name, imageBase64: String(reader.result || ''), mimeType: f.type || 'image/jpeg' });
        reader.readAsDataURL(f);
      } else {
        pushIntake({ rawText: note, isOcr: true, fileName: 'cavet-note.jpg' });
      }
    });
    root.querySelectorAll('[data-zs]').forEach((b) => b.addEventListener('click', () => {
      const i = root.querySelector('#inpZaloMsg'); if (i) { i.value = b.dataset.zs; i.focus(); }
    }));
    root.querySelector('#formZaloMsg').addEventListener('submit', (e) => {
      e.preventDefault();
      const txt = root.querySelector('#inpZaloMsg').value.trim();
      if (txt) pushIntake({ rawText: txt, isOcr: false });
    });
  }

  function renderCare(root) {
    root.innerHTML = `
      <div class="split-2">
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Danh sách Nhắn Zalo Hỏi Thăm Khách (${state.careTasks.length})</h2></div>
          <div class="panel-body">
            <div class="lead-list">
              ${state.careTasks.map((t) => `
                <article class="lead-card">
                  <div class="lead-card-header">
                    <div>
                      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                        <span class="mono" style="font-weight:700;color:var(--brand)">${esc(t.id)}</span>
                        <strong>${esc(t.customerName)}</strong>
                        <span class="tag tag-sky">${esc(t.milestone)}</span>
                        <span class="tag ${tagCls(t.status)}">${esc(t.status)}</span>
                      </div>
                      <div style="font-size:12px;color:var(--ink-muted);margin-top:3px">SĐT Zalo: <strong class="mono">${esc(t.phone)}</strong> · ${esc(t.vehicleModel)}</div>
                    </div>
                  </div>
                  <textarea class="textarea" id="cm-${esc(t.id)}" rows="3">${esc(t.message)}</textarea>
                  ${t.customerReply ? `<div class="excerpt-box" style="border-left-color:var(--brand)"><strong>Phản hồi Zalo:</strong> ${esc(t.customerReply)}</div>` : ''}
                  <div class="toolbar" style="justify-content:space-between">
                    <button class="btn btn-primary btn-sm" data-send-c="${esc(t.id)}">${t.status === 'Đã gửi Zalo' ? 'Gửi lại Zalo' : 'Gửi tin Zalo ngay'}</button>
                    <div class="toolbar">
                      <input class="input" id="cr-${esc(t.id)}" placeholder="Ghi nhận phản hồi khách..." style="width:190px;padding:6px 10px" />
                      <button class="btn btn-secondary btn-sm" data-rep-c="${esc(t.id)}">Lưu</button>
                    </div>
                  </div>
                </article>
              `).join('')}
            </div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">AI Soạn Kịch Bản Chăm Sóc Zalo Mới</h2></div>
          <div class="panel-body">
            <form id="formCareNew" class="form-grid">
              <div class="field full"><label>Hồ sơ CRM</label><select class="select" id="cDos">${state.dossiers.map((d) => `<option value="${esc(d.id)}">${esc(d.id)} — ${esc(d.customerName)} (${esc(d.vehicleModel)})</option>`).join('')}</select></div>
              <div class="field full"><label>Mốc chăm sóc</label><select class="select" id="cMile"><option value="D+1 Hỏi thăm sau giải ngân">D+1 Hỏi thăm sau giải ngân</option><option value="T-3 Nhắc kỳ thanh toán nhẹ nhàng">T-3 Nhắc kỳ thanh toán nhẹ nhàng</option><option value="D+30 Xin giới thiệu & Tái vay">D+30 Xin giới thiệu bạn bè &amp; Tái vay</option></select></div>
              <div class="field full"><button type="submit" class="btn btn-primary">AI Soạn Tin Chăm Sóc Zalo</button></div>
            </form>
          </div>
        </section>
      </div>
    `;
    root.querySelectorAll('[data-send-c]').forEach((b) => b.addEventListener('click', () => {
      const t = state.careTasks.find((x) => x.id === b.dataset.sendC);
      if (t) { t.message = root.querySelector('#cm-' + t.id)?.value || t.message; t.status = 'Đã gửi Zalo'; save(); toast(`Đã gửi Zalo tới ${t.customerName}!`); renderAll(); }
    }));
    root.querySelectorAll('[data-rep-c]').forEach((b) => b.addEventListener('click', () => {
      const t = state.careTasks.find((x) => x.id === b.dataset.repC);
      const v = root.querySelector('#cr-' + b.dataset.repC)?.value.trim();
      if (t && v) { t.customerReply = v; t.status = 'Khách có nhu cầu mới'; save(); toast('Đã lưu phản hồi khách!'); renderAll(); }
    }));
    root.querySelector('#formCareNew').addEventListener('submit', (e) => {
      e.preventDefault();
      const d = state.dossiers.find((x) => x.id === root.querySelector('#cDos').value);
      const mile = root.querySelector('#cMile').value;
      if (!d) return;
      const fn = d.customerName.split(' ').slice(-1)[0];
      const msg = mile.includes('D+1')
        ? `Chào anh/chị ${fn}, em bên CSKH ${state.settings.brandName} hỏi thăm sau khi anh/chị giải ngân gói cavet ${d.vehicleModel} (${fmtShort(d.loanAmount)}). Thủ tục và giấy lưu hành có điểm nào cần hỗ trợ thêm không ạ?`
        : mile.includes('T-3')
        ? `Chào anh/chị ${fn}, em nhắc nhẹ lịch đóng kỳ tới cho hợp đồng cavet ${d.vehicleModel} sau 3 ngày nữa để mình chủ động tránh phí trễ hạn nhé!`
        : `Chào anh/chị ${fn}, cảm ơn đã đồng hành cùng ${state.settings.brandName}! Khi anh/chị giới thiệu bạn bè chủ xe cần xoay vốn cavet không giữ xe, bên em tặng ngay quà cảm ơn 500k–2 triệu tiền mặt nhé!`;
      state.careTasks.unshift({ id: 'CS-' + (501 + state.careTasks.length), dossierId: d.id, customerName: d.customerName, phone: d.phone, vehicleModel: d.vehicleModel, milestone: mile, scheduledDate: 'Hôm nay', message: msg, customerReply: '', status: 'Chờ gửi hôm nay' });
      save(); toast(`Đã tạo lịch Zalo cho ${d.customerName}!`); renderAll();
    });
  }

  function renderCommunity(root) {
    root.innerHTML = `
      <div class="split-equal">
        <div style="display:flex;flex-direction:column;gap:18px">
          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Thêm Thợ Xe / Chủ Gara / Người Mê Xe Đa Tỉnh</h2></div>
            <div class="panel-body">
              <form id="formAddPart" class="form-grid">
                <div class="field"><label>Họ tên / Tên Gara</label><input class="input" id="pName" required placeholder="VD: Gara Minh Phát" /></div>
                <div class="field"><label>Tỉnh / TP</label><input class="input" id="pProv" required placeholder="VD: Đồng Nai" /></div>
                <div class="field"><label>Vai trò</label><select class="select" id="pRole"><option>Chủ gara sửa ô tô</option><option>Thợ sửa &amp; độ xe máy</option><option>Admin hội mê xe / CLB</option></select></div>
                <div class="field"><label>SĐT / Zalo</label><input class="input mono" id="pPhone" placeholder="0918223344" /></div>
                <div class="field full"><button type="submit" class="btn btn-primary">Thêm &amp; Soạn Lời Mời Vào Nhóm Vay Tiền</button></div>
              </form>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Mạng lưới Thợ &amp; Người Mê Xe (${state.communityPartners.length})</h2></div>
            <div class="panel-body">
              <div class="lead-list">
                ${state.communityPartners.map((p) => `
                  <article class="lead-card">
                    <div class="lead-card-header">
                      <div>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                          <strong>${esc(p.name)}</strong><span class="tag tag-sky">${esc(p.province)}</span><span class="tag ${tagCls(p.status)}">${esc(p.status)}</span>
                        </div>
                        <div style="font-size:12px;color:var(--ink-muted);margin-top:2px">${esc(p.role)} · <span class="mono">${esc(p.phone || '—')}</span></div>
                      </div>
                      <span class="score-pill">${p.referralsCount} KHM GT</span>
                    </div>
                    <div class="excerpt-box">${esc(p.inviteScript)}</div>
                    <div class="toolbar">
                      <button class="btn btn-primary btn-sm" data-pref="${esc(p.id)}">+1 KHM giới thiệu (Đẩy Agent 3)</button>
                      <button class="btn btn-secondary btn-sm" data-pjoin="${esc(p.id)}">Đã vào nhóm</button>
                    </div>
                  </article>
                `).join('')}
              </div>
            </div>
          </section>
        </div>

        <div style="display:flex;flex-direction:column;gap:18px">
          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Phân Tích Tin Tình Báo Đối Thủ Từ Cộng Đồng</h2></div>
            <div class="panel-body">
              <form id="formIntel" class="form-grid">
                <div class="field"><label>Tên đối thủ</label><input class="input" id="iComp" placeholder="VD: Chuỗi Cầm Đồ X" /></div>
                <div class="field"><label>Khu vực</label><input class="input" id="iProv" placeholder="VD: Bình Dương" /></div>
                <div class="field full"><label>Thông tin thu thập từ nhóm cộng đồng</label><textarea class="textarea" id="iRaw" required placeholder="Dán thông tin lãi suất, khuyến mãi hoặc điểm yếu đối thủ..."></textarea></div>
                <div class="field full"><button type="submit" class="btn btn-primary">AI Phân Tích &amp; Đề Xuất Phản Đòn</button></div>
              </form>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Bảng Tin Tình Báo Đối Thủ (${state.competitorIntel.length})</h2></div>
            <div class="panel-body">
              <div class="lead-list">
                ${state.competitorIntel.map((i) => `
                  <article class="lead-card">
                    <div class="lead-card-header">
                      <div><strong>${esc(i.competitor)}</strong> <span class="tag">${esc(i.province)}</span></div>
                      <span class="tag ${tagCls(i.status)}">${esc(i.status)}</span>
                    </div>
                    <div style="font-size:13px"><strong>Động thái:</strong> ${esc(i.detail)}</div>
                    <div class="excerpt-box" style="border-left-color:var(--brand);background:var(--brand-soft);color:#064e3b"><strong>Phản đòn AI đề xuất:</strong> ${esc(i.counterStrategy)}</div>
                  </article>
                `).join('')}
              </div>
            </div>
          </section>
        </div>
      </div>
    `;

    root.querySelector('#formAddPart').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = root.querySelector('#pName').value.trim();
      const prov = root.querySelector('#pProv').value.trim();
      const role = root.querySelector('#pRole').value;
      const phone = root.querySelector('#pPhone').value.trim();
      state.communityPartners.unshift({
        id: 'COM-' + (601 + state.communityPartners.length), name, role, province: prov, phone,
        channel: `Nhóm Zalo Vay Tiền & Chủ Xe ${prov}`, referralsCount: 0, status: 'Chờ duyệt kết bạn',
        inviteScript: `Chào ${name}, rất vui kết nối cùng anh/chị làm "${role}" tại ${prov}! Mời anh/chị vào nhóm Cộng Đồng Chủ Xe & Vốn — hỗ trợ khách cần vay cavet không giữ xe, hoa hồng CTV minh bạch thanh toán ngay trong ngày ạ!`,
      });
      save(); toast(`Đã thêm ${name} và soạn xong lời mời!`); renderAll();
    });
    root.querySelectorAll('[data-pjoin]').forEach((b) => b.addEventListener('click', () => {
      const p = state.communityPartners.find((x) => x.id === b.dataset.pjoin);
      if (p) { p.status = 'Đã vào nhóm'; save(); renderAll(); }
    }));
    root.querySelectorAll('[data-pref]').forEach((b) => b.addEventListener('click', () => {
      const p = state.communityPartners.find((x) => x.id === b.dataset.pref);
      if (!p) return;
      p.referralsCount += 1; p.status = 'Đang mang về KHM';
      const off = estimateOffer('Toyota Vios 2021', 150000000, 12);
      state.approvals.unshift({
        id: 'APR-' + (301 + state.approvals.length), leadId: p.id, customerName: `KHM do ${p.name} giới thiệu #${p.referralsCount}`,
        channel: 'Zalo (Cộng đồng GT)', assetSummary: `${off.vehicleLabel} (~${fmtShort(off.valuation)})`,
        proposedAmount: off.recommendedAmount, termMonths: 12, estimatedMonthly: off.estimatedMonthly,
        draftMessage: `Chào anh/chị, em bên ${state.settings.brandName} được ${p.name} (${p.province}) giới thiệu hỗ trợ gói vay cavet ưu tiên không giữ xe. Anh/chị tiện lúc nào em tư vấn ngay nhé!`,
        advisorName: '', approvedAt: '', status: 'Chờ cố vấn duyệt',
      });
      save(); toast(`+1 KHM giới thiệu từ ${p.name} — đã đẩy sang Agent 3 duyệt!`); renderAll();
    }));
    root.querySelector('#formIntel').addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = root.querySelector('#iRaw').value.trim();
      const comp = root.querySelector('#iComp').value.trim() || 'Đối thủ khu vực';
      const prov = root.querySelector('#iProv').value.trim() || 'Đa tỉnh';
      const strategy = raw.toLowerCase().includes('gps')
        ? 'Truyền thông mạnh "KHÔNG gắn GPS xâm lấn xe, bảo mật tuyệt đối" + duyệt hồ sơ nhanh hơn 50%.'
        : 'Kích hoạt thưởng nóng CTV cho gara địa phương và thẩm định tận nơi miễn phí trong 90 phút.';
      state.competitorIntel.unshift({ id: 'INT-' + (604 + state.competitorIntel.length), competitor: comp, province: prov, priority: 'Cao', status: 'Cần phản ứng ngay', detail: raw, counterStrategy: strategy });
      save(); toast(`AI đã phân tích tin đối thủ ${comp}!`); renderAll();
    });
  }

  function renderCrm(root) {
    const canEdit = hasPerm('crm_edit');
    root.innerHTML = `
      <div class="alert-banner alert-brand">
        <div><strong>Sổ Cái CRM Hồ Sơ Cavet (${state.dossiers.length} hồ sơ)</strong> — Chuyển sang <strong>"Đã giải ngân"</strong> tự tạo lịch Zalo D+1 bên Agent 5!</div>
        <div class="toolbar">
          <button class="btn btn-secondary btn-sm" id="btnCrmPushSheets" type="button">Đồng bộ lên Google Sheets</button>
          <a href="${SHEET_URL}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Mở Google Sheets ↗</a>
        </div>
      </div>
      <section class="panel">
        <div class="panel-head">
          <input class="input" id="crmQ" placeholder="Tìm tên, SĐT, biển số, tỉnh..." style="width:240px;padding:7px 11px" />
          <span class="tag">${canEdit ? 'Được phép đổi trạng thái' : 'Vai trò Sale chỉ xem'}</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Mã HS</th><th>Khách hàng</th><th>Xe &amp; Biển số / SK</th><th>Số tiền</th><th>Trạng thái</th></tr></thead>
            <tbody>
              ${state.dossiers.map((d) => `
                <tr data-crmq="${esc((d.id + ' ' + d.customerName + ' ' + d.phone + ' ' + d.licensePlate + ' ' + d.province).toLowerCase())}">
                  <td class="mono nowrap"><strong>${esc(d.id)}</strong><div style="font-size:11.5px;color:var(--ink-muted)">${esc(d.createdAt)}</div></td>
                  <td><strong>${esc(d.customerName)}</strong><div class="mono" style="font-size:12px;color:var(--ink-muted)">${esc(d.phone)} · ${esc(d.province)}</div></td>
                  <td><strong>${esc(d.vehicleModel)}</strong><div class="mono" style="font-size:12px">${esc(d.licensePlate)} ${d.chassisNumber ? '· SK: ' + esc(d.chassisNumber) : ''}</div></td>
                  <td class="mono nowrap" style="font-weight:700;color:var(--brand)">${fmtVnd(d.loanAmount)}</td>
                  <td>
                    <select class="select" data-dstat="${esc(d.id)}" ${canEdit ? '' : 'disabled'} style="min-width:155px;padding:6px 9px">
                      ${['Mới tiếp nhận', 'Đang thẩm định', 'Chờ ký hợp đồng', 'Đã giải ngân', 'Từ chối'].map((st) => `<option ${d.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                    </select>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
    root.querySelector('#btnCrmPushSheets').addEventListener('click', () => syncToGoogleSheetsBridge(false));
    root.querySelector('#crmQ').addEventListener('input', (e) => {
      const q = e.target.value.toLowerCase();
      root.querySelectorAll('[data-crmq]').forEach((tr) => { tr.style.display = !q || tr.dataset.crmq.includes(q) ? '' : 'none'; });
    });
    root.querySelectorAll('[data-dstat]').forEach((sel) => sel.addEventListener('change', () => {
      const d = state.dossiers.find((x) => x.id === sel.dataset.dstat);
      if (!d) return;
      const prev = d.status; d.status = sel.value;
      if (prev !== 'Đã giải ngân' && d.status === 'Đã giải ngân') {
        state.careTasks.unshift({
          id: 'CS-' + (501 + state.careTasks.length), dossierId: d.id, customerName: d.customerName,
          phone: d.phone, vehicleModel: d.vehicleModel, milestone: 'D+1 Hỏi thăm sau giải ngân', scheduledDate: 'Hôm nay',
          message: `Chào anh/chị ${d.customerName.split(' ').slice(-1)[0]}, em là CSKH ${state.settings.brandName}. Hỏi thăm sau khi giải ngân gói cavet ${d.vehicleModel} (${fmtShort(d.loanAmount)}) — anh/chị cần hỗ trợ thêm gì cứ nhắn Zalo em nhé!`,
          customerReply: '', status: 'Chờ gửi hôm nay',
        });
        toast(`${d.id} đã giải ngân → Agent 5 tự tạo lịch Zalo D+1!`);
      } else toast(`Đã cập nhật ${d.id} → ${d.status}`);
      save();
      if (state.settings.sheetsScriptUrl) syncToGoogleSheetsBridge(true);
      renderAll();
    }));
  }

  function renderSettings(root) {
    root.innerHTML = `
      <div class="tabs-inline">
        <button class="tab-btn ${settingsTab === 'automation' ? 'active' : ''}" data-st="automation">1. Tự Động 24/7 (Gemini + Sheets)</button>
        <button class="tab-btn ${settingsTab === 'policy' ? 'active' : ''}" data-st="policy">2. Khung Vay &amp; Chi Nhánh</button>
        <button class="tab-btn ${settingsTab === 'vehicles' ? 'active' : ''}" data-st="vehicles">3. Bảng Định Giá Xe (${state.vehicleCatalog.length})</button>
        <button class="tab-btn ${settingsTab === 'n8n' ? 'active' : ''}" data-st="n8n">4. Workflow n8n &amp; Apps Script</button>
      </div>

      ${settingsTab === 'automation' ? `
        <div class="split-equal">
          <section class="panel">
            <div class="panel-head">
              <div><h2 class="panel-title">Cấu Hình Tự Động Hóa 6 Agent (Auto-Pilot)</h2><p class="panel-desc">Chạy liên hoàn không cần bấm tay từng bước</p></div>
              <span class="tag ${state.autoPilot.enabled ? 'tag-brand' : 'tag-warn'}">${state.autoPilot.enabled ? 'Đang chạy tự động' : 'Đang tạm dừng'}</span>
            </div>
            <div class="panel-body">
              <form id="formAutoCfg" class="form-grid">
                <div class="field">
                  <label>Chu kỳ tự động chạy (giây)</label>
                  <select class="select" id="apInterval">
                    ${[10, 18, 30, 60].map((s) => `<option value="${s}" ${Number(state.autoPilot.intervalSec) === s ? 'selected' : ''}>Mỗi ${s} giây</option>`).join('')}
                  </select>
                </div>
                <div class="field">
                  <label>Điểm Signal tự đẩy sang Agent 3</label>
                  <input class="input mono" id="apScore" type="number" min="70" max="98" value="${state.autoPilot.autoPromoteScore || 88}" />
                </div>
                <div class="field full">
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                    <input type="checkbox" id="apSmallMoto" ${state.autoPilot.autoApproveSmallMoto ? 'checked' : ''} />
                    <span>Tự động duyệt &amp; gửi các gói Cavet Xe máy chuẩn ≤ 30 triệu (gói Ô tô vẫn chờ Cố vấn bấm duyệt)</span>
                  </label>
                </div>
                <div class="field full">
                  <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
                    <input type="checkbox" id="apDueCare" ${state.autoPilot.autoSendDueCare ? 'checked' : ''} />
                    <span>Tự động gửi lịch chăm sóc Zalo đến hạn (D+1, T-3) bên Agent 5</span>
                  </label>
                </div>
                <div class="field full">
                  <label>Gemini API Key (để bật Gemini 4 Hydrogen + Vision OCR đọc ảnh Cavet thật 100%)</label>
                  <input class="input mono" id="sGeminiKey" type="password" placeholder="AIza... (lưu cục bộ trên máy bạn, không gửi lên GitHub)" value="${esc(state.settings.geminiApiKey || '')}" />
                </div>
                <div class="field full">
                  <label>Google Sheets Auto-Sync URL (Apps Script Web App — MIỄN PHÍ 24/7)</label>
                  <input class="input mono" id="sSheetsUrl" placeholder="https://script.google.com/macros/s/.../exec" value="${esc(state.settings.sheetsScriptUrl || '')}" />
                </div>
                <div class="field full toolbar">
                  <button type="submit" class="btn btn-primary">Lưu cấu hình Tự động</button>
                  <button type="button" class="btn btn-secondary" id="btnTestSheetsSync">Đẩy thử lên Google Sheets ngay</button>
                </div>
              </form>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Cách chạy tự động thật 24/7 kể cả khi tắt máy</h2></div>
            <div class="panel-body" style="display:flex;flex-direction:column;gap:10px;font-size:12.5px;color:var(--ink-secondary)">
              <div class="excerpt-box"><strong>1. Quét đêm 01:00 VN tự động (GitHub Actions + script sẵn):</strong> Script quét đêm đã có sẵn tại <code>scripts/nightly-signal-cron.mjs</code>. Để GitHub tự chạy 01:00 mỗi đêm, tải file <code>nightly-auto-ops.yml</code> ở Tab 4 (hoặc copy từ <code>scripts/github-actions-nightly-auto-ops.yml</code>) vào đường dẫn <code>.github/workflows/nightly-auto-ops.yml</code> trên GitHub — sáng ra mở web là tự nạp KHM mới!</div>
              <div class="excerpt-box"><strong>2. Đồng bộ tự động 6 tab Google Sheets (miễn phí 100%):</strong> Sang Tab <strong>4. Workflow n8n &amp; Apps Script</strong> → tải <code>Code.gs</code> dán vào <em>Tiện ích mở rộng → Apps Script</em> trong Google Sheet → Triển khai Web App (Anyone) rồi dán link <code>.../exec</code> vào ô bên trái.</div>
              <div class="excerpt-box"><strong>3. Nhận tin nhắn Facebook Fanpage &amp; Zalo OA thật 24/7:</strong> GitHub Pages là trang web tĩnh nên không nhận trực tiếp Webhook từ Meta/Zalo. Bấm nút triển khai 1 chạm bên dưới để chạy sẵn Backend SQLite + Meta/Zalo/Telegram Webhook của repo này lên Render.com:<div style="margin-top:8px"><a href="https://render.com/deploy?repo=https://github.com/hieuluong305-bit/cavet-ai-ops" target="_blank" rel="noopener" class="btn btn-primary btn-sm">Deploy Backend 24/7 lên Render.com ↗</a></div></div>
            </div>
          </section>
        </div>
      ` : settingsTab === 'policy' ? `
        <div class="split-equal">
          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Thông tin thương hiệu &amp; Khung vay cavet</h2></div>
            <div class="panel-body">
              <form id="formPol" class="form-grid">
                <div class="field"><label>Thương hiệu</label><input class="input" id="sBrand" value="${esc(state.settings.brandName)}" /></div>
                <div class="field"><label>Hotline</label><input class="input mono" id="sHot" value="${esc(state.settings.hotline)}" /></div>
                <div class="field"><label>Xe máy tối đa (<span class="mono">${fmtVnd(state.settings.motoMax)}</span>)</label><input class="input mono" id="sMoto" type="number" step="1000000" value="${state.settings.motoMax}" /></div>
                <div class="field"><label>Ô tô tối đa (<span class="mono">${fmtVnd(state.settings.carMax)}</span>)</label><input class="input mono" id="sCar" type="number" step="10000000" value="${state.settings.carMax}" /></div>
                <div class="field"><label>Tỷ lệ LTV tối đa (%)</label><input class="input mono" id="sLtv" type="number" value="${state.settings.maxLtvPercent}" /></div>
                <div class="field" style="justify-content:flex-end"><button type="submit" class="btn btn-primary">Lưu khung nghiệp vụ</button></div>
              </form>
              <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border-hairline);display:flex;justify-content:space-between;align-items:center">
                <span style="font-size:12px;color:var(--ink-muted)">Khôi phục lại bộ dữ liệu mẫu ban đầu</span>
                <button class="btn btn-danger btn-sm" id="btnResetLocal" type="button">Khôi phục mẫu gốc</button>
              </div>
            </div>
          </section>

          <section class="panel">
            <div class="panel-head"><h2 class="panel-title">Mạng lưới Chi nhánh / PGD (${state.branches.length})</h2></div>
            <div class="panel-body">
              ${state.branches.map((b) => `<div style="padding:8px 0;border-bottom:1px solid var(--border-hairline);display:flex;justify-content:space-between;gap:8px;font-size:12.5px"><div><strong>${esc(b.name)}</strong> (${esc(b.province)}) — ${esc(b.address)}</div><button class="btn btn-ghost btn-sm" data-delbr="${esc(b.id)}">Xóa</button></div>`).join('')}
              <form id="formAddBr" class="form-grid" style="margin-top:14px">
                <input class="input" id="bName" required placeholder="Tên PGD" />
                <input class="input" id="bProv" required placeholder="Tỉnh/TP" />
                <input class="input field full" id="bAddr" placeholder="Địa chỉ thẩm định xe" />
                <button type="submit" class="btn btn-primary field full">+ Thêm chi nhánh</button>
              </form>
            </div>
          </section>
        </div>
      ` : settingsTab === 'vehicles' ? `
        <section class="panel">
          <div class="panel-head">
            <form id="formAddVeh" class="toolbar" style="width:100%">
              <input class="input" id="vLbl" required placeholder="Thêm dòng xe mới (VD: Ford Territory)" style="flex:1;min-width:180px" />
              <select class="select" id="vTyp" style="width:120px"><option>Ô tô</option><option>Xe máy</option></select>
              <input class="input mono" id="vPr" type="number" step="5000000" value="760000000" style="width:160px" />
              <button type="submit" class="btn btn-primary">+ Thêm xe</button>
            </form>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Dòng xe</th><th>Loại</th><th>Giá tham chiếu</th><th>Sửa giá (VNĐ)</th><th>Lưu</th></tr></thead>
              <tbody>
                ${state.vehicleCatalog.map((v) => `
                  <tr>
                    <td><strong>${esc(v.label)}</strong></td>
                    <td><span class="tag">${esc(v.type)}</span></td>
                    <td class="mono nowrap" style="color:var(--brand);font-weight:700">${fmtVnd(v.basePrice)}</td>
                    <td><input class="input mono" id="vp-${esc(v.id)}" type="number" step="1000000" value="${v.basePrice}" style="width:155px;padding:6px 8px" /></td>
                    <td><button class="btn btn-primary btn-sm" data-savevp="${esc(v.id)}">Lưu</button></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </section>
      ` : `
        <section class="panel">
          <div class="panel-head"><h2 class="panel-title">Tải Xuống Apps Script, GitHub Actions Cron &amp; 3 Workflow n8n JSON</h2></div>
          <div class="panel-body" style="display:flex;flex-direction:column;gap:12px">
            <div class="excerpt-box"><strong>0A. Cầu nối Đồng bộ Tự động Google Sheets 6 tab (Miễn phí 24/7):</strong> <a href="./Code.gs" download>Tải Code.gs ↓</a></div>
            <div class="excerpt-box"><strong>0B. Lịch quét đêm 01:00 VN tự động (GitHub Actions YAML):</strong> <a href="./nightly-auto-ops.yml" download>Tải nightly-auto-ops.yml ↓</a></div>
            <div class="excerpt-box"><strong>1. Agent 1 Quét Đêm 56 Hội Nhóm (01:00 VN):</strong> <a href="./n8n/01_signal_nightly_scan_56_groups.json" download>Tải 01_signal_nightly_scan_56_groups.json ↓</a></div>
            <div class="excerpt-box"><strong>2. Agent 4 Cầu Nối Nhóm Zalo / Telegram OCR Cavet:</strong> <a href="./n8n/02_telegram_zalo_cavet_intake_ocr.json" download>Tải 02_telegram_zalo_cavet_intake_ocr.json ↓</a></div>
            <div class="excerpt-box"><strong>3. Agent 5 Chăm Sóc Zalo ZNS Tự Động (09:00 hằng ngày):</strong> <a href="./n8n/03_zalo_zns_post_disbursement_care.json" download>Tải 03_zalo_zns_post_disbursement_care.json ↓</a></div>
          </div>
        </section>
      `}
    `;

    root.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', () => { settingsTab = b.dataset.st; renderAll(); }));
    root.querySelector('#formAutoCfg')?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.autoPilot.intervalSec = Number(root.querySelector('#apInterval').value) || 18;
      state.autoPilot.autoPromoteScore = Number(root.querySelector('#apScore').value) || 88;
      state.autoPilot.autoApproveSmallMoto = root.querySelector('#apSmallMoto').checked;
      state.autoPilot.autoSendDueCare = root.querySelector('#apDueCare').checked;
      state.settings.geminiApiKey = root.querySelector('#sGeminiKey').value.trim();
      state.settings.sheetsScriptUrl = root.querySelector('#sSheetsUrl').value.trim();
      countdown = state.autoPilot.intervalSec;
      save();
      toast('Đã lưu cấu hình Tự động hóa 24/7!');
      renderAll();
    });
    root.querySelector('#btnTestSheetsSync')?.addEventListener('click', () => syncToGoogleSheetsBridge(false));
    root.querySelector('#formPol')?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.settings.brandName = root.querySelector('#sBrand').value.trim() || 'CavetAI Finance';
      state.settings.hotline = root.querySelector('#sHot').value.trim();
      state.settings.motoMax = Number(root.querySelector('#sMoto').value) || 50000000;
      state.settings.carMax = Number(root.querySelector('#sCar').value) || 2000000000;
      state.settings.maxLtvPercent = Number(root.querySelector('#sLtv').value) || 75;
      save(); toast('Đã lưu khung nghiệp vụ!'); renderAll();
    });
    root.querySelector('#btnResetLocal')?.addEventListener('click', () => { state = createSeed(); countdown = state.autoPilot.intervalSec; save(); toast('Đã khôi phục mẫu gốc!'); renderAll(); });
    root.querySelector('#formAddBr')?.addEventListener('submit', (e) => {
      e.preventDefault();
      state.branches.push({ id: 'BR-' + (state.branches.length + 1), name: root.querySelector('#bName').value.trim(), province: root.querySelector('#bProv').value.trim(), address: root.querySelector('#bAddr').value.trim(), hotline: state.settings.hotline });
      save(); toast('Đã thêm chi nhánh!'); renderAll();
    });
    root.querySelectorAll('[data-delbr]').forEach((b) => b.addEventListener('click', () => { state.branches = state.branches.filter((x) => x.id !== b.dataset.delbr); save(); renderAll(); }));
    root.querySelector('#formAddVeh')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const label = root.querySelector('#vLbl').value.trim();
      state.vehicleCatalog.unshift({ id: 'VEH-' + (state.vehicleCatalog.length + 1), label, type: root.querySelector('#vTyp').value, basePrice: Number(root.querySelector('#vPr').value) || 300000000, keywords: [label.toLowerCase()] });
      save(); toast(`Đã thêm ${label}!`); renderAll();
    });
    root.querySelectorAll('[data-savevp]').forEach((b) => b.addEventListener('click', () => {
      const v = state.vehicleCatalog.find((x) => x.id === b.dataset.savevp);
      if (v) { v.basePrice = Number(root.querySelector('#vp-' + v.id).value) || v.basePrice; save(); toast(`Đã lưu giá ${v.label} (${fmtVnd(v.basePrice)})!`); renderAll(); }
    }));
  }

  function renderAll() {
    if (currentView === 'settings' && !hasPerm('settings')) currentView = 'overview';
    updateShell();
    const meta = VIEW_META[currentView] || VIEW_META.overview;
    document.getElementById('topbarTitle').textContent = meta.title;
    document.getElementById('topbarSubtitle').textContent = meta.sub;
    const root = document.getElementById('appView');
    ({ overview: renderOverview, signal: renderSignal, closer: renderCloser, advisor: renderAdvisor, intake: renderIntake, care: renderCare, community: renderCommunity, crm: renderCrm, settings: renderSettings })[currentView](root);
  }

  // Mobile Sidebar Drawer + Backdrop
  function openSidebar() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarBackdrop').classList.add('open');
  }
  function closeSidebar() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarBackdrop').classList.remove('open');
  }
  document.getElementById('btnOpenSidebar').addEventListener('click', openSidebar);
  document.getElementById('btnCloseSidebar').addEventListener('click', closeSidebar);
  document.getElementById('sidebarBackdrop').addEventListener('click', closeSidebar);

  document.querySelectorAll('.nav-item').forEach((b) => b.addEventListener('click', () => {
    currentView = b.dataset.view;
    closeSidebar();
    renderAll();
  }));

  // RBAC switch keeps current tab (only exits Settings if switching away from admin!)
  document.getElementById('roleSelect').addEventListener('change', (e) => {
    state.role = e.target.value;
    if (currentView === 'settings' && !hasPerm('settings')) currentView = 'overview';
    save();
    toast(`Đang thao tác với vai trò: ${ROLES[state.role].label}`);
    renderAll();
  });

  document.getElementById('btnToggleAutoPilot').addEventListener('click', () => {
    state.autoPilot.enabled = !state.autoPilot.enabled;
    countdown = state.autoPilot.intervalSec || 18;
    pushLog('Auto-Pilot', state.autoPilot.enabled ? 'AUTO-ON' : 'PAUSED', state.autoPilot.enabled ? 'Đã bật lại chế độ vận hành tự động 6 Agent.' : 'Đã tạm dừng vòng lặp tự động.');
    save();
    toast(state.autoPilot.enabled ? 'Đã BẬT Tự động vận hành 6 AI Agent!' : 'Đã tạm dừng Auto-Pilot.');
    updateAutoPilotUI();
    if (currentView === 'overview') renderAll();
  });

  document.getElementById('btnRunFullCycle').addEventListener('click', runFull6AgentCycle);

  document.getElementById('btnExportCsv').addEventListener('click', () => {
    const headers = ['Mã HS', 'Ngày', 'Khách hàng', 'SĐT', 'Tỉnh/TP', 'Loại xe', 'Dòng xe', 'Biển số', 'Số khung', 'Số máy', 'Cavet', 'Số tiền', 'Trạng thái'];
    const rows = state.dossiers.map((d) => [d.id, d.createdAt, d.customerName, d.phone, d.province, d.assetType, d.vehicleModel, d.licensePlate, d.chassisNumber || '', d.engineNumber || '', d.cavetStatus, d.loanAmount, d.status]);
    const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = 'CavetAI-CRM-HoSo.csv';
    a.click();
    toast('Đã tải xuống file CavetAI-CRM-HoSo.csv!');
  });

  // Floating 24/7 Website Chat Widget (hides launcher while open!)
  const fwPanel = document.getElementById('fwPanel');
  const fwLauncher = document.getElementById('fwLauncher');
  const fwMsgs = document.getElementById('fwMsgs');

  function drawFw() {
    const s = state.chatSessions.find((x) => x.id === widgetSessionId);
    if (!s) return;
    fwMsgs.innerHTML = s.messages.map((m) => `<div class="fw-bubble ${m.role === 'customer' ? 'customer' : m.handoff ? 'handoff' : 'ai'}">${esc(m.text)}</div>`).join('');
    fwMsgs.scrollTop = fwMsgs.scrollHeight;
  }
  function openFw() {
    fwPanel.hidden = false;
    fwLauncher.hidden = true;
    if (!widgetSessionId) {
      const s = {
        id: 'CHAT-' + (201 + state.chatSessions.length), channel: 'Website Widget 24/7',
        customerName: 'Khách Website #' + Math.floor(100 + Math.random() * 899),
        phone: '', vehicleModel: '', requestedAmount: 0, appointmentTime: '', branch: '',
        escalated: false, escalationReason: '', status: 'Đang tư vấn AI',
        messages: [{ role: 'ai', time: nowTime(), text: `Chào anh/chị! Em là Giám đốc Chốt Đơn AI (${state.settings.brandName}), trực 24/7 vay bằng cavet xe máy & ô tô — chỉ giữ cavet không giữ xe. Anh/chị cần định giá dòng xe nào ạ?` }],
      };
      state.chatSessions.unshift(s); widgetSessionId = s.id; save(); updateShell();
    }
    drawFw();
  }
  function closeFw() {
    fwPanel.hidden = true;
    fwLauncher.hidden = false;
  }
  async function sendFw(txt) {
    const clean = txt.trim();
    if (!clean) return;
    if (!widgetSessionId) openFw();
    const s = state.chatSessions.find((x) => x.id === widgetSessionId);
    if (!s) return;
    s.messages.push({ role: 'customer', text: clean, time: nowTime() });
    drawFw();
    const r = await closerReplyAsync(s, clean);
    s.messages.push({ role: 'ai', text: r.reply, time: nowTime(), handoff: r.escalated });
    s.phone = r.phone || s.phone; s.vehicleModel = r.vehicle || s.vehicleModel;
    s.requestedAmount = r.amount || s.requestedAmount; s.appointmentTime = r.appt || s.appointmentTime;
    s.branch = r.branch || s.branch;
    if (r.escalated) { s.escalated = true; s.escalationReason = r.reason; s.status = 'Chờ người thật gọi'; }
    else if (r.booked) s.status = 'Đã chốt lịch hẹn';
    save(); drawFw();
    if (!isUserTyping() && (currentView === 'closer' || currentView === 'overview')) renderAll();
    else updateShell();
  }

  fwLauncher.addEventListener('click', openFw);
  document.getElementById('fwClose').addEventListener('click', closeFw);
  document.getElementById('fwForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const i = document.getElementById('fwInput');
    sendFw(i.value); i.value = '';
  });
  document.querySelectorAll('[data-fwq]').forEach((b) => b.addEventListener('click', () => sendFw(b.dataset.fwq)));

  // Auto-Pilot 1s Ticker Loop
  setInterval(() => {
    if (!state.autoPilot.enabled) return;
    countdown -= 1;
    if (countdown <= 0) {
      countdown = state.autoPilot.intervalSec || 18;
      runSingleAutoStep(state.autoPilot.stepCursor || 0);
      state.autoPilot.stepCursor = ((state.autoPilot.stepCursor || 0) + 1) % 6;
      save();
      if (!isUserTyping() && currentView === 'overview') {
        renderAll();
      } else {
        updateShell();
      }
    } else {
      updateAutoPilotUI();
    }
  }, 1000);

  renderAll();
  loadNightlyCronFeed();
})();
