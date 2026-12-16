// Bộ tiêu chuẩn nghiệp vụ cho vay bằng cavet xe máy & cavet ô tô tại Việt Nam (có thể chỉnh động trên giao diện)

export const DEFAULT_POLICY = {
  brandName: 'CavetAI Finance',
  hotline: '1900 6886',
  workingHours: '08:00 – 20:30 (Thứ 2 – Chủ nhật)',
  motoMin: 3_000_000,
  motoMax: 50_000_000,
  carMin: 50_000_000,
  carMax: 2_000_000_000,
  maxLtvPercent: 75,
  motoDisbursementMinutes: 30,
  carDisbursementMinutes: 120,
  monthlyRatePercent: 1.6,
  monthlyFeePercent: 1.2,
  keepVehicle: false,
  provinces: [
    'TP.HCM',
    'Hà Nội',
    'Bình Dương',
    'Đồng Nai',
    'Đà Nẵng',
    'Cần Thơ',
    'Hải Phòng',
    'Bắc Ninh',
    'Nghệ An',
    'Khánh Hòa',
  ],
};

export const DEFAULT_BRANCHES = [
  { id: 'BR-01', name: 'PGD Tân Bình', province: 'TP.HCM', address: '188 Cộng Hòa, Q. Tân Bình, TP.HCM', manager: 'Trần Minh Khoa', hotline: '0908 688 101', active: true },
  { id: 'BR-02', name: 'PGD TP. Thủ Đức', province: 'TP.HCM', address: '245 Võ Văn Ngân, TP. Thủ Đức, TP.HCM', manager: 'Lê Quốc Tuấn', hotline: '0908 688 102', active: true },
  { id: 'BR-03', name: 'PGD Cầu Giấy', province: 'Hà Nội', address: '112 Trần Duy Hưng, Q. Cầu Giấy, Hà Nội', manager: 'Nguyễn Thị Hạnh', hotline: '0982 688 201', active: true },
  { id: 'BR-04', name: 'PGD Thủ Dầu Một', province: 'Bình Dương', address: '420 Đại lộ Bình Dương, Thủ Dầu Một', manager: 'Đoàn Văn Thắng', hotline: '0918 688 301', active: true },
  { id: 'BR-05', name: 'PGD Biên Hòa', province: 'Đồng Nai', address: '98 Phạm Văn Thuận, TP. Biên Hòa', manager: 'Võ Thanh Lâm', hotline: '0919 688 401', active: true },
  { id: 'BR-06', name: 'PGD Hải Châu', province: 'Đà Nẵng', address: '76 Nguyễn Văn Linh, Q. Hải Châu, Đà Nẵng', manager: 'Phạm Gia Bảo', hotline: '0905 688 501', active: true },
  { id: 'BR-07', name: 'PGD Ninh Kiều', province: 'Cần Thơ', address: '54 Đường 30/4, Q. Ninh Kiều, Cần Thơ', manager: 'Huỳnh Tấn Phát', hotline: '0939 688 601', active: true },
];

