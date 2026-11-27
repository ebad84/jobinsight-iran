export interface ApiEndpointNote {
  method: 'GET' | 'POST';
  path: string;
  purposeFa: string;
  authRequired: string;
  keyFields: string[];
}

export interface IranianJobBoardRow {
  name: string;
  domain: string;
  aiJobVolume: string;
  salaryTransparency: string;
  techStructure: string;
  antiBotLevel: string;
  bestUseFa: string;
}

export interface OpenSourceToolItem {
  name: string;
  repoOrPackage: string;
  language: string;
  summaryFa: string;
  capabilities: string[];
}

export const JOBVISION_ENDPOINTS: ApiEndpointNote[] = [
  {
    method: 'POST',
    path: 'https://candidateapi.jobvision.ir/api/v1/JobPost/List',
    purposeFa:
      'اندپوینت اصلی جست‌وجو و صفحه‌بندی آگهی‌ها. مقدار sortBy=0 به معنی جدیدترین، 1 مرتبط‌ترین و 2 بیشترین حقوق است. هدرهای Angular شامل Web-App-Version، Page-Route، ngsw-bypass و clientId همراه درخواست ارسال می‌شوند.',
    authRequired: 'بدون کوکی! احراز هویت با OIDC Bearer JWT (صادرشده از account.jobvision.ir با اعتبار ۲۴ ساعته؛ در حالت عمومی نیز قابل فراخوانی است)',
    keyFields: ['data.jobPosts[].id', 'title', 'salary.{min,max,titleFa}', 'activationTime.{passedDays,date}', 'firstActivationTime.date', 'properties.isRemote', 'seniorityLevel.titleFa'],
  },
  {
    method: 'GET',
    path: 'https://candidateapi.jobvision.ir/api/v1/JobPost/GetAllSearchFilters',
    purposeFa:
      'دریافت کامل شناسه‌های رسمی فیلترهای جست‌وجو شامل بازه‌های حقوق (salaryRanges)، بازه‌های زمانی (timeRanges)، سطوح ارشدیت، صنایع و دسته‌های شغلی.',
    authRequired: 'عمومی / اختیاری Bearer JWT',
    keyFields: ['salaryRanges[]', 'timeRanges[]', 'seniorityLevels[]', 'jobCategories[]', 'industries[]'],
  },
  {
    method: 'GET',
    path: 'https://candidateapi.jobvision.ir/api/v1/JobPost/GetDetail?jobPostId={id}',
    purposeFa:
      'دریافت متن کامل شرح شغل، مهارت‌های نرم‌افزاری (softwareSkills)، سابقه کار مرتبط و مزایای هر آگهی به تفکیک.',
    authRequired: 'اختیاری Bearer JWT (با توکن، امتیاز تطابق رزومه نیز برگردانده می‌شود)',
    keyFields: ['description', 'softwareSkills[]', 'requiredExperience', 'seniorityLevel', 'salary', 'company'],
  },
  {
    method: 'GET',
    path: 'https://candidateapi.jobvision.ir/api/v1/Header/GetCandidateHeaderInfo',
    purposeFa:
      'اندپوینت سبک برای تست اعتبار توکن Bearer پس از استخراج از فایل HAR یا مرورگر (پاسخ 200 با isSuccess: true یعنی توکن سالم است).',
    authRequired: 'الزامی: Authorization: Bearer <jwt>',
    keyFields: ['isSuccess', 'data.countOfRecommendedJobPosts', 'data.cvCompletionPercentage'],
  },
];

