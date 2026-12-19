import { GoogleGenAI } from '@google/genai';
import {
  DEFAULT_POLICY,
  VEHICLE_VALUATION_CATALOG,
  detectEscalationTrigger,
  estimateLoanOffer,
  formatShortVnd,
  formatVnd,
} from './policy.js';

function getGeminiClient(settings) {
  const apiKey = (settings?.geminiApiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

async function callGeminiStructured({ settings, model, systemInstruction, input, schema }) {
  const client = getGeminiClient(settings);
  if (!client) return null;
  const chosenModel = model || settings?.geminiModel || 'gemini-4-hydrogen';

  const interaction = await client.interactions.create({
    model: chosenModel,
    system_instruction: systemInstruction,
    input,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema,
    },
  });

  const text = interaction.output_text;
  if (!text) return null;
  return { data: JSON.parse(text), engineMode: chosenModel };
}

// ============================================================
// Trình trích xuất thực thể Tiếng Việt cho chế độ chạy thử nhanh
// ============================================================
export function extractVietnameseEntities(text = '') {
  const clean = text.replace(/\s+/g, ' ').trim();
  const lower = clean.toLowerCase();

  // Số điện thoại VN (09x, 08x, 07x, 05x, 03x — cho phép dấu chấm/cách)
  const phoneMatch = clean.match(/(?:\+?84|0)[\s.-]?(?:3|5|7|8|9)(?:[\s.-]?\d){8}/);
  const phone = phoneMatch ? phoneMatch[0].replace(/[^\d]/g, '').replace(/^84/, '0') : '';

  // Biển số xe VN (51K-482.19, 29E2-914.55, 30H-12345, 61A-888.99...)
  const plateMatch = clean.match(/\b\d{2}[A-ZĐ]{1,2}\d?[\s-]?\d{3,5}(?:\.\d{2})?\b/i);
  const licensePlate = plateMatch ? plateMatch[0].toUpperCase().replace(/\s+/g, '-') : '';

  // Số tiền vay (180tr, 35 triệu, 1.2 tỷ, 22.000.000...)
  let amount = 0;
  const tyMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:tỷ|ty|tỉ)/);
  const trMatch = lower.match(/(\d+(?:[.,]\d+)?)\s*(?:triệu|trieu|tr|củ|cu)\b/);
  if (tyMatch) {
    amount = Math.round(parseFloat(tyMatch[1].replace(',', '.')) * 1_000_000_000);
  } else if (trMatch) {
    amount = Math.round(parseFloat(trMatch[1].replace(',', '.')) * 1_000_000);
  }

  // Năm sản xuất (2015..2026)
  const yearMatch = clean.match(/\b(201[4-9]|202[0-6])\b/);
  const vehicleYear = yearMatch ? Number(yearMatch[1]) : 2022;

  // Nhận diện dòng xe
  const matchedVehicle = VEHICLE_VALUATION_CATALOG.find((item) =>
    item.keywords.some((kw) => lower.includes(kw))
  );

  // Nhận diện tỉnh/thành
  const provinceMap = [
    ['TP.HCM', ['hcm', 'sài gòn', 'sai gon', 'tphcm', 'thủ đức', 'bình thạnh', 'tân bình', 'gò vấp', 'quận 7', 'q7', 'q1', 'q12', 'bình chánh', 'hóc môn']],
    ['Hà Nội', ['hà nội', 'ha noi', 'hn', 'cầu giấy', 'hà đông', 'thanh xuân', 'long biên', 'hoàng mai', 'đống đa', 'mỹ đình']],
    ['Bình Dương', ['bình dương', 'binh duong', 'thủ dầu một', 'dĩ an', 'thuận an', 'bến cát']],
    ['Đồng Nai', ['đồng nai', 'dong nai', 'biên hòa', 'long thành', 'nhơn trạch']],
    ['Đà Nẵng', ['đà nẵng', 'da nang', 'hải châu', 'sơn trà', 'thanh khê', 'liên chiểu']],
    ['Cần Thơ', ['cần thơ', 'can tho', 'ninh kiều', 'miền tây']],
    ['Hải Phòng', ['hải phòng', 'hai phong']],
    ['Bắc Ninh', ['bắc ninh', 'bac ninh', 'từ sơn']],
    ['Nghệ An', ['nghệ an', 'nghe an', 'tp vinh']],
    ['Khánh Hòa', ['khánh hòa', 'nha trang']],
  ];
  let province = '';
  for (const [provName, keys] of provinceMap) {
    if (keys.some((k) => lower.includes(k))) {
      province = provName;
      break;
    }
  }

  // Tình trạng cavet
  let cavetStatus = 'Chính chủ, gốc đủ';
  if (lower.includes('ngân hàng') || lower.includes('bank') || lower.includes('trả góp')) {
    cavetStatus = 'Đang thế chấp bank / cavet photo';
  } else if (lower.includes('không chính chủ') || lower.includes('ko chính chủ') || lower.includes('viết tay') || lower.includes('chưa sang tên')) {
    cavetStatus = 'Chưa sang tên / không chính chủ';
  }

  // Giờ hẹn / ngày hẹn
  const timeMatch = clean.match(/(\d{1,2}\s*(?:h|giờ|:)\s*\d{0,2}|sáng nay|chiều nay|sáng mai|chiều mai|hôm nay|ngày mai)/i);
  const appointmentHint = timeMatch ? timeMatch[0] : '';

  // Tên khách hàng (sau Khách/anh/chị/tên — hỗ trợ viết hoa đầu câu)
  let customerName = '';
  const nameMatch = clean.match(/(?:[Kk]hách|[Aa]nh|[Cc]hị|[Cc]hú|[Cc]ô|[Ee]m|[Hh]ọ tên|[Tt]ên)\s+([A-ZÀ-Ỹ][a-zà-ỹ]+(?:\s+[A-ZÀ-Ỹ][a-zà-ỹ]+){1,3})/);
  if (nameMatch) {
    customerName = nameMatch[1].trim();
  }

  const assetType = matchedVehicle?.type || (amount > 55_000_000 ? 'Ô tô' : lower.includes('ô tô') || lower.includes('o to') || lower.includes('xe hơi') ? 'Ô tô' : 'Xe máy');
  const vehicleModel = matchedVehicle
    ? `${matchedVehicle.label} ${vehicleYear}`
    : assetType === 'Ô tô'
    ? `Ô tô cá nhân ${vehicleYear}`
    : `Xe máy ${vehicleYear}`;

  return {
    customerName,
    phone,
    licensePlate,
    requestedAmount: amount,
    vehicleYear,
    assetType,
    vehicleModel,
    province,
    cavetStatus,
    appointmentHint,
  };
}

