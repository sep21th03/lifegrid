import {
  AppLanguage,
  BucketListItem,
  DayPixelEntry,
  LifeChapter,
  MemoryEntry,
  Milestone,
  PixelMoodId,
  PlannerGoal,
  Reflection,
  TimeCapsule,
  UserProfile,
  WeeklyJournalEntry,
} from '../types/domain';
import { addDays, toISODate } from '../utils/dateUtils';

export interface DemoDataBundle {
  profile: UserProfile;
  chapters: LifeChapter[];
  milestones: Milestone[];
  memories: MemoryEntry[];
  goals: PlannerGoal[];
  dayPixels: Record<string, DayPixelEntry>;
  reflections: Record<string, Reflection>;
  timeCapsules: TimeCapsule[];
  bucketList: BucketListItem[];
  journals: WeeklyJournalEntry[];
}

const MOOD_POOL: PixelMoodId[] = [
  'great',
  'happy',
  'happy',
  'great',
  'neutral',
  'happy',
  'great',
  'tired',
  'happy',
  'great',
  'neutral',
  'happy',
  'difficult',
  'happy',
  'great',
  'happy',
  'neutral',
  'great',
  'tired',
  'happy',
];

export function buildDemoDataBundle(language: AppLanguage): DemoDataBundle {
  const isVi = language === 'vi';
  const now = new Date();
  const nowIso = now.toISOString();
  const year = now.getFullYear();
  const todayISO = toISODate(now);
  const mmdd = todayISO.slice(5, 10);

  const profile: UserProfile = {
    id: 'demo-user-profile',
    displayName: isVi ? 'Minh Anh' : 'Alex Nguyen',
    birthDate: '1996-05-14',
    targetAgeYears: 90,
    onboardingCompleted: true,
    createdAt: nowIso,
  };

  const chapters: LifeChapter[] = [
    {
      id: 'demo-ch-1',
      name: isVi ? 'Tuổi thơ êm đềm' : 'Childhood Years',
      category: 'childhood',
      color: '#F59E0B',
      startDate: '1996-05-14',
      endDate: '2008-08-31',
      description: isVi
        ? 'Những mùa hè thả diều và những ngày vô tư bên gia đình.'
        : 'Carefree summers and warm family memories.',
      isDefault: false,
    },
    {
      id: 'demo-ch-2',
      name: isVi ? 'Thời học sinh' : 'High School Days',
      category: 'school',
      color: '#3B82F6',
      startDate: '2008-09-01',
      endDate: '2014-06-30',
      description: isVi
        ? 'Những người bạn thân đầu tiên và ước mơ tuổi trẻ.'
        : 'Lifelong friendships and big dreams.',
      isDefault: false,
    },
    {
      id: 'demo-ch-3',
      name: isVi ? 'Giảng đường Đại học' : 'University Chapter',
      category: 'university',
      color: '#8B5CF6',
      startDate: '2014-09-01',
      endDate: '2018-07-15',
      description: isVi
        ? '4 năm tự lập, học hỏi và trưởng thành.'
        : 'Four years of independence, learning, and growth.',
      isDefault: false,
    },
    {
      id: 'demo-ch-4',
      name: isVi ? 'Xây dựng sự nghiệp' : 'Building Career',
      category: 'career',
      color: '#10B981',
      startDate: '2018-08-01',
      endDate: undefined,
      description: isVi
        ? 'Theo đuổi đam mê sản phẩm và cân bằng cuộc sống.'
        : 'Building meaningful products and a balanced life.',
      isDefault: false,
    },
  ];

  const milestones: Milestone[] = [
    {
      id: 'demo-ms-01',
      title: isVi ? 'Ngày đầu tiên vào lớp 1' : 'First Day of Primary School',
      date: '2002-09-05',
      category: 'childhood',
      color: '#F59E0B',
      icon: 'sparkles',
      notes: isVi ? 'Bắt đầu hành trình học tập với chiếc cặp sách mới tinh.' : 'Started school with a brand new backpack.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-02',
      title: isVi ? 'Chuyến du lịch biển đầu tiên cùng gia đình' : 'First Family Beach Vacation',
      date: '2005-07-12',
      category: 'family',
      color: '#EC4899',
      icon: 'heart',
      notes: isVi ? 'Kỷ niệm tuổi thơ rực nắng tại Nha Trang.' : 'Sunny childhood memories by the sea.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-03',
      title: isVi ? 'Giải Nhì học sinh giỏi cấp Tỉnh' : 'Regional Academic Award',
      date: '2011-04-18',
      category: 'school',
      color: '#3B82F6',
      icon: 'award',
      notes: isVi ? 'Thành quả sau nhiều tháng ôn luyện miệt mài.' : 'Months of focused preparation paid off.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-04',
      title: isVi ? 'Đỗ Đại học nguyện vọng 1' : 'Admitted to Dream University',
      date: '2014-08-10',
      category: 'university',
      color: '#8B5CF6',
      icon: 'graduation-cap',
      notes: isVi ? 'Bước ngoặt lớn rời quê lên thành phố tự lập.' : 'A major turning point starting an independent life.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-05',
      title: isVi ? 'Kỳ thực tập đầu tiên' : 'First Tech Internship',
      date: '2017-06-01',
      category: 'career',
      color: '#10B981',
      icon: 'briefcase',
      notes: isVi ? 'Học hỏi được rất nhiều từ những anh chị đi trước.' : 'Learned real-world craft from inspiring mentors.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-06',
      title: isVi ? 'Tốt nghiệp Đại học loại Giỏi' : 'Graduated with Honors',
      date: '2018-07-10',
      category: 'university',
      color: '#8B5CF6',
      icon: 'graduation-cap',
      notes: isVi ? 'Một ngày thật tự hào cùng bố mẹ và bạn bè.' : 'A proud milestone celebrated with family and friends.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-07',
      title: isVi ? 'Công việc toàn thời gian đầu tiên' : 'First Full-Time Role',
      date: '2018-10-15',
      category: 'career',
      color: '#2563EB',
      icon: 'briefcase',
      notes: isVi ? 'Tháng lương đầu tiên mua quà tặng bố mẹ.' : 'Bought gifts for parents with the first paycheck.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-08',
      title: isVi ? 'Chuyến đi xuyên Việt cùng bạn thân' : 'Cross-Country Road Trip',
      date: '2020-02-08',
      category: 'travel',
      color: '#0EA5E9',
      icon: 'compass',
      notes: isVi ? '14 ngày khám phá những cung đường đẹp nhất Việt Nam.' : '14 days exploring breathtaking coastal roads.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-09',
      title: isVi ? 'Chuyến đi Đà Lạt một mình đầu tiên' : 'First Solo Trip to Da Lat',
      date: '2021-11-20',
      category: 'travel',
      color: '#0EA5E9',
      icon: 'compass',
      notes: isVi ? 'Sáng sớm uống cà phê giữa đồi thông và viết nhật ký.' : 'Misty mornings, pine forests, and peaceful journaling.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-10',
      title: isVi ? 'Thăng chức Senior Product Designer' : 'Promoted to Senior Role',
      date: '2022-08-01',
      category: 'career',
      color: '#2563EB',
      icon: 'briefcase',
      notes: isVi ? 'Dẫn dắt nhóm thiết kế sản phẩm di động.' : 'Stepped up to lead mobile product design.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-11',
      title: isVi ? 'Tự mua căn hộ đầu tiên' : 'Moved Into First Apartment',
      date: '2023-12-10',
      category: 'family',
      color: '#EC4899',
      icon: 'home',
      notes: isVi ? 'Không gian nhỏ ấm cúng tự tay trang trí.' : 'A cozy home designed from scratch.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-12',
      title: isVi ? 'Hoàn thành giải chạy 21km đầu tiên' : 'Completed First Half Marathon',
      date: `${year - 1}-03-18`,
      category: 'achievement',
      color: '#10B981',
      icon: 'award',
      notes: isVi ? 'Chạm vạch đích trong 2 giờ 12 phút — vượt qua giới hạn bản thân.' : 'Crossed the finish line in 2h 12m — proud of the discipline.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-13',
      title: isVi ? 'Ra mắt ứng dụng Life Grid' : 'Launched Life Grid App',
      date: `${year}-09-12`,
      category: 'career',
      color: '#2563EB',
      icon: 'sparkles',
      notes: isVi ? 'Hàng tháng trời thiết kế và hoàn thiện từng chi tiết nhỏ.' : 'Months of crafting every single detail paid off.',
      status: 'completed',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-14',
      title: isVi ? 'Chuyến du lịch Nhật Bản mùa hoa anh đào' : 'Cherry Blossom Trip to Japan',
      date: `${year + 1}-04-05`,
      category: 'travel',
      color: '#EC4899',
      icon: 'compass',
      notes: isVi ? 'Khám phá Kyoto, Tokyo và lưu lại thật nhiều ảnh kỷ niệm.' : 'Explore Kyoto, Tokyo, and capture unforgettable spring memories.',
      status: 'upcoming',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'demo-ms-15',
      title: isVi ? 'Chinh phục cự ly Full Marathon 42km' : 'Run a Full 42km Marathon',
      date: `${year + 2}-11-15`,
      category: 'achievement',
      color: '#10B981',
      icon: 'award',
      notes: isVi ? 'Kế hoạch rèn luyện bền bỉ suốt 12 tháng.' : 'A full year of disciplined training.',
      status: 'upcoming',
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const memories: MemoryEntry[] = [
    {
      id: 'demo-mem-1',
      title: isVi ? 'Bữa cơm ấm cúng ngày cuối tuần' : 'Warm Family Weekend Dinner',
      body: isVi
        ? 'Cả nhà quây quần bên nhau, trò chuyện đến tận tối muộn. Thấy thật biết ơn.'
        : 'Everyone gathered around the table laughing late into the evening.',
      date: toISODate(addDays(now, -3)),
      category: 'family',
      attachments: [],
      createdAt: nowIso,
    },
    {
      id: 'demo-mem-2',
      title: isVi ? 'Buổi chiều đọc sách ở quán quen' : 'Quiet Reading Afternoon',
      body: isVi
        ? 'Hoàn thành xong cuốn sách về lối sống tối giản và ghi lại 3 điều muốn áp dụng.'
        : 'Finished a book on mindful living and wrote down 3 takeaways.',
      date: toISODate(addDays(now, -10)),
      category: 'custom',
      attachments: [],
      createdAt: nowIso,
    },
    {
      id: 'demo-mem-3',
      title: isVi ? 'Kỷ niệm ngày này năm ngoái' : 'A Special Day Last Year',
      body: isVi
        ? 'Nhìn lại thấy bản thân đã đi được một quãng đường thật dài và vững vàng hơn.'
        : 'Looking back, so much growth happened in just one year.',
      date: `${year - 1}-${mmdd}`,
      category: 'achievement',
      attachments: [],
      createdAt: nowIso,
    },
  ];

  const goals: PlannerGoal[] = [
    {
      id: 'demo-goal-1',
      title: isVi ? 'Đọc 18 cuốn sách trong năm' : 'Read 18 Books This Year',
      period: 'year',
      periodKey: String(year),
      category: 'learning',
      trackingType: 'numeric',
      targetValue: 18,
      currentValue: 15,
      unit: isVi ? 'cuốn' : 'books',
      deadline: `${year}-12-31`,
      completed: false,
      notes: isVi ? 'Ưu tiên sách về tư duy, thiết kế và tiểu sử.' : 'Focus on design, biographies, and craft.',
      history: [{ id: 'demo-gl-1', date: todayISO, value: 15 }],
      createdAt: `${year}-01-05`,
    },
    {
      id: 'demo-goal-2',
      title: isVi ? 'Chạy bộ 3 buổi mỗi tuần' : 'Run 3 Times Every Week',
      period: 'year',
      periodKey: String(year),
      category: 'health',
      trackingType: 'habit',
      targetValue: 120,
      currentValue: 96,
      unit: isVi ? 'buổi' : 'runs',
      completed: false,
      notes: isVi ? 'Duy trì thể lực và tinh thần sảng khoái.' : 'Stay energized and consistent.',
      history: [{ id: 'demo-gl-2', date: todayISO, value: 96 }],
      createdAt: `${year}-01-02`,
    },
    {
      id: 'demo-goal-3',
      title: isVi ? 'Xây dựng quỹ dự phòng 6 tháng' : 'Build 6-Month Emergency Fund',
      period: 'year',
      periodKey: String(year),
      category: 'finance',
      trackingType: 'one-time',
      targetValue: 1,
      currentValue: 1,
      completed: true,
      completedAt: `${year}-10-15`,
      notes: isVi ? 'Đã hoàn thành sớm hơn 2 tháng!' : 'Completed two months ahead of schedule!',
      history: [{ id: 'demo-gl-3', date: `${year}-10-15`, value: 1 }],
      createdAt: `${year}-01-10`,
    },
  ];

  // Populate FULL Year in Pixels from Jan 1 -> today of the current year!
  const dayPixels: Record<string, DayPixelEntry> = {};
  const reflections: Record<string, Reflection> = {};

  const startOfYear = new Date(year, 0, 1);
  const totalDaysSoFar = Math.floor(
    (now.getTime() - startOfYear.getTime()) / 86_400_000,
  );
  for (let dayIdx = 0; dayIdx <= totalDaysSoFar; dayIdx += 1) {
    const d = addDays(startOfYear, dayIdx);
    const iso = toISODate(d);
    // Deterministic natural-looking distribution across all 5 moods
    const pick = ((dayIdx * 37 + (d.getMonth() + 1) * 13 + d.getDay() * 5) >>> 0) % MOOD_POOL.length;
    const mood = MOOD_POOL[pick]!;
    dayPixels[iso] = {
      date: iso,
      mood,
      note: '',
      updatedAt: nowIso,
    };
    reflections[`daily:${iso}`] = {
      id: `demo-ref-${iso}`,
      type: 'daily',
      periodKey: iso,
      periodStart: iso,
      periodEnd: iso,
      mood,
      tags: dayIdx % 2 === 0 ? ['career', 'health'] : ['family', 'learning'],
      note: '',
      answers: {},
      attachments: [],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  }

  const timeCapsules: TimeCapsule[] = [
    {
      id: 'demo-cap-1',
      title: isVi ? 'Gửi bản thân tuổi 32' : 'Letter to My 32-Year-Old Self',
      body: isVi
        ? 'Hy vọng khi mở bức thư này, bạn vẫn giữ được sự tò mò, sức khỏe và niềm vui với những điều giản dị.'
        : 'I hope when you open this, you still hold onto curiosity, health, and joy in simple moments.',
      openDate: `${year + 1}-05-14`,
      createdAt: `${year}-05-14`,
      attachments: [],
    },
  ];

  const bucketList: BucketListItem[] = [
    {
      id: 'demo-bkt-1',
      title: isVi ? 'Ngắm cực quang ở Iceland' : 'See the Northern Lights in Iceland',
      category: 'experience',
      deadline: `${year + 2}-11-01`,
      notes: isVi ? 'Ước mơ từ hồi đại học.' : 'A dream since university.',
      completed: false,
      attachments: [],
      createdAt: `${year}-02-01`,
    },
    {
      id: 'demo-bkt-2',
      title: isVi ? 'Học chơi một bản piano hoàn chỉnh' : 'Learn to Play a Full Piano Piece',
      category: 'growth',
      notes: isVi ? 'River Flows in You.' : 'River Flows in You.',
      completed: true,
      completedAt: `${year}-08-20`,
      attachments: [],
      createdAt: `${year}-01-15`,
    },
  ];

  const journals: WeeklyJournalEntry[] = [
    {
      id: 'demo-wj-1',
      weekNumberInLife: 1595,
      weekStartDate: toISODate(addDays(now, -7)),
      weekEndDate: toISODate(addDays(now, -1)),
      highlight: isVi
        ? 'Hoàn thành bản phát hành đầu tiên và đi ăn mừng cùng gia đình.'
        : 'Shipped the first release and celebrated with family.',
      lessonLearned: isVi
        ? 'Tập trung vào từng bước nhỏ đều đặn luôn tạo ra kết quả lớn.'
        : 'Consistent small steps always compound into meaningful progress.',
      freeNotes: isVi
        ? 'Một tuần trọn vẹn, ngủ đủ giấc và nhiều năng lượng tích cực.'
        : 'A fulfilling week with good rest and calm focus.',
      nextWeekIntention: isVi
        ? 'Dành thêm thời gian đọc sách buổi tối và chạy bộ 3 buổi.'
        : 'Read more in the evenings and get 3 runs in.',
      attachments: [],
      updatedAt: nowIso,
    },
  ];

  return {
    profile,
    chapters,
    milestones,
    memories,
    goals,
    dayPixels,
    reflections,
    timeCapsules,
    bucketList,
    journals,
  };
}