export const JOBVISION_FINDINGS = [
  {
    titleFa: 'تحلیل واقعی کوکی‌ها و علت خطای لاگین قبلی (کشف‌شده از HAR)',
    bodyFa:
      'سرویس candidateapi.jobvision.ir اصلاً از کوکی برای احراز هویت استفاده نمی‌کند! کوکی‌های روی دامنه jobvision.ir فقط cw_conversation (ویجت چت)، redirect_after_reg و SERVERID (لودبالانسر) هستند. احراز هویت واقعی از طریق IdentityServer روی account.jobvision.ir انجام شده و یک JWT Bearer با اعتبار ۲۴ ساعته در sessionStorage ذخیره می‌شود (نه localStorage و نه کوکی). به علاوه، فرم ورود از Arcaptcha استفاده می‌کند که در Chromium پیش‌فرض Playwright حساس است.',
  },
  {
    titleFa: 'راه‌حل تضمینی بدون خطای کپچا: استخراج خودکار از HAR یا فایرفاکس',
    bodyFa:
      'در نسخه جدید اسکریپت 01_jobvision_login.py، ساده‌ترین و بی‌دردسرترین روش این است که در مرورگر عادی خود وارد جاب‌ویژن شوید، فایل HAR بگیرید و با دستور --from-har توکن Bearer، مقدار clientId و نسخه Web-App-Version را استخراج کنید. هم‌چنین حالت لاگین تعاملی به Firefox تغییر یافته و sessionStorage را هم می‌خواند.',
  },
  {
    titleFa: 'ساختار دقیق فیلد حقوق و زمان انتشار در پاسخ واقعی API',
    bodyFa:
      'خوشبختانه پاسخ JobPost/List مقادیر عددی حقوق را مستقیم در فیلدهای salary.min و salary.max (بر حسب میلیون تومان، مثلاً 40 و 80) و زمان انتشار را در activationTime.passedDays و firstActivationTime.date برمی‌گرداند. همچنین کد مرتب‌سازی جدیدترین در کلاینت جاب‌ویژن sortBy=0 است (نه 1).',
  },
  {
    titleFa: 'ساخت آرشیو دقیق ۳ ماهه (۹۰ روزه) با اجرای هفتگی',
    bodyFa:
      'بازه فیلتر داخلی جاب‌ویژن تا یک ماه اخیر (searchTimeRange=4) است و آگهی‌های منقضی‌شده پس از ۴۰ تا ۶۰ روز حذف می‌شوند. اسکریپت 02_jobvision_scraper.py در هر اجرا خروجی جدید را با فایل قبلی output/jobs_dataset.json بر اساس id ادغام می‌کند تا تاریخچه کامل ۹۰ روزه بسازید.',
  },
];

export const OPEN_SOURCE_ECOSYSTEM: OpenSourceToolItem[] = [
  {
    name: 'iran-jobs-mcp',
    repoOrPackage: 'github.com/sepehr071/iran-jobs-mcp',
    language: 'Python 3.10+ (MCP / httpx / curl_cffi)',
    summaryFa:
      'پروژه متن‌باز و آماده برای جست‌وجو و مقایسه هم‌زمان آگهی‌ها، پروفایل شرکت‌ها، تجربه‌های مصاحبه و آمار حقوق در جاب‌ویژن، جابینجا و ایران‌تلنت.',
    capabilities: [
      'ابزار jv_search برای جست‌وجوی کلیدواژه‌ای روی جاب‌ویژن',
      'ابزار jv_pay_stats برای استخراج آمار حقوق اعلام‌شده در آگهی‌ها',
      'ابزار jv_company و دریافت گزارش‌های مصاحبه کارجویان',
      'اجرای سریع با دستور uvx iran-jobs-mcp بدون نیاز به کلید API',
    ],
  },
  {
    name: 'Playwright (Python)',
    repoOrPackage: 'playwright.dev/python',
    language: 'Python',
    summaryFa:
      'بهترین ابزار برای لاگین تعاملی OTP، ذخیره کوکی/توکن و شنود مستقیم پاسخ‌های JSON در تب Network (Network Interception) بدون وابستگی شکننده به کلاس‌های CSS.',
    capabilities: [
      'ذخیره نشست کاربر با context.storage_state()',
      'شنود مستقیم پاسخ‌های candidateapi.jobvision.ir با page.on("response")',
      'عبور طبیعی از چالش‌های جاوااسکریپتی ArvanCloud',
    ],
  },
  {
    name: 'curl_cffi',
    repoOrPackage: 'pypi.org/project/curl-cffi',
    language: 'Python',
    summaryFa:
      'جایگزین قدرتمند requests که اثر انگشت TLS مرورگر کروم (JA3/HTTP2) را شبیه‌سازی می‌کند و سرعت جمع‌آوری API را ۱۰ برابر بیشتر از مرورگر کامل می‌کند.',
    capabilities: [
      'شبیه‌سازی کامل TLS مرورگر (impersonate="chrome")',
      'ارسال مستقیم توکن Bearer استخراج‌شده از مرحله لاگین',
      'مصرف بسیار پایین رم و CPU برای اجرای زمان‌بندی‌شده (Cron)',
    ],
  },
  {
    name: 'گزارش سالانه حقوق و دستمزد جاب‌ویژن',
    repoOrPackage: 'jobvision.ir/salary-survey',
    language: 'گزارش آماری (PDF / وب)',
    summaryFa:
      'مرجع معیار حقوق خالص دریافتی شاغلین گروه «علوم داده و هوش مصنوعی» در ایران (بازه ۱۴۰۳–۱۴۰۵: کارشناس ۲۵–۴۵ م، میدلول ۴۲–۸۰ م، ارشد ۹۰–۱۵۰+ میلیون تومان).',
    capabilities: [
      'کالیبراسیون حقوق اعلامی آگهی با حقوق واقعی پرداخت‌شده',
      'بررسی شکاف درآمدی تهران نسبت به شهرهای بزرگ (۲۰ تا ۳۰ درصد)',
      'رصد نرخ رشد سالانه تقاضا در گروه هوش مصنوعی (+۳۰٪)',
    ],
  },
];