// ============================================================
// AGENT 1: SIGNAL — Quét đêm 50-60 hội nhóm ô tô & vay tiêu dùng
// ============================================================
const NIGHTLY_DISCOVERY_POOL = [
  {
    groupName: 'Hội Tài Xế GrabCar - BeCar - XanhSM Hà Nội',
    customerName: 'Trịnh Quang Huy',
    profileHandle: 'fb.com/quanghuy.driver.hn',
    province: 'Hà Nội',
    postExcerpt: 'Xe Hyundai Accent 2021 biển vàng chạy dịch vụ, cần xoay gấp 160tr cuối tuần lấy tiền sửa nhà, có chỗ nào cầm cavet không giữ xe ở Hà Đông ko các bác?',
  },
  {
    groupName: 'Chợ Xe Máy Cũ TP.HCM - Bình Dương - Đồng Nai',
    customerName: 'Nguyễn Ngọc Bảo Trâm',
    profileHandle: 'fb.com/baotram.govap',
    province: 'TP.HCM',
    postExcerpt: 'Em có chiếc Honda Lead 2023 đứng tên chính chủ ở Gò Vấp, cần vay nhanh 20 triệu trả góp 6-12 tháng trong ngày, vẫn giữ xe đi làm văn phòng ạ.',
  },
  {
    groupName: 'Hội Mazda 3 & CX-5 Vietnam Official',
    customerName: 'Hoàng Đức Mạnh',
    profileHandle: 'fb.com/ducmanh.cx5',
    province: 'Hải Phòng',
    postExcerpt: 'Anh em cho hỏi CX-5 2021 không nợ bank giờ thế chấp đăng ký xe vay lưu động khoảng 380-400tr bên nào thủ tục nhanh gọn bảo mật nhỉ?',
  },
  {
    groupName: 'Hội Xe Hợp Đồng Du Lịch 4-7-16 Chỗ Miền Tây',
    customerName: 'Phan Thanh Điền',
    profileHandle: 'fb.com/thanhdien.cantho',
    province: 'Cần Thơ',
    postExcerpt: 'Đang cần 240tr đặt cọc hợp đồng xe du lịch Tết, nhà có sẵn chiếc Innova 2020 cavet chính chủ tại Ninh Kiều, muốn vay theo đăng ký xe vẫn chạy tour bình thường.',
  },
  {
    groupName: 'Hội Honda SH 150i / 160i / SH Mode Club VN',
    customerName: 'Vũ Quốc Khánh',
    profileHandle: 'fb.com/khanh.sh160.bn',
    province: 'Bắc Ninh',
    postExcerpt: 'SH 160i 2024 biển 99 chính chủ vay cavet được tối đa bao nhiêu vậy mọi người? Mình cần khoảng 45tr giải ngân nhanh hôm nay.',
  },
  {
    groupName: 'Hội Vay Vốn Kinh Doanh Nhỏ & Tiểu Thương VN',
    customerName: 'Lê Thị Thu Hà',
    profileHandle: 'fb.com/thuha.tieuthuong',
    province: 'Đà Nẵng',
    postExcerpt: 'Chị nhập lô hàng cuối năm thiếu 90 triệu, có cavet xe Kia Morning 2021 chính chủ, muốn tìm bên uy tín vay chỉ giữ giấy tờ xe tại Đà Nẵng.',
  },
];

export function normalizeSocialPost(item = {}) {
  const text = String(item.postExcerpt || item.text || item.message || item.postText || item.body || '').trim();
  const userName =
    (typeof item.user === 'object' && item.user?.name) ||
    (typeof item.author === 'object' && item.author?.name) ||
    item.customerName ||
    item.authorName ||
    '';
  const groupName = String(
    item.groupName || item.groupTitle || item.facebookUrl || item.source || 'Hội Nhóm Ô Tô & Vay Tiêu Dùng'
  ).trim();
  const postUrl = String(item.postUrl || item.url || item.topLevelUrl || item.link || '').trim();
  const profileHandle =
    item.profileHandle ||
    (typeof item.user === 'object' && item.user?.profileUrl) ||
    postUrl ||
    '';
  const province = String(item.province || '').trim();
  return { groupName, customerName: String(userName).trim(), profileHandle, postUrl, province, postExcerpt: text };
}

const LOAN_INTENT_RE = /(vay|cầm\s*(đồ|cavet|cà\s*vẹt|đăng\s*ký|giấy)|cavet|cà\s*vẹt|đăng\s*ký\s*xe|xoay\s*vốn|cần\s*vốn|cần\s*tiền|mượn\s*tạm|giải\s*ngân|không\s*giữ\s*xe|thế\s*chấp|tài\s*chính|hỗ\s*trợ\s*vốn|đáo\s*hạn)/i;

export function hasLoanIntent(text = '') {
  return LOAN_INTENT_RE.test(String(text || ''));
}