// Bảng định giá thị trường tham chiếu (VNĐ) — có thể sửa/thêm trực tiếp trong Web App
export const VEHICLE_VALUATION_CATALOG = [
  // Xe máy
  { id: 'VEH-01', keywords: ['sh 150', 'sh150', 'sh 160', 'sh160', 'sh350'], type: 'Xe máy', basePrice: 82_000_000, label: 'Honda SH 150i/160i' },
  { id: 'VEH-02', keywords: ['sh mode', 'shmode'], type: 'Xe máy', basePrice: 54_000_000, label: 'Honda SH Mode' },
  { id: 'VEH-03', keywords: ['vespa', 'sprint', 'primavera'], type: 'Xe máy', basePrice: 64_000_000, label: 'Vespa Sprint/Primavera' },
  { id: 'VEH-04', keywords: ['air blade', 'airblade', 'ab 160', 'ab160', 'ab 125', 'ab125'], type: 'Xe máy', basePrice: 40_000_000, label: 'Honda Air Blade' },
  { id: 'VEH-05', keywords: ['vario', 'click'], type: 'Xe máy', basePrice: 42_000_000, label: 'Honda Vario' },
  { id: 'VEH-06', keywords: ['lead'], type: 'Xe máy', basePrice: 36_000_000, label: 'Honda Lead' },
  { id: 'VEH-07', keywords: ['vision'], type: 'Xe máy', basePrice: 28_000_000, label: 'Honda Vision' },
  { id: 'VEH-08', keywords: ['winner', 'exciter'], type: 'Xe máy', basePrice: 32_000_000, label: 'Honda Winner X / Yamaha Exciter' },
  { id: 'VEH-09', keywords: ['wave', 'sirius', 'future'], type: 'Xe máy', basePrice: 18_000_000, label: 'Honda Wave / Future / Sirius' },
  { id: 'VEH-10', keywords: ['grande', 'nvx', 'janus'], type: 'Xe máy', basePrice: 34_000_000, label: 'Yamaha Grande / NVX' },
  // Ô tô
  { id: 'VEH-11', keywords: ['vios'], type: 'Ô tô', basePrice: 410_000_000, label: 'Toyota Vios' },
  { id: 'VEH-12', keywords: ['accent'], type: 'Ô tô', basePrice: 405_000_000, label: 'Hyundai Accent' },
  { id: 'VEH-13', keywords: ['city'], type: 'Ô tô', basePrice: 445_000_000, label: 'Honda City' },
  { id: 'VEH-14', keywords: ['xpander'], type: 'Ô tô', basePrice: 480_000_000, label: 'Mitsubishi Xpander' },
  { id: 'VEH-15', keywords: ['veloz', 'innova'], type: 'Ô tô', basePrice: 560_000_000, label: 'Toyota Veloz / Innova' },
  { id: 'VEH-16', keywords: ['seltos', 'creta', 'corolla cross'], type: 'Ô tô', basePrice: 580_000_000, label: 'Kia Seltos / Hyundai Creta / Cross' },
  { id: 'VEH-17', keywords: ['mazda 3', 'mazda3'], type: 'Ô tô', basePrice: 520_000_000, label: 'Mazda 3' },
  { id: 'VEH-18', keywords: ['cx-5', 'cx5', 'tucson', 'cr-v', 'crv'], type: 'Ô tô', basePrice: 720_000_000, label: 'Mazda CX-5 / Tucson / CR-V' },
  { id: 'VEH-19', keywords: ['ranger', 'hilux', 'triton'], type: 'Ô tô', basePrice: 640_000_000, label: 'Ford Ranger / Hilux / Triton' },
  { id: 'VEH-20', keywords: ['fortuner', 'santafe', 'santa fe', 'everest'], type: 'Ô tô', basePrice: 860_000_000, label: 'Fortuner / SantaFe / Everest' },
  { id: 'VEH-21', keywords: ['morning', 'i10', 'fadil', 'wigo'], type: 'Ô tô', basePrice: 280_000_000, label: 'Kia Morning / Hyundai i10 / Fadil' },
  { id: 'VEH-22', keywords: ['vf5', 'vf6', 'vf8', 'vf e34', 'vinfast'], type: 'Ô tô', basePrice: 520_000_000, label: 'VinFast VF' },
  { id: 'VEH-23', keywords: ['mercedes', 'bmw', 'camry', 'lexus'], type: 'Ô tô', basePrice: 1_250_000_000, label: 'Xe sang / Camry / Mercedes' },
];

export function formatVnd(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('vi-VN').format(Math.round(num)) + 'đ';
}

export function formatShortVnd(amount) {
  const num = Number(amount) || 0;
  if (num >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(2).replace(/\.00$/, '')} tỷ`;
  }
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')} triệu`;
  }
  return formatVnd(num);
}