export const IRANIAN_JOB_BOARDS: IranianJobBoardRow[] = [
  {
    name: 'جاب‌ویژن (JobVision)',
    domain: 'jobvision.ir',
    aiJobVolume: 'بسیار بالا (اصلی‌ترین منبع)',
    salaryTransparency: 'بالا (بیش از ۵۵٪ آگهی‌ها دارای بازه عددی)',
    techStructure: 'SPA + REST JSON API (candidateapi)',
    antiBotLevel: 'متوسط تا بالا (ArvanCloud + OTP)',
    bestUseFa: 'بهترین منبع برای تحلیل حقوق، سطوح ارشدیت و شرکت‌های بزرگ و بانکی',
  },
  {
    name: 'کوئرا (Quera)',
    domain: 'quera.org/magnet',
    aiJobVolume: 'متوسط اما بسیار تخصصی',
    salaryTransparency: 'متوسط تا بالا',
    techStructure: 'SSR HTML + JSON API',
    antiBotLevel: 'پایین تا متوسط',
    bestUseFa: 'بهترین منبع برای استارتاپ‌های عمیق فنی، LLM، MLOps و تیم‌های مهندسی',
  },
  {
    name: 'جابینجا (Jobinja)',
    domain: 'jobinja.ir',
    aiJobVolume: 'بالا',
    salaryTransparency: 'متوسط (درصد بالاتر توافقی)',
    techStructure: 'HTML قابل پارس با BeautifulSoup',
    antiBotLevel: 'متوسط',
    bestUseFa: 'مناسب برای پوشش استارتاپ‌های کوچک‌تر و موقعیت‌های جونیور/میدلول',
  },
  {
    name: 'ایران‌تلنت (IranTalent)',
    domain: 'irantalent.com',
    aiJobVolume: 'متوسط (متمرکز بر سازمان‌های بزرگ)',
    salaryTransparency: 'پایین (اغلب توافقی)',
    techStructure: 'SPA + API',
    antiBotLevel: 'متوسط',
    bestUseFa: 'پیدا کردن موقعیت‌های Lead، AI Architect و هلدینگ‌های بزرگ',
  },
  {
    name: 'کاربوم (Karboom)',
    domain: 'karboom.io',
    aiJobVolume: 'متوسط',
    salaryTransparency: 'متوسط',
    techStructure: 'SPA + API',
    antiBotLevel: 'پایین',
    bestUseFa: 'مکمل خوب برای شرکت‌های دانش‌بنیان و مراکز تحقیقاتی',
  },
];