export async function agent1AnalyzeSignalPosts({ rawPosts = [], groups = [], settings = DEFAULT_POLICY, strictIntentFilter = false }) {
  const activeCount = groups.filter((g) => g.active).length || 56;
  const normalized = (rawPosts || []).map(normalizeSocialPost).filter((p) => p.postExcerpt.length >= 10);
  if (!normalized.length) {
    return { leads: [], scannedGroupsCount: activeCount, skippedNoise: (rawPosts || []).length, engineMode: 'empty-input' };
  }

  const chosenBatch = strictIntentFilter
    ? normalized.filter((p) => hasLoanIntent(p.postExcerpt))
    : normalized;
  const skippedNoise = normalized.length - chosenBatch.length;

  if (!chosenBatch.length) {
    return { leads: [], scannedGroupsCount: activeCount, skippedNoise, engineMode: 'intent-filter' };
  }

  // Thử gọi Gemini API nếu người dùng đã nhập GEMINI_API_KEY
  try {
    const geminiResult = await callGeminiStructured({
      settings,
      model: settings?.geminiFastModel || 'gemini-3.5-flash-lite',
      systemInstruction: `Bạn là Agent Tìm Khách (Signal) chuyên tìm KHM vay bằng cavet xe máy (3–50 triệu) và cavet ô tô (50 triệu–2 tỷ), chỉ giữ cavet không giữ xe, cho thương hiệu ${settings?.brandName || 'CavetAI Finance'}.
Hãy lọc bỏ các bài bán xe/quảng cáo/cho vay/spam không phải khách hàng hỏi vay thật, chấm điểm tín hiệu mua hàng (0-100), trích xuất thông tin xe & nhu cầu vay, giữ nguyên postUrl nếu có, và soạn tin nhắn chào tự nhiên, lịch sự, có lời kêu gọi để lại SĐT/Zalo.`,
      input: JSON.stringify({ posts: chosenBatch.slice(0, 20) }),
      schema: {
        type: 'object',
        properties: {
          leads: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                groupName: { type: 'string' },
                customerName: { type: 'string' },
                province: { type: 'string' },
                assetType: { type: 'string' },
                vehicleModel: { type: 'string' },
                vehicleYear: { type: 'integer' },
                requestedAmount: { type: 'number' },
                signalScore: { type: 'integer' },
                intentTags: { type: 'array', items: { type: 'string' } },
                postExcerpt: { type: 'string' },
                postUrl: { type: 'string' },
                draftGreeting: { type: 'string' },
              },
              required: ['customerName', 'assetType', 'vehicleModel', 'requestedAmount', 'signalScore', 'draftGreeting'],
            },
          },
        },
        required: ['leads'],
      },
    });
    if (geminiResult?.data?.leads?.length) {
      return {
        leads: geminiResult.data.leads,
        scannedGroupsCount: activeCount,
        skippedNoise,
        engineMode: geminiResult.engineMode,
      };
    }
  } catch (err) {
    console.warn('[Agent 1] Fallback sang Smart Engine:', err.message);
  }

  // Smart Vietnamese Domain Engine Fallback
  const leads = chosenBatch.slice(0, 20).map((post) => {
    const text = post.postExcerpt || '';
    const ent = extractVietnameseEntities(text);
    const offer = estimateLoanOffer({
      vehicleName: ent.vehicleModel,
      year: ent.vehicleYear,
      requestedAmount: ent.requestedAmount,
      assetType: ent.assetType,
      policy: settings,
    });
    const isCar = offer.assetType === 'Ô tô';
    const customerName = post.customerName || ent.customerName || 'Khách tiềm năng hội nhóm';
    const province = post.province || ent.province || 'Chưa rõ';
    const requested = ent.requestedAmount || offer.recommendedAmount;

    let score = 70;
    if (ent.requestedAmount > 0) score += 8;
    if (text.toLowerCase().includes('chính chủ')) score += 7;
    if (text.toLowerCase().includes('gấp') || text.toLowerCase().includes('hôm nay') || text.toLowerCase().includes('trong ngày')) score += 6;
    if (text.toLowerCase().includes('không giữ xe') || text.toLowerCase().includes('vẫn chạy') || text.toLowerCase().includes('vẫn giữ xe')) score += 5;
    score = Math.min(98, score);

    const intentTags = [
      isCar ? 'Cavet Ô tô' : 'Cavet Xe máy',
      text.toLowerCase().includes('chính chủ') ? 'Chính chủ' : 'Cần xác minh cavet',
      text.toLowerCase().includes('gấp') || text.toLowerCase().includes('hôm nay') ? 'Nhu cầu gấp' : 'Tiềm năng cao',
    ];

    const greeting = `Chào anh/chị ${customerName.split(' ').slice(-1)[0]}, với dòng ${offer.vehicleLabel} tại ${province}, bên em (${settings?.brandName || 'CavetAI Finance'}) hỗ trợ vay theo cavet hạn mức tối đa tới ${formatShortVnd(offer.maxApproved)}, giải ngân nhanh trong ${offer.disbursementTime}. Bên em chỉ giữ đăng ký gốc (cấp giấy lưu hành hợp lệ) nên anh/chị vẫn sử dụng xe đi lại/chạy dịch vụ bình thường. Anh/chị nhắn em SĐT Zalo để em gửi bảng tính gói ${formatShortVnd(requested)} minh bạch nhé!`;

    return {
      groupName: post.groupName || 'Hội Nhóm Ô Tô & Vay Tiêu Dùng',
      customerName,
      profileHandle: post.profileHandle || '',
      postUrl: post.postUrl || '',
      province,
      assetType: isCar ? 'Cavet Ô tô' : 'Cavet Xe máy',
      vehicleModel: offer.vehicleLabel,
      vehicleYear: offer.year,
      requestedAmount: requested,
      signalScore: score,
      intentTags,
      postExcerpt: text,
      draftGreeting: greeting,
    };
  });

  return { leads, scannedGroupsCount: activeCount, skippedNoise, engineMode: 'keyword-filter' };
}

