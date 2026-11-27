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
      'اندپوینت اصلی جست‌وجو و صفحه‌بندی آگهی‌های شغلی (SPA). کلیدواژه، شهر، بازه حقوق، دورکاری و شماره صفحه در بدنه JSON ارسال می‌شود.',
    authRequired: 'عمومی + اختیاری Bearer (با لاگین دسترسی به جزئیات کامل و وضعیت ارسال رزومه باز می‌شود)',
    keyFields: ['data.jobPosts[].id', 'rawTitle', 'salary.titleFa', 'activationTime.date', 'company.nameFa', 'workType', 'isRemote'],
  },
  {
    method: 'GET',
    path: 'https://candidateapi.jobvision.ir/api/v1/JobPost/GetDetail?jobPostId={id}',
    purposeFa:
      'دریافت متن کامل شرح شغل، مهارت‌های نرم‌افزاری، سابقه کار مورد نیاز، مزایا و رده ارشدیت هر آگهی به تفکیک.',
    authRequired: 'توکن سشن کاربر (برای مشاهده تطابق رزومه و برخی جزئیات تکمیلی)',
    keyFields: ['description', 'softwareSkills[]', 'requiredExperience', 'seniorityLevel', 'salary', 'company'],
  },
  {
    method: 'GET',
    path: 'https://jobvision.ir/jobs/keyword/{keyword}?page={n}',
    purposeFa:
      'صفحات وب SSR/SPA مبتنی بر کلیدواژه؛ مناسب برای استخراج سریع از طریق Playwright Network Interception وقتی ساختار بدنه API تغییر می‌کند.',
    authRequired: 'کوکی مرورگر پس از لاگین با OTP',
    keyFields: ['DOM Cards', 'Intercepted XHR JSON', 'Total Count'],
  },
  {
    method: 'GET',
    path: 'https://jobvision.ir/salary-calculator',
    purposeFa:
      'ماشین‌حساب رسمی حقوق و دستمزد جاب‌ویژن مبتنی بر نظرسنجی سالانه (بدون API عمومی مستند)؛ بهترین مرجع برای مقایسه حقوق اعلامی آگهی‌ها با واقعیت بازار.',
    authRequired: 'وب (مشاهده مستقیم در مرورگر)',
    keyFields: ['میانه حقوق دریافتی', 'چارک اول و سوم (P25/P75)', 'تفکیک تهران و شهرهای بزرگ'],
  },
];

export const JOBVISION_FINDINGS = [
  {
    titleFa: 'چرا روش لاگین مرورگر واقعی (Playwright) از لاگین مستقیم با Requests بهتر است؟',
    bodyFa:
      'جاب‌ویژن برای ورود کاربران از احراز هویت شماره‌موبایل + کد تایید پیامکی (OTP) و لایه محافظتی ArvanCloud / ضدبات استفاده می‌کند. در اسکریپت اول (01_jobvision_login.py)، مرورگر Chromium به‌صورت واقعی باز می‌شود تا شما با شماره موبایل خودتان و بدون ذخیره‌سازی رمز در کد، لاگین کنید؛ سپس اسکریپت به‌صورت خودکار نشست مرورگر (storage_state.json) و هدر Authorization (Bearer Token) را ذخیره می‌کند.',
  },
  {
    titleFa: 'نکته کلیدی درباره داده‌های حقوق در جاب‌ویژن (اعلامی در مقابل توافقی)',
    bodyFa:
      'در آگهی‌های هوش مصنوعی ایران، معمولاً ۳۰ تا ۴۵ درصد موقعیت‌ها حقوق را «توافقی» ثبت می‌کنند و مابقی یک بازه عددی (مثلاً ۶۰ تا ۸۰ میلیون تومان) اعلام می‌کنند. اسکریپت تحلیل ما هم نرخ شفافیت حقوق را حساب می‌کند و هم میانه (Median)، چارک ۲۵٪ و چارک ۷۵٪ را روی آگهی‌های دارای حقوق محاسبه می‌کند تا اعداد پرت (Outliers) تحلیل را خراب نکنند.',
  },
  {
    titleFa: 'تفاوت بازه ۷ روزه، ۳۰ روزه و ۹۰ روزه در استخراج داده',
    bodyFa:
      'جاب‌ویژن معمولاً آگهی‌های فعال ۳۰ تا ۶۰ روز گذشته را در نتایج جست‌وجو نگه می‌دارد و آگهی‌های منقضی‌شده از لیست زنده حذف می‌شوند. بنابراین برای داشتن آرشیو واقعی ۳ ماهه (۹۰ روزه)، بهترین رویکرد اجرای هفتگی اسکریپت 02_jobvision_scraper.py و ادغام خودکار (Deduplicate با job_id) در فایل jobs_dataset.json است تا تاریخچه کامل ۳ ماهه بدون از دست رفتن آگهی‌های منقضی‌شده شکل بگیرد.',
  },
  {
    titleFa: 'محدودیت نرخ درخواست (Rate Limiting) و ArvanCloud',
    bodyFa:
      'ارسال درخواست‌های پشت‌سرهم با کتابخانه requests ساده ممکن است به‌دلیل اثر انگشت TLS بلاک شود. در اسکریپت جمع‌آوری از کتابخانه curl_cffi (با impersonate="chrome124") به همراه تاخیر تصادفی (۲ تا ۴ ثانیه) و حالت پشتیبان Playwright Network Interception استفاده کرده‌ایم تا درخواست‌ها کاملاً شبیه مرورگر واقعی ارسال شوند.',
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