export function estimateLoanOffer({
  vehicleName = '',
  year = 2022,
  requestedAmount = 0,
  assetType = '',
  termMonths = 12,
  policy = DEFAULT_POLICY,
  catalog = VEHICLE_VALUATION_CATALOG,
}) {
  const lower = (vehicleName || '').toLowerCase();
  const activeCatalog = Array.isArray(catalog) && catalog.length > 0 ? catalog : VEHICLE_VALUATION_CATALOG;
  const matched = activeCatalog.find((item) =>
    (item.keywords || []).some((kw) => lower.includes(String(kw).toLowerCase()))
  );

  const detectedType =
    assetType === 'Ô tô' || assetType === 'Cavet Ô tô'
      ? 'Ô tô'
      : assetType === 'Xe máy' || assetType === 'Cavet Xe máy'
      ? 'Xe máy'
      : matched?.type || (Number(requestedAmount) > 55_000_000 ? 'Ô tô' : 'Xe máy');

  const basePrice =
    matched?.basePrice || (detectedType === 'Ô tô' ? 460_000_000 : 32_000_000);

  const parsedYear = Number(year) || 2022;
  const age = Math.max(0, 2026 - parsedYear);
  const depreciationFactor = Math.max(0.45, 1 - age * 0.065);
  const marketValuation = Math.round((basePrice * depreciationFactor) / 1_000_000) * 1_000_000;

  const ltvCap = Math.round((marketValuation * (policy.maxLtvPercent || 75)) / 100 / 1_000_000) * 1_000_000;
  const policyMax = detectedType === 'Ô tô' ? policy.carMax : policy.motoMax;
  const policyMin = detectedType === 'Ô tô' ? policy.carMin : policy.motoMin;

  const maxApproved = Math.max(policyMin, Math.min(ltvCap, policyMax));
  const targetAmount = requestedAmount
    ? Math.max(policyMin, Math.min(Number(requestedAmount), maxApproved))
    : Math.round((maxApproved * 0.8) / 1_000_000) * 1_000_000;

  const totalMonthlyRate = ((policy.monthlyRatePercent || 1.6) + (policy.monthlyFeePercent || 1.2)) / 100;
  const principalPerMonth = targetAmount / termMonths;
  const avgInterestPerMonth = targetAmount * totalMonthlyRate * 0.65;
  const estimatedMonthly = Math.round((principalPerMonth + avgInterestPerMonth) / 10_000) * 10_000;

  return {
    assetType: detectedType,
    vehicleLabel: vehicleName || matched?.label || (detectedType === 'Ô tô' ? 'Ô tô cá nhân' : 'Xe máy chính chủ'),
    year: parsedYear,
    marketValuation,
    maxApproved,
    recommendedAmount: targetAmount,
    termMonths,
    estimatedMonthly,
    disbursementTime: detectedType === 'Ô tô' ? '1 – 2 giờ' : '15 – 30 phút',
    documentsRequired:
      detectedType === 'Ô tô'
        ? ['CCCD gắn chip chính chủ', 'Đăng ký (Cavet) ô tô bản gốc', 'Giấy đăng kiểm còn hạn']
        : ['CCCD gắn chip chính chủ', 'Đăng ký (Cavet) xe máy bản gốc'],
  };
}

// Bộ quy tắc nhận diện "Câu khó -> Chuyển người thật gọi lại" cho Giám đốc Chốt Đơn AI
export function detectEscalationTrigger(message = '') {
  const lower = message.toLowerCase();

  const rules = [
    {
      reason: 'Xe đang thế chấp ngân hàng / cavet photo có biên nhận — cần thẩm định đáo hạn & pháp lý chuyên sâu',
      urgency: 'KHẨN',
      patterns: ['đang trả góp', 'ngân hàng giữ', 'thế chấp bank', 'cavet photo', 'biên nhận thế chấp', 'đáo hạn', 'đang vay bank', 'bank giữ cavet'],
    },
    {
      reason: 'Xe không chính chủ / giấy viết tay / mất cavet gốc — cần kiểm tra hồ sơ ủy quyền & xác minh trực tiếp',
      urgency: 'CAO',
      patterns: ['không chính chủ', 'ko chính chủ', 'chưa sang tên', 'giấy viết tay', 'mua lại chưa sang tên', 'mất cavet', 'mất đăng ký', 'xe đứng tên vợ', 'xe đứng tên công ty', 'tên công ty'],
    },
    {
      reason: 'Khách hỏi về nợ xấu CIC / tranh chấp pháp lý / lịch sử tín dụng đặc biệt — cần cố vấn gọi điện tư vấn riêng',
      urgency: 'CAO',
      patterns: ['nợ xấu', 'cic', 'nhóm 3', 'nhóm 4', 'nhóm 5', 'tranh chấp', 'kiện', 'phạt nguội nhiều', 'tịch thu'],
    },
    {
      reason: 'Yêu cầu thương lượng hạn mức lớn (>500 triệu) hoặc lãi suất đặc biệt ngoài khung chuẩn',
      urgency: 'CAO',
      patterns: ['500 triệu', '600 triệu', '700 triệu', '800 triệu', '1 tỷ', '1.5 tỷ', '2 tỷ', 'giảm lãi đặc biệt', 'gặp giám đốc', 'gặp quản lý'],
    },
    {
      reason: 'Khách yêu cầu người thật gọi điện trực tiếp hoặc có thắc mắc nhạy cảm về điều khoản hợp đồng',
      urgency: 'TRUNG BÌNH',
      patterns: ['gọi cho anh', 'gọi cho chị', 'gọi lại ngay', 'gặp nhân viên thật', 'không nói với bot', 'lừa đảo', 'khiếu nại', 'tố cáo'],
    },
  ];

  for (const rule of rules) {
    if (rule.patterns.some((p) => lower.includes(p))) {
      return { shouldEscalate: true, reason: rule.reason, urgency: rule.urgency };
    }
  }
  return { shouldEscalate: false, reason: null, urgency: null };
}