// ============================================================
// AGENT 2: GIÁM ĐỐC CHỐT ĐƠN AI — Trực Fanpage & Website 24/7
// ============================================================
export async function agent2CloserReply({ session, userMessage, settings = DEFAULT_POLICY }) {
  const ent = extractVietnameseEntities(userMessage);
  const escalation = detectEscalationTrigger(userMessage);

  const mergedPhone = ent.phone || session.phone || '';
  const mergedVehicle = ent.vehicleModel && !ent.vehicleModel.startsWith('Xe máy 2022')
    ? ent.vehicleModel
    : session.vehicleModel || ent.vehicleModel || '';
  const mergedAmount = ent.requestedAmount || session.requestedAmount || 0;
  const mergedBranch = ent.province || session.branch || '';
  const mergedAppointment = ent.appointmentHint || session.appointmentTime || '';

  const offer = estimateLoanOffer({
    vehicleName: mergedVehicle,
    year: ent.vehicleYear,
    requestedAmount: mergedAmount,
    assetType: ent.assetType,
    policy: settings,
  });

  // Thử gọi Gemini API nếu có key
  try {
    const historyText = (session.messages || [])
      .slice(-8)
      .map((m) => `${m.role === 'customer' ? 'Khách' : 'Cố vấn AI'}: ${m.text}`)
      .join('\n');

    const geminiResult = await callGeminiStructured({
      settings,
      systemInstruction: `Bạn là "Giám đốc Chốt Đơn AI" của ${settings?.brandName || 'CavetAI Finance'}, trực Fanpage & Website 24/7 cho dịch vụ vay bằng cavet xe máy (3–50tr) và cavet ô tô (50tr–2 tỷ), CHỈ GIỮ CAVET KHÔNG GIỮ XE.
Phong cách: Tư vấn tận tâm, chuyên nghiệp như cố vấn dịch vụ ô tô/tài chính giàu kinh nghiệm, minh bạch, ngắn gọn (2-4 câu).
Mục tiêu bắt buộc theo thứ tự:
1. Nếu khách hỏi câu khó (xe đang thế chấp ngân hàng/cavet photo, xe không chính chủ/mất cavet, nợ xấu CIC nhóm 3-5, vay >500tr thương lượng lãi đặc biệt, khiếu nại/đòi gặp quản lý): ĐẶT shouldEscalate=true, trấn an khách và báo đã chuyển chuyên viên thật gọi lại ngay (xin SĐT nếu chưa có).
2. Nếu khách đủ điều kiện chuẩn: Báo khung hạn mức định giá sơ bộ (không giữ xe, giải ngân ${offer.disbursementTime}), xin SỐ ĐIỆN THOẠI và HẸN NGÀY GIỜ ĐƯA XE + CAVET GỐC tới chi nhánh gần nhất.
Định giá tham khảo cho xe hiện tại: ${offer.vehicleLabel}, giá trị thị trường ~${formatShortVnd(offer.marketValuation)}, tối đa ~${formatShortVnd(offer.maxApproved)}, trả góp dự kiến 12 tháng ~${formatVnd(offer.estimatedMonthly)}/tháng.`,
      input: `Lịch sử hội thoại:\n${historyText}\n\nTin nhắn mới của khách: "${userMessage}"\nThông tin đã có: SĐT=${mergedPhone || 'chưa có'}, Xe=${mergedVehicle || 'chưa rõ'}, Số tiền=${mergedAmount || 'chưa rõ'}, Lịch hẹn=${mergedAppointment || 'chưa có'}, Khu vực=${mergedBranch || 'chưa rõ'}.`,
      schema: {
        type: 'object',
        properties: {
          reply: { type: 'string' },
          shouldEscalate: { type: 'boolean' },
          escalationReason: { type: 'string' },
          extractedPhone: { type: 'string' },
          extractedVehicle: { type: 'string' },
          extractedAmount: { type: 'number' },
          extractedAppointment: { type: 'string' },
          extractedBranch: { type: 'string' },
          bookingConfirmed: { type: 'boolean' },
        },
        required: ['reply', 'shouldEscalate', 'bookingConfirmed'],
      },
    });

    if (geminiResult?.data?.reply) {
      const d = geminiResult.data;
      const finalEscalate = Boolean(d.shouldEscalate || escalation.shouldEscalate);
      return {
        reply: d.reply,
        shouldEscalate: finalEscalate,
        escalationReason: d.escalationReason || escalation.reason || '',
        escalationUrgency: escalation.urgency || (finalEscalate ? 'CAO' : ''),
        phone: d.extractedPhone || mergedPhone,
        vehicleModel: d.extractedVehicle || mergedVehicle,
        requestedAmount: d.extractedAmount || mergedAmount,
        appointmentTime: d.extractedAppointment || mergedAppointment,
        branch: d.extractedBranch || mergedBranch,
        bookingConfirmed: Boolean(d.bookingConfirmed),
        engineMode: geminiResult.engineMode,
      };
    }
  } catch (err) {
    console.warn('[Agent 2] Fallback sang Smart Engine:', err.message);
  }

  // Smart Domain Fallback
  if (escalation.shouldEscalate) {
    const phoneNote = mergedPhone
      ? `Chuyên viên Thẩm định cao cấp của bên em sẽ gọi trực tiếp vào số ${mergedPhone} trong 5 phút tới để tư vấn phương án tối ưu nhất cho anh/chị ạ!`
      : `Anh/chị cho em xin SỐ ĐIỆN THOẠI ngay tại đây để Chuyên viên Thẩm định cao cấp gọi lại trực tiếp trong 5 phút và hỗ trợ riêng trường hợp này nhé!`;

    return {
      reply: `Dạ cảm ơn anh/chị đã chia sẻ rõ tình trạng xe. Trường hợp này (${escalation.reason.split('—')[0].trim()}) cần chuyên viên pháp lý & thẩm định trực tiếp kiểm tra để đưa ra phương án có lợi nhất cho mình. Em đã bật chế độ ưu tiên chuyển người thật ngay — ${phoneNote}`,
      shouldEscalate: true,
      escalationReason: escalation.reason,
      escalationUrgency: escalation.urgency,
      phone: mergedPhone,
      vehicleModel: mergedVehicle,
      requestedAmount: mergedAmount,
      appointmentTime: 'Chờ cố vấn gọi lại',
      branch: mergedBranch || 'Chi nhánh gần nhất',
      bookingConfirmed: false,
      engineMode: 'smart-sim',
    };
  }

  // Đã có cả SĐT và giờ hẹn -> Chốt lịch hẹn đưa xe!
  if (mergedPhone && mergedAppointment) {
    const area = mergedBranch || 'chi nhánh gần nhất';
    const docs = offer.documentsRequired.join(' + ');
    return {
      reply: `Dạ tuyệt vời anh/chị! Em đã chốt lịch hẹn đưa xe lúc ${mergedAppointment} tại khu vực ${area} cho SĐT ${mergedPhone} (gói dự kiến ${formatShortVnd(mergedAmount || offer.recommendedAmount)} theo cavet ${offer.vehicleLabel}). Anh/chị mang theo ${docs} để cố vấn đối chiếu số khung số máy trong ${offer.disbursementTime}, giải ngân ngay và anh/chị vẫn chạy xe về bình thường ạ!`,
      shouldEscalate: false,
      escalationReason: '',
      escalationUrgency: '',
      phone: mergedPhone,
      vehicleModel: mergedVehicle || offer.vehicleLabel,
      requestedAmount: mergedAmount || offer.recommendedAmount,
      appointmentTime: mergedAppointment,
      branch: area,
      bookingConfirmed: true,
      engineMode: 'smart-sim',
    };
  }

  // Đã có SĐT nhưng chưa hẹn giờ đưa xe
  if (mergedPhone && !mergedAppointment) {
    return {
      reply: `Dạ em đã ghi nhận SĐT ${mergedPhone} của anh/chị rồi ạ! Với ${offer.vehicleLabel}, bên em hỗ trợ vay khoảng ${formatShortVnd(mergedAmount || offer.recommendedAmount)} (tối đa ${formatShortVnd(offer.maxApproved)}), chỉ giữ cavet không giữ xe, trả góp 12 tháng dự kiến ~${formatVnd(offer.estimatedMonthly)}/tháng. Anh/chị đang ở quận/tỉnh nào và tiện khung giờ nào hôm nay hoặc ngày mai chạy xe qua chi nhánh 15 phút để em đặt lịch ưu tiên luôn ạ?`,
      shouldEscalate: false,
      escalationReason: '',
      escalationUrgency: '',
      phone: mergedPhone,
      vehicleModel: mergedVehicle || offer.vehicleLabel,
      requestedAmount: mergedAmount || offer.recommendedAmount,
      appointmentTime: mergedAppointment,
      branch: mergedBranch,
      bookingConfirmed: false,
      engineMode: 'smart-sim',
    };
  }

  // Chưa có SĐT -> Tư vấn như cố vấn dịch vụ + xin SĐT & hẹn đưa xe
  return {
    reply: `Chào anh/chị! Với dòng ${offer.vehicleLabel}, bên em định giá thị trường khoảng ${formatShortVnd(offer.marketValuation)} và có thể hỗ trợ hạn mức tới ${formatShortVnd(offer.maxApproved)} (chỉ giữ cavet gốc, cấp giấy đi đường hợp lệ nên anh/chị vẫn đi xe bình thường, giải ngân ${offer.disbursementTime}). Với gói dự kiến ${formatShortVnd(mergedAmount || offer.recommendedAmount)} / 12 tháng, khoản đóng tham khảo khoảng ${formatVnd(offer.estimatedMonthly)}/tháng. Anh/chị cho em xin SỐ ĐIỆN THOẠI và khu vực đang ở để em giữ suất duyệt nhanh + hẹn giờ đưa xe gần nhất nhé!`,
    shouldEscalate: false,
    escalationReason: '',
    escalationUrgency: '',
    phone: mergedPhone,
    vehicleModel: mergedVehicle || offer.vehicleLabel,
    requestedAmount: mergedAmount || offer.recommendedAmount,
    appointmentTime: mergedAppointment,
    branch: mergedBranch,
    bookingConfirmed: false,
    engineMode: 'smart-sim',
  };
}

// ============================================================
// AGENT 3: AGENT TƯ VẤN (HITL) — Soạn / Sửa phương án chờ Cố vấn bấm duyệt
// ============================================================
export async function agent3DraftOrReviseProposal({ lead, revisionNote = '', currentDraft = '', termMonths = 12, settings = DEFAULT_POLICY }) {
  const offer = estimateLoanOffer({
    vehicleName: lead.vehicleModel || lead.assetSummary,
    year: lead.vehicleYear || 2022,
    requestedAmount: lead.proposedAmount || lead.requestedAmount,
    assetType: lead.assetType,
    termMonths,
    policy: settings,
  });

  try {
    const geminiResult = await callGeminiStructured({
      settings,
      systemInstruction: `Bạn là Agent Tư Vấn tài chính chuyên nghiệp của ${settings?.brandName || 'CavetAI Finance'}.
Hãy soạn hoặc chỉnh sửa tin nhắn tư vấn vay cavet xe cá nhân hóa để Cố vấn con người xem và bấm DUYỆT trước khi gửi khách.
Minh bạch, không hứa hão, nhấn mạnh chỉ giữ cavet không giữ xe, thủ tục nhanh gọn, rõ ràng khoản trả góp dự kiến.`,
      input: JSON.stringify({
        customerName: lead.customerName,
        province: lead.province || 'Khu vực khách hàng',
        vehicle: offer.vehicleLabel,
        marketValuation: formatShortVnd(offer.marketValuation),
        proposedAmount: formatShortVnd(offer.recommendedAmount),
        termMonths: offer.termMonths,
        estimatedMonthly: formatVnd(offer.estimatedMonthly),
        currentDraft,
        advisorRevisionNote: revisionNote || 'Soạn mới phương án tư vấn sắc nét, dễ chốt lịch hẹn.',
      }),
      schema: {
        type: 'object',
        properties: {
          draftMessage: { type: 'string' },
        },
        required: ['draftMessage'],
      },
    });
    if (geminiResult?.data?.draftMessage) {
      return {
        offer,
        draftMessage: geminiResult.data.draftMessage,
        engineMode: geminiResult.engineMode,
      };
    }
  } catch (err) {
    console.warn('[Agent 3] Fallback sang Smart Engine:', err.message);
  }

  const firstName = (lead.customerName || 'anh/chị').split(' ').slice(-1)[0];
  let extraClause = '';
  if (revisionNote) {
    extraClause = ` Đặc biệt theo yêu cầu của mình (${revisionNote}), bên em đã cập nhật trực tiếp vào bảng tính để anh/chị dễ cân đối nhất.`;
  }

  const draftMessage = `Chào anh/chị ${firstName}, em gửi phương án vay theo cavet ${offer.vehicleLabel} (định giá thị trường ~${formatShortVnd(offer.marketValuation)}):
• Hạn mức đề xuất: ${formatShortVnd(offer.recommendedAmount)} (chỉ giữ cavet gốc, anh/chị vẫn sử dụng xe bình thường)
• Kỳ hạn ${offer.termMonths} tháng — Trả góp dự kiến khoảng ${formatVnd(offer.estimatedMonthly)}/tháng
• Thời gian giải ngân: ${offer.disbursementTime} sau khi đối chiếu xe & giấy tờ gốc (${offer.documentsRequired.join(', ')}).${extraClause}
Anh/chị xem bảng tính trên, nếu phù hợp nhắn em khung giờ tiện ghé điểm giao dịch hoặc đặt thẩm định tận nơi nhé!`;

  return { offer, draftMessage, engineMode: 'smart-sim' };
}

// ============================================================
// AGENT 4: AGENT TIẾP NHẬN — Đọc tin nhắn nhóm Zalo & tự nhập hồ sơ CRM
// ============================================================
export async function agent4ParseZaloIntake({ rawMessage, advisorName = 'Cố vấn hiện trường', groupName = 'Zalo Tiếp Nhận Hồ Sơ', settings = DEFAULT_POLICY }) {
  try {
    const geminiResult = await callGeminiStructured({
      settings,
      systemInstruction: `Bạn là Agent Tiếp Nhận Hồ Sơ tự động ngồi trong nhóm Zalo nội bộ của công ty cho vay bằng cavet xe.
Nhiệm vụ: Đọc tin nhắn rời rạc / ghi chú nhanh của cố vấn gửi vào nhóm Zalo và bóc tách CHÍNH XÁC thành hồ sơ CRM có cấu trúc để nhân viên không phải ghi sổ rồi gõ lại.
Trả về JSON đầy đủ. Nếu trường nào bị thiếu trong tin nhắn, ghi rõ vào mảng missingFields để báo cố vấn bổ sung ngay trong nhóm Zalo.`,
      input: `Nhóm Zalo: ${groupName}\nCố vấn gửi: ${advisorName}\nNội dung tin nhắn:\n"""${rawMessage}"""`,
      schema: {
        type: 'object',
        properties: {
          customerName: { type: 'string' },
          phone: { type: 'string' },
          province: { type: 'string' },
          assetType: { type: 'string' },
          vehicleModel: { type: 'string' },
          licensePlate: { type: 'string' },
          cavetStatus: { type: 'string' },
          loanAmount: { type: 'number' },
          status: { type: 'string' },
          aiNotes: { type: 'string' },
          missingFields: { type: 'array', items: { type: 'string' } },
        },
        required: ['customerName', 'phone', 'assetType', 'vehicleModel', 'loanAmount', 'status'],
      },
    });
    if (geminiResult?.data?.customerName) {
      return { parsed: geminiResult.data, engineMode: geminiResult.engineMode };
    }
  } catch (err) {
    console.warn('[Agent 4] Fallback sang Smart Engine:', err.message);
  }

  const ent = extractVietnameseEntities(rawMessage);
  const lower = rawMessage.toLowerCase();

  let status = 'Mới tiếp nhận';
  if (lower.includes('đã giải ngân') || lower.includes('đã ck') || lower.includes('nhận tiền')) {
    status = 'Đã giải ngân';
  } else if (lower.includes('chờ ký') || lower.includes('ký hđ') || lower.includes('ký hợp đồng')) {
    status = 'Chờ ký hợp đồng';
  } else if (lower.includes('thẩm định') || lower.includes('đang kiểm tra') || lower.includes('đã xem xe')) {
    status = 'Đang thẩm định';
  }

  const missingFields = [];
  if (!ent.customerName) missingFields.push('Họ tên đầy đủ khách hàng');
  if (!ent.phone) missingFields.push('Số điện thoại liên hệ');
  if (!ent.licensePlate) missingFields.push('Biển số xe');
  if (!ent.requestedAmount) missingFields.push('Số tiền đề xuất giải ngân');

  const parsed = {
    customerName: ent.customerName || 'Khách hàng mới (từ Zalo)',
    phone: ent.phone || 'Chưa bổ sung SĐT',
    province: ent.province || 'TP.HCM',
    assetType: ent.assetType,
    vehicleModel: ent.vehicleModel,
    licensePlate: ent.licensePlate || 'Chờ cập nhật biển số',
    cavetStatus: ent.cavetStatus,
    loanAmount: ent.requestedAmount || (ent.assetType === 'Ô tô' ? 150_000_000 : 20_000_000),
    status,
    aiNotes: missingFields.length > 0
      ? `Bóc tách tự động từ nhóm Zalo (${advisorName}). Cần bổ sung: ${missingFields.join(', ')}.`
      : `Bóc tách hoàn chỉnh 100% từ nhóm Zalo (${advisorName}), không cần nhập tay.`,
    missingFields,
  };

  return { parsed, engineMode: 'smart-sim' };
}

// ============================================================
// AGENT 4 VISION OCR — Đọc ảnh chụp Cavet xe máy/ô tô & CCCD tự động
// ============================================================
export async function agent4OcrCavetImage({
  imageBase64 = '',
  mimeType = 'image/jpeg',
  fileName = 'cavet.jpg',
  advisorNote = '',
  advisorName = 'Cố vấn hiện trường',
  groupName = 'Zalo / Telegram OCR Cavet',
  settings = DEFAULT_POLICY,
  catalog = VEHICLE_VALUATION_CATALOG,
}) {
  const cleanBase64 = String(imageBase64 || '').replace(/^data:[^;]+;base64,/, '').trim();

  if (cleanBase64) {
    try {
      const geminiResult = await callGeminiStructured({
        settings,
        model: settings?.geminiModel || 'gemini-4-hydrogen',
        systemInstruction: `Bạn là chuyên gia OCR giấy tờ đăng ký xe (Cavet xe máy / Cavet ô tô) và CCCD tại Việt Nam cho ${settings?.brandName || 'CavetAI Finance'}.
Hãy đọc CHÍNH XÁC thông tin trên ảnh giấy chứng nhận đăng ký xe (Họ tên chủ xe, Địa chỉ/Tỉnh thành, Nhãn hiệu & Số loại xe, Biển số đăng ký, Số khung, Số máy, Năm sản xuất/đăng ký lần đầu, Màu sơn, Loại xe Máy/Ô tô) kết hợp ghi chú của cố vấn (SĐT, số tiền cần vay, trạng thái).
Không bịa đặt thông tin không đọc được; nếu trường nào mờ hoặc thiếu thì liệt kê vào missingFields.`,
        input: [
          {
            type: 'image',
            mime_type: mimeType || 'image/jpeg',
            data: cleanBase64,
          },
          {
            type: 'text',
            text: `Ghi chú đính kèm của cố vấn ${advisorName} (${groupName}): "${advisorNote || 'Không có ghi chú thêm'}". Hãy trích xuất đầy đủ hồ sơ cavet ra JSON.`,
          },
        ],
        schema: {
          type: 'object',
          properties: {
            customerName: { type: 'string' },
            phone: { type: 'string' },
            province: { type: 'string' },
            assetType: { type: 'string' },
            vehicleModel: { type: 'string' },
            vehicleYear: { type: 'integer' },
            licensePlate: { type: 'string' },
            chassisNumber: { type: 'string' },
            engineNumber: { type: 'string' },
            color: { type: 'string' },
            cavetStatus: { type: 'string' },
            loanAmount: { type: 'number' },
            status: { type: 'string' },
            confidenceScore: { type: 'integer' },
            aiNotes: { type: 'string' },
            missingFields: { type: 'array', items: { type: 'string' } },
          },
          required: ['customerName', 'assetType', 'vehicleModel', 'licensePlate', 'loanAmount', 'status'],
        },
      });

      if (geminiResult?.data?.customerName) {
        return { parsed: geminiResult.data, engineMode: `${geminiResult.engineMode} (Vision OCR)` };
      }
    } catch (err) {
      console.warn('[Agent 4 Vision OCR] Fallback sang Smart OCR Simulator:', err.message);
    }
  }

  // Fallback mô phỏng OCR thông minh khi chưa cấu hình GEMINI_API_KEY
  const combinedHint = `${fileName} ${advisorNote}`;
  const ent = extractVietnameseEntities(combinedHint);
  const offer = estimateLoanOffer({
    vehicleName: ent.vehicleModel,
    year: ent.vehicleYear,
    requestedAmount: ent.requestedAmount,
    assetType: ent.assetType,
    policy: settings,
    catalog,
  });

  const isCar = offer.assetType === 'Ô tô';
  const parsed = {
    customerName: ent.customerName || 'Nguyễn Quốc Tuấn (OCR Ảnh Cavet)',
    phone: ent.phone || 'Chờ bổ sung SĐT',
    province: ent.province || 'TP.HCM',
    assetType: offer.assetType,
    vehicleModel: ent.vehicleModel || (isCar ? 'Toyota Vios G 2022' : 'Honda SH 150i 2022'),
    vehicleYear: ent.vehicleYear || 2022,
    licensePlate: ent.licensePlate || (isCar ? '51K-618.42' : '59P2-745.18'),
    chassisNumber: isCar ? 'RL4BT9F39N4028814' : 'RLHKF4205NY109248',
    engineNumber: isCar ? '2NRX884120' : 'KF42E0189421',
    color: isCar ? 'Trắng ngọc trai' : 'Đen nhám',
    cavetStatus: ent.cavetStatus || 'Chính chủ, ảnh cavet gốc rõ nét',
    loanAmount: ent.requestedAmount || offer.recommendedAmount,
    status: advisorNote.toLowerCase().includes('giải ngân') ? 'Đã giải ngân' : 'Đang thẩm định',
    confidenceScore: 93,
    missingFields: ent.phone ? [] : ['Số điện thoại khách hàng (chụp kèm hoặc gõ thêm)'],
    aiNotes: `OCR Ảnh "${fileName}" (Chế độ mô phỏng — gắn GEMINI_API_KEY để bật Gemini 4 Vision đọc ảnh cavet thật). Định giá sơ bộ ~${formatShortVnd(offer.marketValuation)}, tối đa ${formatShortVnd(offer.maxApproved)}.`,
  };

  return { parsed, engineMode: 'smart-ocr-sim' };
}

// ============================================================
// AGENT 5: AGENT CHĂM SÓC KHÁCH — Soạn tin Zalo hỏi thăm sau giải ngân
// ============================================================
export async function agent5GenerateCareMessage({ dossier, milestone = 'D+1 Hỏi thăm sau giải ngân', customGoal = '', settings = DEFAULT_POLICY }) {
  try {
    const geminiResult = await callGeminiStructured({
      settings,
      systemInstruction: `Bạn là Agent Chăm Sóc Khách Hàng qua Zalo của ${settings?.brandName || 'CavetAI Finance'}.
Hãy soạn tin nhắn Zalo ấm áp, chân thành, ngắn gọn (2-3 câu), đúng ngữ cảnh mốc chăm sóc sau giải ngân vay cavet xe. Tuyệt đối không dùng lời lẽ cứng nhắc hay gây áp lực.`,
      input: JSON.stringify({
        customerName: dossier.customerName,
        vehicleModel: dossier.vehicleModel,
        loanAmount: formatShortVnd(dossier.loanAmount),
        milestone,
        customGoal,
      }),
      schema: {
        type: 'object',
        properties: {
          message: { type: 'string' },
        },
        required: ['message'],
      },
    });
    if (geminiResult?.data?.message) {
      return { message: geminiResult.data.message, engineMode: geminiResult.engineMode };
    }
  } catch (err) {
    console.warn('[Agent 5] Fallback sang Smart Engine:', err.message);
  }

  const firstName = (dossier.customerName || 'anh/chị').split(' ').slice(-1)[0];
  let message = '';

  if (milestone.includes('D+1')) {
    message = `Chào anh/chị ${firstName}, em là Trợ lý CSKH ${settings?.brandName || 'CavetAI Finance'}. Em nhắn hỏi thăm sau khi anh/chị nhận giải ngân ${formatShortVnd(dossier.loanAmount)} gói cavet ${dossier.vehicleModel} — thủ tục và giấy lưu hành hôm qua có điểm nào cần bên em hỗ trợ thêm không ạ? Chúc anh/chị công việc thật thuận lợi nhé!`;
  } else if (milestone.includes('T-3')) {
    message = `Chào anh/chị ${firstName}, em nhắc nhẹ lịch thanh toán kỳ tới cho hợp đồng cavet ${dossier.vehicleModel} sau 3 ngày nữa để mình chủ động sắp xếp, giữ lịch sử tín dụng tốt nhận ưu đãi giảm phí kỳ sau ạ. Cần hỗ trợ chuyển khoản nhanh cứ nhắn em nhé!`;
  } else if (milestone.includes('D+30') || milestone.includes('giới thiệu')) {
    message = `Chào anh/chị ${firstName}, cảm ơn anh/chị đã tin tưởng đồng hành cùng ${settings?.brandName || 'CavetAI Finance'}! Nếu anh/chị có bạn bè hoặc anh em chủ xe cần xoay vốn nhanh theo cavet (không giữ xe), giới thiệu giúp em để nhận ngay quà cảm ơn 500.000đ – 2.000.000đ tiền mặt sau khi giải ngân nhé!`;
  } else {
    message = `Chào anh/chị ${firstName}, bên em hỏi thăm tình hình sử dụng xe ${dossier.vehicleModel} và công việc gần đây của mình ạ. ${customGoal || 'Nếu anh/chị cần nâng hạn mức hoặc hỗ trợ thêm giấy tờ liên quan đến hợp đồng cavet, cứ nhắn trực tiếp Zalo này em xử lý ưu tiên ngay nhé!'}`;
  }

  return { message, engineMode: 'smart-sim' };
}

// ============================================================
// AGENT 6: AGENT CỘNG ĐỒNG — Kết nối thợ/mê xe nhiều tỉnh & Phân tích tin đối thủ
// ============================================================
export async function agent6CommunityAndIntel({ mode = 'outreach', payload = {}, settings = DEFAULT_POLICY }) {
  if (mode === 'intel') {
    const rawReport = payload.rawReport || '';
    try {
      const geminiResult = await callGeminiStructured({
        settings,
        systemInstruction: `Bạn là Agent Tình Báo Thị Trường & Cộng Đồng cho doanh nghiệp cho vay cavet xe máy/ô tô.
Từ thông tin thu thập trong nhóm cộng đồng thợ xe/chủ xe, hãy trích xuất tên đối thủ, khu vực, chính sách đối thủ đang chạy, điểm yếu của đối thủ và đề xuất chiến lược phản đòn thực tế ngay trong tuần.`,
        input: rawReport,
        schema: {
          type: 'object',
          properties: {
            competitor: { type: 'string' },
            segment: { type: 'string' },
            province: { type: 'string' },
            detail: { type: 'string' },
            counterStrategy: { type: 'string' },
            priority: { type: 'string' },
          },
          required: ['competitor', 'province', 'detail', 'counterStrategy', 'priority'],
        },
      });
      if (geminiResult?.data?.competitor) {
        return { result: geminiResult.data, engineMode: geminiResult.engineMode };
      }
    } catch (err) {
      console.warn('[Agent 6 Intel] Fallback sang Smart Engine:', err.message);
    }

    const ent = extractVietnameseEntities(rawReport);
    const lower = rawReport.toLowerCase();
    const isUrgent = lower.includes('giảm lãi') || lower.includes('hoa hồng') || lower.includes('khuyến mãi') || lower.includes('gps') || lower.includes('miễn phí');
    return {
      result: {
        competitor: payload.competitor || 'Đối thủ thị trường (Từ nhóm cộng đồng)',
        segment: payload.segment || 'Đối thủ cho vay cavet khu vực',
        province: payload.province || ent.province || 'Đa tỉnh thành',
        detail: rawReport,
        counterStrategy: lower.includes('gps')
          ? 'Truyền thông mạnh ưu thế KHÔNG lắp định vị GPS xâm lấn xe, giữ riêng tư tuyệt đối cho chủ xe và duyệt hồ sơ nhanh hơn 50%.'
          : lower.includes('hoa hồng') || lower.includes('ctv')
          ? 'Kích hoạt gói thưởng bậc thang cho đối tác Gara/Thợ xe giới thiệu từ 2 hồ sơ/tháng và chi trả hoa hồng ngay trong ngày giải ngân.'
          : 'Tối ưu tốc độ thẩm định tận nơi 30–90 phút và công khai bảng tính minh bạch ngay từ tin nhắn đầu tiên để chiếm ưu thế niềm tin.',
        priority: isUrgent ? 'Cao' : 'Trung bình',
      },
      engineMode: 'smart-sim',
    };
  }

  // Mode: outreach (soạn lời kết bạn & mời thợ xe / người mê xe vào nhóm Vay tiền cộng đồng)
  const { name = 'anh/chị', role = 'Thợ sửa xe / Chủ gara', province = 'Bình Dương', channel = 'Nhóm Zalo Cộng Đồng Chủ Xe & Vốn' } = payload;
  try {
    const geminiResult = await callGeminiStructured({
      settings,
      systemInstruction: `Bạn là Agent Cộng Đồng xây dựng mạng lưới thợ sửa xe, chủ gara, người mê xe nhiều tỉnh thành cho ${settings?.brandName || 'CavetAI Finance'}.
Hãy soạn lời mời kết bạn & mời vào nhóm Cộng đồng Chủ Xe / Vay Vốn tự nhiên, tôn trọng nghề nghiệp, nêu rõ giá trị đôi bên (giúp khách của gara có vốn sửa xe/xoay vòng + cơ chế cảm ơn/hoa hồng CTV minh bạch + chia sẻ thông tin thị trường xe).`,
      input: JSON.stringify({ name, role, province, channel }),
      schema: {
        type: 'object',
        properties: {
          inviteScript: { type: 'string' },
        },
        required: ['inviteScript'],
      },
    });
    if (geminiResult?.data?.inviteScript) {
      return { inviteScript: geminiResult.data.inviteScript, engineMode: geminiResult.engineMode };
    }
  } catch (err) {
    console.warn('[Agent 6 Outreach] Fallback sang Smart Engine:', err.message);
  }

  return {
    inviteScript: `Chào ${name}, rất vui được kết nối cùng anh/chị làm nghề "${role}" tại ${province}! Bên em đang xây dựng ${channel} quy tụ anh em thợ xe, gara và người mê xe các tỉnh để giao lưu kinh nghiệm và hỗ trợ chủ xe xoay vốn nhanh bằng cavet (chỉ giữ giấy tờ, không giữ xe). Khi anh/chị giới thiệu khách cần vốn bên em có cơ chế hoa hồng CTV minh bạch thanh toán ngay trong ngày — em mời anh/chị tham gia nhóm giao lưu nhé!`,
    engineMode: 'smart-sim',
  };
}
