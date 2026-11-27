import { JobRecord, PdfTopicId, SeniorityLevel, WorkMode } from '../types/jobs';
import { detectTopicsFromText } from './pdfTopics';

/**
 * Reference benchmark dataset calibrated to JobVision's published 1403-1405
 * Iranian AI/ML salary survey ranges (Junior: 25-45M, Mid: 42-80M, Senior/Lead: 90-150M+ Toman)
 * and common Iranian employer titles for LLM, RAG, Fine-tuning & Agentic AI roles.
 *
 * This dataset powers the initial analytical view before the user uploads their own
 * scraped `jobs_dataset.json` / `jobs_dataset.csv` produced by the Python scripts.
 */

const REFERENCE_DATE = new Date('2026-11-27T12:00:00Z');

function isoDateDaysAgo(daysAgo: number): string {
  const d = new Date(REFERENCE_DATE.getTime() - daysAgo * 86400000);
  return d.toISOString().slice(0, 10);
}

interface RawSeed {
  title: string;
  company: string;
  board: JobRecord['board'];
  city: string;
  workMode: WorkMode;
  seniority: SeniorityLevel;
  salaryMinM: number | null;
  salaryMaxM: number | null;
  daysAgo: number;
  skills: string[];
  topics: PdfTopicId[];
  summary: string;
}

const BENCHMARK_SEEDS: RawSeed[] = [
  // --- Last 7 Days (Week 1) ---
  {
    title: 'مهندس ارشد هوش مصنوعی (LLM & RAG)',
    company: 'بانکداری دیجیتال و فین‌تک (تهران)',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Senior',
    salaryMinM: 95,
    salaryMaxM: 130,
    daysAgo: 1,
    skills: ['LLM', 'RAG', 'LangChain', 'Milvus', 'Python', 'FastAPI'],
    topics: ['llm_core', 'rag_vector', 'hybrid_enterprise'],
    summary: 'طراحی دستیار پاسخ‌گویی به بخشنامه‌های بانکی با معماری RAG و پایگاه‌داده برداری Milvus با ارجاع دقیق به اسناد.',
  },
  {
    title: 'توسعه‌دهنده AI Agent و LangGraph',
    company: 'شرکت نرم‌افزاری سازمانی (تهران)',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'دورکاری',
    seniority: 'Mid',
    salaryMinM: 60,
    salaryMaxM: 80,
    daysAgo: 1,
    skills: ['Agentic AI', 'LangGraph', 'Python', 'Tool Calling', 'MCP', 'RAG'],
    topics: ['agentic_ai', 'rag_vector'],
    summary: 'پیاده‌سازی ایجنت‌های هوشمند متصل به CRM و سیستم تیکتینگ برای اجرای خودکار فرآیندهای پشتیبانی و فروش.',
  },
  {
    title: 'مهندس یادگیری ماشین و Fine-tuning مدل‌های زبانی',
    company: 'پلتفرم سلامت دیجیتال و پزشکی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Senior',
    salaryMinM: 100,
    salaryMaxM: 140,
    daysAgo: 2,
    skills: ['Fine-tuning', 'LoRA', 'PEFT', 'PyTorch', 'HuggingFace', 'vLLM'],
    topics: ['finetuning_peft', 'llm_core'],
    summary: 'تنظیم دقیق مدل‌های زبانی فارسی روی داده‌های بالینی و پزشکی با تکنیک‌های QLoRA و ارزیابی کاهش توهم.',
  },
  {
    title: 'توسعه‌دهنده پایتون و RAG (کارشناس)',
    company: 'استارتاپ حقوقی و مدیریت دانش',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Junior',
    salaryMinM: 30,
    salaryMaxM: 42,
    daysAgo: 2,
    skills: ['Python', 'RAG', 'Chroma', 'Embedding', 'Chunking', 'FastAPI'],
    topics: ['rag_vector', 'llm_core'],
    summary: 'تقطیر و بردارسازی هزاران صفحه قرارداد و قوانین حقوقی، پیاده‌سازی پایپ‌لاین جست‌وجوی معنایی با ChromaDB.',
  },
  {
    title: 'مهندس هوش مصنوعی مولد (GenAI Engineer)',
    company: 'گروه تجارت الکترونیک بزرگ',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Mid',
    salaryMinM: 55,
    salaryMaxM: 75,
    daysAgo: 3,
    skills: ['LLM', 'RAG', 'Qdrant', 'Prompt Engineering', 'LangFuse', 'Python'],
    topics: ['llm_core', 'rag_vector', 'hybrid_enterprise'],
    summary: 'توسعه دستیار خرید هوشمند، ارزیابی خودکار پاسخ‌ها با LangFuse و بهینه‌سازی تاخیر استنتاج.',
  },
  {
    title: 'متخصص پردازش زبان طبیعی (NLP / LLM)',
    company: 'شرکت دانش‌بنیان مخابرات و داده',
    board: 'JobVision',
    city: 'اصفهان',
    workMode: 'حضوری',
    seniority: 'Mid',
    salaryMinM: 42,
    salaryMaxM: 58,
    daysAgo: 3,
    skills: ['NLP', 'Transformers', 'PyTorch', 'Fine-tuning', 'Persian LLM'],
    topics: ['llm_core', 'finetuning_peft'],
    summary: 'آموزش و تنظیم دقیق مدل‌های پردازش متن فارسی و استخراج موجودیت‌ها برای سامانه تحلیل تماس‌ها.',
  },
  {
    title: 'سرپرست تیم هوش مصنوعی و LLMOps (AI Tech Lead)',
    company: 'هلدینگ مالی و سرمایه‌گذاری',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Lead',
    salaryMinM: 135,
    salaryMaxM: 175,
    daysAgo: 4,
    skills: ['LLMOps', 'Hybrid RAG', 'Fine-tuning', 'Kubernetes', 'vLLM', 'Agentic AI'],
    topics: ['hybrid_enterprise', 'agentic_ai', 'finetuning_peft'],
    summary: 'معماری زیرساخت هوش مصنوعی سازمانی، استقرار مدل‌های اختصاصی روی خوشه GPU داخلی و هدایت تیم ۷ نفره.',
  },
  {
    title: 'مهندس امنیت سایبری و تحلیل لاگ با LLM',
    company: 'مرکز عملیات امنیت (SOC) دانش‌بنیان',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Mid',
    salaryMinM: 58,
    salaryMaxM: 78,
    daysAgo: 4,
    skills: ['Fine-tuning', 'JSON Structured Output', 'SLM', 'Ollama', 'Python'],
    topics: ['finetuning_peft', 'slm_edge'],
    summary: 'تنظیم دقیق مدل‌های سبک برای خواندن لاگ‌های شبکه و تولید خروجی استاندارد JSON به‌صورت کاملاً آفلاین درون شبکه.',
  },
  {
    title: 'کارشناس هوش مصنوعی و اتوماسیون هوشمند',
    company: 'آژانس دیجیتال و فناوری',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'دورکاری',
    seniority: 'Junior',
    salaryMinM: 28,
    salaryMaxM: 38,
    daysAgo: 5,
    skills: ['AI Agent', 'n8n', 'OpenAI API', 'RAG', 'Python'],
    topics: ['agentic_ai', 'llm_core'],
    summary: 'ساخت جریان‌های کاری خودکار مبتنی بر LLM و ایجنت‌ها برای تولید محتوا و پاسخ‌گویی به مشتریان.',
  },
  {
    title: 'مهندس Multimodal و پردازش صوت و تصویر (VLM)',
    company: 'آزمایشگاه هوش مصنوعی کاربردی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Senior',
    salaryMinM: 92,
    salaryMaxM: 125,
    daysAgo: 5,
    skills: ['Multimodal', 'VLM', 'Whisper', 'OCR', 'GraphRAG', 'PyTorch'],
    topics: ['multimodal_graphrag', 'llm_core'],
    summary: 'جست‌وجو و تحلیل چندرسانه‌ای اسناد تصویری، فایل‌های صوتی و ویدیویی با مدل‌های VLM و گراف دانش.',
  },
  {
    title: 'مهندس هوش مصنوعی (بدون اعلام حقوق)',
    company: 'استارتاپ فناوری ابری',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Mid',
    salaryMinM: null,
    salaryMaxM: null,
    daysAgo: 6,
    skills: ['LLM', 'RAG', 'LlamaIndex', 'Python', 'Docker'],
    topics: ['llm_core', 'rag_vector'],
    summary: 'توسعه سرویس جست‌وجوی هوشمند اسناد سازمانی با LlamaIndex و استقرار میکروسرویس‌های استنتاج.',
  },
  {
    title: 'مهندس بهینه‌سازی استنتاج و Edge AI',
    company: 'شرکت سخت‌افزار و خودروی هوشمند',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Senior',
    salaryMinM: 95,
    salaryMaxM: 128,
    daysAgo: 6,
    skills: ['Edge AI', 'SLM', 'Quantization', 'ONNX', 'llama.cpp', 'TensorRT'],
    topics: ['slm_edge', 'finetuning_peft'],
    summary: 'کوانتیزاسیون و کوچک‌سازی مدل‌های زبانی و صوتی جهت اجرای سریع و آفلاین روی سخت‌افزارهای لبه و دستیار خودرو.',
  },
  {
    title: 'برنامه‌نویس پایتون و یادگیری ماشین (جونیور)',
    company: 'شرکت نرم‌افزاری فناوری اطلاعات',
    board: 'JobVision',
    city: 'مشهد',
    workMode: 'حضوری',
    seniority: 'Junior',
    salaryMinM: 25,
    salaryMaxM: 35,
    daysAgo: 7,
    skills: ['Python', 'LLM API', 'RAG', 'Chroma', 'Git'],
    topics: ['llm_core', 'rag_vector'],
    summary: 'مشارکت در پیاده‌سازی سرویس خلاصه‌سازی اسناد اداری و دستیار پاسخ‌گویی داخلی.',
  },

  // --- Days 8 to 30 (Rest of Month 1) ---
  {
    title: 'مهندس ارشد RAG و GraphRAG',
    company: 'شرکت پرداخت الکترونیک و بیمه',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Senior',
    salaryMinM: 105,
    salaryMaxM: 138,
    daysAgo: 9,
    skills: ['RAG', 'GraphRAG', 'Neo4j', 'Milvus', 'LangChain', 'Evaluation'],
    topics: ['rag_vector', 'multimodal_graphrag', 'hybrid_enterprise'],
    summary: 'طراحی سامانه بازیابی دانش مبتنی بر گراف (GraphRAG) برای تحلیل قوانین بیمه و کشف روابط پیچیده پرونده‌ها.',
  },
  {
    title: 'متخصص هوش مصنوعی (LLM / Agentic Workflows)',
    company: 'پلتفرم آموزش آنلاین (EdTech)',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'دورکاری',
    seniority: 'Mid',
    salaryMinM: 52,
    salaryMaxM: 70,
    daysAgo: 10,
    skills: ['LLM', 'Agentic AI', 'CrewAI', 'RAG', 'Python'],
    topics: ['agentic_ai', 'llm_core'],
    summary: 'ساخت معلم خصوصی هوشمند و دستیار ساده‌سازی مفاهیم علمی متناسب با سطح دانشجویان.',
  },
  {
    title: 'پژوهشگر یادگیری عمیق و Fine-tuning',
    company: 'مرکز تحقیقات هوش مصنوعی خصوصی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Senior',
    salaryMinM: 90,
    salaryMaxM: 120,
    daysAgo: 11,
    skills: ['Fine-tuning', 'LoRA', 'DeepSpeed', 'RLHF', 'PyTorch', 'Transformers'],
    topics: ['finetuning_peft', 'llm_core'],
    summary: 'تحقیق و توسعه در زمینه هم‌ترازی مدل‌های زبانی فارسی و آموزش روی کلاسترهای چندگانه GPU.',
  },
  {
    title: 'مهندس یادگیری ماشین (توافقی)',
    company: 'شرکت فناوری مالی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Mid',
    salaryMinM: null,
    salaryMaxM: null,
    daysAgo: 12,
    skills: ['NLP', 'RAG', 'Embedding', 'Elasticsearch', 'Python'],
    topics: ['rag_vector', 'llm_core'],
    summary: 'توسعه موتور جست‌وجوی ترکیبی (Keyword + Vector Search) برای اسناد و گزارش‌های مالی.',
  },
  {
    title: 'توسعه‌دهنده چت‌بات سازمانی و RAG',
    company: 'شرکت راهکارهای ابری و دیتاسنتر',
    board: 'JobVision',
    city: 'شیراز',
    workMode: 'دورکاری',
    seniority: 'Mid',
    salaryMinM: 45,
    salaryMaxM: 62,
    daysAgo: 13,
    skills: ['RAG', 'Pinecone', 'LangChain', 'FastAPI', 'Redis'],
    topics: ['rag_vector'],
    summary: 'طراحی چت‌بات پشتیبانی فنی متصل به پایگاه دانش مستندات سرور و تیکت‌های قبلی.',
  },
  {
    title: 'مدیر فنی هوش مصنوعی (Head of AI / LLM)',
    company: 'سوپراپ خدمات آنلاین',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Lead',
    salaryMinM: 145,
    salaryMaxM: 185,
    daysAgo: 14,
    skills: ['Hybrid Enterprise', 'Agentic AI', 'LLMOps', 'Fine-tuning', 'Strategy'],
    topics: ['hybrid_enterprise', 'agentic_ai', 'llm_core'],
    summary: 'هدایت نقشه راه محصولات هوش مصنوعی مولد، مدیریت بودجه زیرساخت GPU و تیم‌های NLP و RAG.',
  },
  {
    title: 'مهندس یادگیری ماشین جونیور (NLP & Python)',
    company: 'استارتاپ تحلیل محتوا',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Junior',
    salaryMinM: 32,
    salaryMaxM: 45,
    daysAgo: 15,
    skills: ['Python', 'HuggingFace', 'NLP', 'Embedding', 'Pandas'],
    topics: ['llm_core', 'rag_vector'],
    summary: 'پاک‌سازی داده‌های متنی، برچسب‌گذاری دیتاست و آزمایش مدل‌های Embedding فارسی.',
  },
  {
    title: 'مهندس سیستم‌های عاملی (Multi-Agent Developer)',
    company: 'شرکت اتوماسیون مالی و حسابداری',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Mid',
    salaryMinM: 62,
    salaryMaxM: 82,
    daysAgo: 16,
    skills: ['Agentic AI', 'LangGraph', 'Function Calling', 'SQL', 'Python'],
    topics: ['agentic_ai', 'hybrid_enterprise'],
    summary: 'ایجاد ایجنت‌های تحلیلگر گزارش‌های مالی با قابلیت اجرای امن کوئری و اتصال به نرم‌افزارهای حسابداری.',
  },
  {
    title: 'مهندس Fine-tuning و مدل‌های کوچک (SLM)',
    company: 'شرکت تولید نرم‌افزار موبایل',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'دورکاری',
    seniority: 'Mid',
    salaryMinM: 56,
    salaryMaxM: 76,
    daysAgo: 18,
    skills: ['SLM', 'Fine-tuning', 'Unsloth', 'GGUF', 'LoRA', 'Edge AI'],
    topics: ['slm_edge', 'finetuning_peft'],
    summary: 'تنظیم دقیق مدل‌های ۳ تا ۸ میلیاردی برای اجرا روی موبایل و لپ‌تاپ کاربران با کمترین مصرف رم.',
  },
  {
    title: 'مهندس داده و زیرساخت RAG',
    company: 'بانک خصوصی (واحد نوآوری)',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Mid',
    salaryMinM: 54,
    salaryMaxM: 72,
    daysAgo: 19,
    skills: ['RAG', 'Milvus', 'Chunking', 'OCR', 'Airflow', 'Python'],
    topics: ['rag_vector', 'hybrid_enterprise'],
    summary: 'طراحی پایپ‌لاین خودکار استخراج متن از PDFهای اسکن‌شده بانکی و به‌روزرسانی پیوسته پایگاه‌داده برداری.',
  },
  {
    title: 'مهندس پردازش تصویر پزشکی و Multimodal',
    company: 'شرکت تجهیزات و نرم‌افزار پزشکی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Senior',
    salaryMinM: 88,
    salaryMaxM: 118,
    daysAgo: 21,
    skills: ['Multimodal', 'VLM', 'Fine-tuning', 'PyTorch', 'Medical AI'],
    topics: ['multimodal_graphrag', 'finetuning_peft'],
    summary: 'توسعه سیستم کمک‌تشخیصی چندرسانه‌ای برای تحلیل هم‌زمان تصاویر MRI و گزارش‌های متنی بیمار.',
  },
  {
    title: 'توسعه‌دهنده بک‌اند و سرویس‌های LLM',
    company: 'پلتفرم SaaS مدیریت پروژه',
    board: 'JobVision',
    city: 'کرج',
    workMode: 'دورکاری',
    seniority: 'Mid',
    salaryMinM: 48,
    salaryMaxM: 65,
    daysAgo: 22,
    skills: ['Python', 'FastAPI', 'LLM', 'RAG', 'Docker', 'PostgreSQL pgvector'],
    topics: ['llm_core', 'rag_vector'],
    summary: 'یکپارچه‌سازی API مدل‌های زبانی و pgvector در بک‌اند محصول برای جست‌وجوی هوشمند سوابق پروژه‌ها.',
  },
  {
    title: 'کارشناس ارشد هوش مصنوعی (توافقی)',
    company: 'گروه صنعتی و لجستیک',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Senior',
    salaryMinM: null,
    salaryMaxM: null,
    daysAgo: 24,
    skills: ['LLM', 'Agentic AI', 'RAG', 'LangChain'],
    topics: ['llm_core', 'agentic_ai', 'rag_vector'],
    summary: 'طراحی دستیار برنامه‌ریزی ناوگان و پاسخ‌گویی خودکار به پرسش‌های عملیاتی مدیران.',
  },
  {
    title: 'کارآموز / جونیور هوش مصنوعی و LLM',
    company: 'شتاب‌دهنده فناوری',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Junior',
    salaryMinM: 25,
    salaryMaxM: 34,
    daysAgo: 25,
    skills: ['Python', 'Prompt Engineering', 'LangChain', 'Chroma'],
    topics: ['llm_core', 'rag_vector'],
    summary: 'ساخت نمونه‌های اولیه (MVP) دستیارهای هوشمند با پایتون و پایگاه‌داده‌های برداری سبک.',
  },
  {
    title: 'مهندس MLOps و استقرار LLM',
    company: 'ارائه‌دهنده زیرساخت ابری (Cloud)',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Senior',
    salaryMinM: 98,
    salaryMaxM: 132,
    daysAgo: 27,
    skills: ['vLLM', 'TensorRT-LLM', 'Kubernetes', 'LLMOps', 'GPU Cluster'],
    topics: ['hybrid_enterprise', 'slm_edge'],
    summary: 'راه‌اندازی سرویس Inference با مقیاس‌پذیری بالا برای مدل‌های متن‌باز روی کارت‌های گرافیک سازمانی.',
  },
  {
    title: 'مهندس ارشد NLP و Fine-tuning (توافقی)',
    company: 'موتور جست‌وجو و پلتفرم محتوا',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Senior',
    salaryMinM: null,
    salaryMaxM: null,
    daysAgo: 28,
    skills: ['Fine-tuning', 'PEFT', 'Embedding', 'Information Retrieval'],
    topics: ['finetuning_peft', 'rag_vector'],
    summary: 'آموزش مدل‌های اختصاصی Embedding فارسی برای بهبود رتبه بازیابی اسناد.',
  },
  {
    title: 'توسعه‌دهنده AI (RAG & Chatbot)',
    company: 'شرکت تجارت الکترونیک',
    board: 'JobVision',
    city: 'اصفهان',
    workMode: 'دورکاری',
    seniority: 'Junior',
    salaryMinM: 27,
    salaryMaxM: 38,
    daysAgo: 29,
    skills: ['RAG', 'Python', 'FastAPI', 'Qdrant', 'OpenAI API'],
    topics: ['rag_vector', 'llm_core'],
    summary: 'پیاده‌سازی چت‌بات پاسخ‌گویی به سوالات متداول و پیگیری سفارش مشتریان.',
  },

  // --- Days 31 to 90 (Months 2 & 3) ---
  {
    title: 'مهندس ارشد هوش مصنوعی (Hybrid LLM + RAG)',
    company: 'بانک دیجیتال پیشرو',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Senior',
    salaryMinM: 90,
    salaryMaxM: 122,
    daysAgo: 34,
    skills: ['Hybrid Architecture', 'RAG', 'Fine-tuning', 'Milvus', 'Ragas'],
    topics: ['hybrid_enterprise', 'rag_vector', 'finetuning_peft'],
    summary: 'طراحی سیستم ارزیابی کیفی RAG با Ragas و ترکیب آن با مدل فاین‌تیون‌شده برای لحن رسمی بانکی.',
  },
  {
    title: 'توسعه‌دهنده ایجنت هوش مصنوعی (Agentic AI)',
    company: 'استارتاپ بین‌المللی ریموت',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'دورکاری',
    seniority: 'Senior',
    salaryMinM: 100,
    salaryMaxM: 145,
    daysAgo: 37,
    skills: ['Agentic AI', 'LangGraph', 'MCP', 'Python', 'TypeScript'],
    topics: ['agentic_ai', 'llm_core'],
    summary: 'ساخت سیستم‌های عامل‌محور متصل به ابزارهای بهره‌وری، ایمیل و تقویم برای مشتریان سازمانی.',
  },
  {
    title: 'مهندس پردازش زبان طبیعی (Mid-Level)',
    company: 'شرکت تحلیل رسانه‌های اجتماعی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Mid',
    salaryMinM: 46,
    salaryMaxM: 64,
    daysAgo: 40,
    skills: ['NLP', 'Transformers', 'Fine-tuning', 'LoRA', 'Python'],
    topics: ['llm_core', 'finetuning_peft'],
    summary: 'تحلیل احساسات، خلاصه‌سازی اخبار و دسته‌بندی خودکار محتوای فارسی با مدل‌های ترنسفورمر.',
  },
  {
    title: 'مهندس هوش مصنوعی و جست‌وجوی معنایی',
    company: 'پلتفرم املاک و نیازمندی‌ها',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Mid',
    salaryMinM: 52,
    salaryMaxM: 72,
    daysAgo: 43,
    skills: ['Embedding', 'Qdrant', 'RAG', 'Python', 'Elasticsearch'],
    topics: ['rag_vector'],
    summary: 'ارتقای موتور جست‌وجوی آگهی‌ها با بردارسازی متون و درک نیت کاربر.',
  },
  {
    title: 'توسعه‌دهنده پایتون و LLM (توافقی)',
    company: 'شرکت مشاوره مدیریت و فناوری',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Junior',
    salaryMinM: null,
    salaryMaxM: null,
    daysAgo: 45,
    skills: ['Python', 'LangChain', 'RAG', 'SQL'],
    topics: ['llm_core', 'rag_vector'],
    summary: 'پیاده‌سازی ابزارهای داخلی خلاصه‌سازی گزارش‌ها و نگارش مکاتبات اداری.',
  },
  {
    title: 'سرپرست تیم یادگیری عمیق و Fine-tuning',
    company: 'شرکت هوش مصنوعی سازمانی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Lead',
    salaryMinM: 125,
    salaryMaxM: 165,
    daysAgo: 48,
    skills: ['Fine-tuning', 'PEFT', 'DeepSpeed', 'PyTorch', 'LLMOps'],
    topics: ['finetuning_peft', 'hybrid_enterprise'],
    summary: 'مدیریت پروژه ساخت مدل زبانی اختصاصی سازمانی، آماده‌سازی داده‌های تخصصی و بهینه‌سازی آموزش.',
  },
  {
    title: 'مهندس GraphRAG و پایگاه‌داده گرافی',
    company: 'شرکت کشف تقلب مالی (Anti-Fraud)',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Senior',
    salaryMinM: 94,
    salaryMaxM: 124,
    daysAgo: 52,
    skills: ['GraphRAG', 'Neo4j', 'LLM', 'Python', 'Knowledge Graph'],
    topics: ['multimodal_graphrag', 'rag_vector'],
    summary: 'مدل‌سازی روابط تراکنش‌های بانکی در گراف دانش و اتصال آن به مدل‌های زبانی برای تحلیل ریسک.',
  },
  {
    title: 'مهندس هوش مصنوعی لبه (Edge AI / SLM)',
    company: 'شرکت اینترنت اشیا و صنعت هوشمند',
    board: 'JobVision',
    city: 'تبریز',
    workMode: 'حضوری',
    seniority: 'Mid',
    salaryMinM: 42,
    salaryMaxM: 58,
    daysAgo: 55,
    skills: ['Edge AI', 'SLM', 'ONNX', 'Quantization', 'C++', 'Python'],
    topics: ['slm_edge'],
    summary: 'اجرای آفلاین مدل‌های سبک هوش مصنوعی روی بردهای صنعتی با محدودیت حافظه و توان.',
  },
  {
    title: 'مهندس یادگیری ماشین جونیور',
    company: 'شرکت فناوری آموزشی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Junior',
    salaryMinM: 28,
    salaryMaxM: 40,
    daysAgo: 58,
    skills: ['Python', 'LLM', 'RAG', 'Chroma', 'FastAPI'],
    topics: ['llm_core', 'rag_vector'],
    summary: 'توسعه دستیار پاسخ‌گویی به سوالات درسی و تمرین‌های برنامه‌نویسی.',
  },
  {
    title: 'متخصص هوش مصنوعی (Multimodal & Audio)',
    company: 'مرکز تماس هوشمند ابری',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Mid',
    salaryMinM: 55,
    salaryMaxM: 74,
    daysAgo: 61,
    skills: ['Multimodal', 'Whisper', 'LLM', 'RAG', 'Fine-tuning'],
    topics: ['multimodal_graphrag', 'llm_core'],
    summary: 'تبدیل گفتار تماس‌های مشتریان به متن، ارزیابی خودکار کیفیت مکالمه و خلاصه‌سازی.',
  },
  {
    title: 'مهندس ارشد LLM و Agent (توافقی)',
    company: 'استارتاپ فین‌تک و رمزارز',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'دورکاری',
    seniority: 'Senior',
    salaryMinM: null,
    salaryMaxM: null,
    daysAgo: 64,
    skills: ['Agentic AI', 'LangGraph', 'LLM', 'Python', 'API'],
    topics: ['agentic_ai', 'llm_core'],
    summary: 'طراحی ایجنت تحلیلگر اخبار بازارهای مالی و ارائه هشدارهای هوشمند به معامله‌گران.',
  },
  {
    title: 'توسعه‌دهنده سیستم‌های RAG و چت‌بات',
    company: 'شرکت بیمه و فناوری مالی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Mid',
    salaryMinM: 48,
    salaryMaxM: 66,
    daysAgo: 68,
    skills: ['RAG', 'LlamaIndex', 'Milvus', 'Python', 'Docker'],
    topics: ['rag_vector', 'hybrid_enterprise'],
    summary: 'ساخت دستیار هوشمند قوانین بیمه با قابلیت ارجاع دقیق به شماره ماده و تبصره.',
  },
  {
    title: 'مهندس ارشد Fine-tuning و یادگیری عمیق',
    company: 'پلتفرم خدمات ابری و هوش مصنوعی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'ترکیبی',
    seniority: 'Senior',
    salaryMinM: 92,
    salaryMaxM: 126,
    daysAgo: 72,
    skills: ['Fine-tuning', 'LoRA', 'PEFT', 'vLLM', 'PyTorch', 'CUDA'],
    topics: ['finetuning_peft', 'slm_edge'],
    summary: 'تنظیم دقیق و سرویس‌دهی مدل‌های متن‌باز Qwen و Llama روی زیرساخت داخلی برای مشتریان B2B.',
  },
  {
    title: 'مهندس هوش مصنوعی (NLP & RAG)',
    company: 'شرکت تولید نرم‌افزار حقوقی',
    board: 'JobVision',
    city: 'مشهد',
    workMode: 'دورکاری',
    seniority: 'Mid',
    salaryMinM: 44,
    salaryMaxM: 60,
    daysAgo: 76,
    skills: ['RAG', 'NLP', 'Chunking', 'Chroma', 'Python'],
    topics: ['rag_vector', 'llm_core'],
    summary: 'توسعه سیستم جست‌وجوی هوشمند در آرای قضایی و قراردادهای تجاری.',
  },
  {
    title: 'معمار راه‌حل‌های هوش مصنوعی (AI Architect)',
    company: 'هلدینگ فناوری و مخابرات',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Lead',
    salaryMinM: 130,
    salaryMaxM: 168,
    daysAgo: 80,
    skills: ['Hybrid Enterprise', 'LLMOps', 'RAG', 'Fine-tuning', 'Security'],
    topics: ['hybrid_enterprise', 'llm_core'],
    summary: 'طراحی معماری امن و مقیاس‌پذیر برای استفاده سازمان از مدل‌های زبانی با حفظ محرمانگی داده‌ها.',
  },
  {
    title: 'کارشناس هوش مصنوعی و پرامپت (جونیور)',
    company: 'آژانس محتوا و بازاریابی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'دورکاری',
    seniority: 'Junior',
    salaryMinM: 25,
    salaryMaxM: 36,
    daysAgo: 83,
    skills: ['LLM', 'Prompt Engineering', 'Python', 'API'],
    topics: ['llm_core'],
    summary: 'خودکارسازی تولید و ترجمه تخصصی محتوا با استفاده از API مدل‌های زبانی.',
  },
  {
    title: 'مهندس پردازش متن و RAG (توافقی)',
    company: 'شرکت نرم‌افزاری بانکی',
    board: 'JobVision',
    city: 'تهران',
    workMode: 'حضوری',
    seniority: 'Mid',
    salaryMinM: null,
    salaryMaxM: null,
    daysAgo: 87,
    skills: ['RAG', 'Embedding', 'Milvus', 'Python'],
    topics: ['rag_vector'],
    summary: 'توسعه سامانه مدیریت دانش سازمانی جهت یافتن سوابق پروژه‌ها از میان ایمیل‌ها و گزارش‌ها.',
  },
];

export const BENCHMARK_JOBS: JobRecord[] = BENCHMARK_SEEDS.map((seed, idx) => ({
  id: `bm-${idx + 1}`,
  title: seed.title,
  company: seed.company,
  board: seed.board,
  city: seed.city,
  workMode: seed.workMode,
  seniority: seed.seniority,
  salaryMinM: seed.salaryMinM,
  salaryMaxM: seed.salaryMaxM,
  salaryRawText:
    seed.salaryMinM && seed.salaryMaxM
      ? `${seed.salaryMinM} تا ${seed.salaryMaxM} میلیون تومان`
      : 'توافقی (در آگهی ذکر نشده)',
  postedDate: isoDateDaysAgo(seed.daysAgo),
  daysAgo: seed.daysAgo,
  skills: seed.skills,
  matchedTopics: seed.topics,
  url: 'https://jobvision.ir/jobs',
  summary: seed.summary,
}));

function toEnglishDigits(str: string): string {
  const fa = '۰۱۲۳۴۵۶۷۸۹';
  const ar = '٠١٢٣٤٥٦٧٨٩';
  return str
    .replace(/[۰-۹]/g, (d) => String(fa.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(ar.indexOf(d)));
}

function normalizeSeniority(raw: unknown, title = ''): SeniorityLevel {
  const s = `${String(raw ?? '')} ${title}`.toLowerCase();
  if (/(lead|head|architect|مدیر|سرپرست|معمار|principal)/i.test(s)) return 'Lead';
  if (/(senior|ارشد|سینیور|خبره)/i.test(s)) return 'Senior';
  if (/(junior|intern|کارآموز|تازه‌کار|جونیور|مبتدی)/i.test(s)) return 'Junior';
  return 'Mid';
}

function normalizeWorkMode(raw: unknown, isRemote?: boolean): WorkMode {
  if (isRemote) return 'دورکاری';
  const s = String(raw ?? '').toLowerCase();
  if (/(remote|دورکار)/i.test(s)) return 'دورکاری';
  if (/(hybrid|ترکیب|هیبرید)/i.test(s)) return 'ترکیبی';
  return 'حضوری';
}

function parseSalaryFromText(text: string): { min: number | null; max: number | null } {
  const clean = toEnglishDigits(text).replace(/,/g, '');
  const nums = clean.match(/\d+(\.\d+)?/g)?.map(Number) ?? [];
  if (nums.length === 0) return { min: null, max: null };
  // Convert raw Tomans (e.g. 60000000) or Rials (600000000) to Million Toman
  const normalized = nums
    .map((n) => {
      if (n >= 100_000_000) return Math.round(n / 10_000_000); // Rial -> M Toman
      if (n >= 1_000_000) return Math.round(n / 1_000_000); // Toman -> M Toman
      return Math.round(n);
    })
    .filter((n) => n >= 8 && n <= 400);

  if (normalized.length === 0) return { min: null, max: null };
  if (normalized.length === 1) return { min: normalized[0], max: normalized[0] };
  return { min: Math.min(normalized[0], normalized[1]), max: Math.max(normalized[0], normalized[1]) };
}

function computeDaysAgo(dateStr: unknown): { iso: string; daysAgo: number } {
  const now = new Date();
  if (typeof dateStr === 'string' && dateStr.trim()) {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      const diff = Math.max(0, Math.round((now.getTime() - parsed.getTime()) / 86400000));
      return { iso: parsed.toISOString().slice(0, 10), daysAgo: diff };
    }
    const faDigits = toEnglishDigits(dateStr);
    const daysMatch = faDigits.match(/(\d+)\s*(روز|day)/i);
    if (daysMatch) {
      const d = Number(daysMatch[1]);
      return { iso: new Date(now.getTime() - d * 86400000).toISOString().slice(0, 10), daysAgo: d };
    }
    const weeksMatch = faDigits.match(/(\d+)\s*(هفته|week)/i);
    if (weeksMatch) {
      const d = Number(weeksMatch[1]) * 7;
      return { iso: new Date(now.getTime() - d * 86400000).toISOString().slice(0, 10), daysAgo: d };
    }
    const monthsMatch = faDigits.match(/(\d+)\s*(ماه|month)/i);
    if (monthsMatch) {
      const d = Number(monthsMatch[1]) * 30;
      return { iso: new Date(now.getTime() - d * 86400000).toISOString().slice(0, 10), daysAgo: d };
    }
  }
  return { iso: now.toISOString().slice(0, 10), daysAgo: 0 };
}

/**
 * Parses:
 * 1) Normalized `jobs_dataset.json` produced by `02_jobvision_scraper.py`
 * 2) Raw JobVision API JSON (`data.jobPosts` or `jobPosts` from `candidateapi.jobvision.ir/api/v1/JobPost/List`)
 * 3) Full browser `.har` archive containing `JobPost/List` responses
 * 4) CSV exported by the Python collector
 */
export function parseUploadedJobs(rawText: string, fileName = 'data.json'): { jobs: JobRecord[]; error?: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { jobs: [], error: 'فایل یا متن ورودی خالی است.' };
  }

  // Try JSON / HAR first
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      let items: Record<string, unknown>[] = [];

      if (Array.isArray(parsed)) {
        items = parsed;
      } else if (parsed?.log?.entries && Array.isArray(parsed.log.entries)) {
        // Browser HAR archive: extract all JobPost/List JSON responses automatically
        const seen = new Set<string>();
        for (const entry of parsed.log.entries) {
          const url = String(entry?.request?.url ?? '').toLowerCase();
          if (!url.includes('jobpost/list')) continue;
          const bodyText = entry?.response?.content?.text;
          if (typeof bodyText !== 'string' || !bodyText.trim()) continue;
          try {
            const inner = JSON.parse(bodyText);
            const posts = inner?.data?.jobPosts ?? inner?.jobPosts ?? [];
            if (Array.isArray(posts)) {
              for (const post of posts) {
                const pid = String(post?.id ?? '');
                if (pid && !seen.has(pid)) {
                  seen.add(pid);
                  items.push(post);
                }
              }
            }
          } catch {
            // Skip malformed entry
          }
        }
        if (items.length === 0) {
          return {
            jobs: [],
            error: 'در این فایل HAR هیچ پاسخ JobPost/List با داده شغلی پیدا نشد. ابتدا در صفحه jobvision.ir/jobs جست‌وجو کنید و سپس HAR بگیرید.',
          };
        }
      } else if (parsed?.data?.jobPosts && Array.isArray(parsed.data.jobPosts)) {
        items = parsed.data.jobPosts;
      } else if (parsed?.jobPosts && Array.isArray(parsed.jobPosts)) {
        items = parsed.jobPosts;
      } else if (parsed?.jobs && Array.isArray(parsed.jobs)) {
        items = parsed.jobs;
      } else {
        return {
          jobs: [],
          error: 'ساختار JSON شناخته نشد. لطفاً خروجی اسکریپت، پاسخ JobPost/List یا فایل HAR جاب‌ویژن را وارد کنید.',
        };
      }

      const records: JobRecord[] = items.map((item, idx) => {
        const title = String(item.title ?? item.rawTitle ?? item.jobTitle ?? 'موقعیت شغلی');
        const companyObj = item.company as Record<string, unknown> | string | undefined;
        const company =
          typeof companyObj === 'string'
            ? companyObj
            : String(companyObj?.nameFa ?? companyObj?.nameEn ?? item.companyName ?? 'شرکت ثبت‌شده');

        const locObj = item.location as Record<string, unknown> | undefined;
        const city = String(
          item.city ??
            (locObj?.city as Record<string, unknown> | undefined)?.titleFa ??
            (locObj?.province as Record<string, unknown> | undefined)?.titleFa ??
            locObj?.cityName ??
            'تهران'
        );

        const salaryObj = item.salary as Record<string, unknown> | string | null | undefined;
        const salaryText =
          typeof salaryObj === 'string'
            ? salaryObj
            : String(salaryObj?.titleFa ?? item.salaryRawText ?? item.salary_text ?? '');

        let salaryMinM: number | null =
          typeof item.salaryMinM === 'number'
            ? item.salaryMinM
            : typeof item.salary_min_m === 'number'
              ? item.salary_min_m
              : typeof (salaryObj as Record<string, unknown> | null)?.min === 'number' &&
                  Number((salaryObj as Record<string, unknown>).min) > 0
                ? Number((salaryObj as Record<string, unknown>).min)
                : null;
        let salaryMaxM: number | null =
          typeof item.salaryMaxM === 'number'
            ? item.salaryMaxM
            : typeof item.salary_max_m === 'number'
              ? item.salary_max_m
              : typeof (salaryObj as Record<string, unknown> | null)?.max === 'number' &&
                  Number((salaryObj as Record<string, unknown>).max) > 0
                ? Number((salaryObj as Record<string, unknown>).max)
                : null;

        if (salaryMinM === null && salaryText) {
          const extracted = parseSalaryFromText(salaryText);
          salaryMinM = extracted.min;
          salaryMaxM = extracted.max;
        }
        if (salaryMinM !== null && salaryMaxM === null) salaryMaxM = salaryMinM;
        if (salaryMaxM !== null && salaryMinM === null) salaryMinM = salaryMaxM;

        const firstAct = item.firstActivationTime as Record<string, unknown> | undefined;
        const actObj = item.activationTime as Record<string, unknown> | string | undefined;
        const rawDate =
          item.postedDate ??
          item.posted_date ??
          firstAct?.date ??
          (typeof actObj === 'object' ? actObj?.date ?? actObj?.beautifyFa : actObj);
        const passedDays =
          typeof item.daysAgo === 'number'
            ? item.daysAgo
            : typeof (actObj as Record<string, unknown> | undefined)?.passedDays === 'number'
              ? Number((actObj as Record<string, unknown>).passedDays)
              : null;

        const computedDate = computeDaysAgo(rawDate);
        const iso = typeof item.postedDate === 'string' ? item.postedDate : computedDate.iso;
        const daysAgo = passedDays !== null ? passedDays : computedDate.daysAgo;

        const propsObj = item.properties as Record<string, unknown> | undefined;
        const workTypeObj = item.workType as Record<string, unknown> | string | undefined;
        const workTypeStr =
          typeof workTypeObj === 'string' ? workTypeObj : String(workTypeObj?.titleFa ?? '');
        const labelsArr = Array.isArray(item.labels) ? item.labels.map(String) : [];

        const seniorityObj = item.seniorityLevel as Record<string, unknown> | string | undefined;
        const seniorityRaw =
          item.seniority ??
          (typeof seniorityObj === 'string'
            ? seniorityObj
            : `${String(seniorityObj?.titleFa ?? '')} ${String(seniorityObj?.titleEn ?? '')}`);

        const rawSkills: string[] = Array.isArray(item.skills)
          ? item.skills.map((s) => (typeof s === 'string' ? s : String((s as Record<string, unknown>)?.titleFa ?? '')))
          : typeof item.skills === 'string'
            ? item.skills.split(/[،,|;]/).map((s) => s.trim()).filter(Boolean)
            : [];

        if (Array.isArray(item.jobCategories)) {
          for (const cat of item.jobCategories) {
            const cTitle = (cat as Record<string, unknown>)?.titleFa;
            if (typeof cTitle === 'string' && cTitle && !rawSkills.includes(cTitle)) {
              rawSkills.push(cTitle);
            }
          }
        }
        for (const lbl of labelsArr) {
          if (lbl && !rawSkills.includes(lbl)) rawSkills.push(lbl);
        }

        const industryObj = item.industry as Record<string, unknown> | string | undefined;
        const industryStr =
          typeof industryObj === 'string' ? industryObj : String(industryObj?.titleFa ?? '');

        const summary =
          String(item.summary ?? item.description ?? item.rawDescription ?? '').slice(0, 320) ||
          [industryStr ? `صنعت: ${industryStr}` : '', workTypeStr ? `نوع همکاری: ${workTypeStr}` : '']
            .filter(Boolean)
            .join(' · ');

        const combinedText = `${title} ${rawSkills.join(' ')} ${summary}`;
        const matchedTopics = detectTopicsFromText(combinedText);

        const idVal = String(item.id ?? item.jobPostId ?? `imp-${idx + 1}`);
        const url =
          typeof item.url === 'string' && item.url.startsWith('http')
            ? item.url
            : item.id
              ? `https://jobvision.ir/jobs/${item.id}`
              : 'https://jobvision.ir/jobs';

        return {
          id: idVal,
          title,
          company,
          board: (item.board as JobRecord['board']) ?? 'JobVision',
          city,
          workMode: normalizeWorkMode(
            `${String(item.workMode ?? item.work_mode ?? workTypeStr)} ${labelsArr.join(' ')}`,
            Boolean(item.isRemote ?? propsObj?.isRemote)
          ),
          seniority: normalizeSeniority(seniorityRaw, title),
          salaryMinM,
          salaryMaxM,
          salaryRawText:
            salaryText ||
            (salaryMinM && salaryMaxM ? `${salaryMinM} تا ${salaryMaxM} میلیون تومان` : 'توافقی'),
          postedDate: iso,
          daysAgo,
          skills: rawSkills.length > 0 ? rawSkills : ['JobVision'],
          matchedTopics,
          url,
          summary: summary || 'استخراج‌شده از فایل ورودی کاربر',
        };
      });

      if (records.length === 0) {
        return { jobs: [], error: 'هیچ رکوردی در فایل JSON پیدا نشد.' };
      }

      return { jobs: records };
    } catch {
      return { jobs: [], error: `خطا در خواندن JSON فایل ${fileName}. لطفاً ساختار فایل را بررسی کنید.` };
    }
  }

  // Fallback: simple CSV parser
  try {
    const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      return { jobs: [], error: 'فایل CSV حداقل باید شامل سطر سرستون و یک ردیف داده باشد.' };
    }
    const headers = lines[0].split(',').map((h) => h.replace(/^"|"$/g, '').trim().toLowerCase());
    const getCol = (cols: string[], names: string[]): string => {
      for (const n of names) {
        const i = headers.indexOf(n);
        if (i !== -1 && cols[i] !== undefined) return cols[i].replace(/^"|"$/g, '').trim();
      }
      return '';
    };

    const jobs: JobRecord[] = lines.slice(1).map((line, idx) => {
      const cols = line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
      const title = getCol(cols, ['title', 'rawtitle', 'job_title']) || 'موقعیت شغلی';
      const company = getCol(cols, ['company', 'company_name']) || 'نامشخص';
      const city = getCol(cols, ['city', 'location']) || 'تهران';
      const salaryMinStr = getCol(cols, ['salary_min_m', 'salaryminm']);
      const salaryMaxStr = getCol(cols, ['salary_max_m', 'salarymaxm']);
      const salaryRaw = getCol(cols, ['salary_raw_text', 'salaryrawtext', 'salary']);
      let minM = salaryMinStr ? Number(salaryMinStr) : null;
      let maxM = salaryMaxStr ? Number(salaryMaxStr) : null;
      if ((minM === null || Number.isNaN(minM)) && salaryRaw) {
        const parsed = parseSalaryFromText(salaryRaw);
        minM = parsed.min;
        maxM = parsed.max;
      }
      const posted = getCol(cols, ['posted_date', 'posteddate', 'date']);
      const { iso, daysAgo } = computeDaysAgo(posted);
      const skillsRaw = getCol(cols, ['skills', 'tags']);
      const skills = skillsRaw ? skillsRaw.split(/[;|،]/).map((s) => s.trim()).filter(Boolean) : ['LLM'];
      const summary = getCol(cols, ['summary', 'description']);
      const url = getCol(cols, ['url', 'link']) || 'https://jobvision.ir/jobs';

      return {
        id: getCol(cols, ['id']) || `csv-${idx + 1}`,
        title,
        company,
        board: 'JobVision',
        city,
        workMode: normalizeWorkMode(getCol(cols, ['work_mode', 'workmode'])),
        seniority: normalizeSeniority(getCol(cols, ['seniority', 'level']), title),
        salaryMinM: Number.isNaN(minM) ? null : minM,
        salaryMaxM: Number.isNaN(maxM) ? null : maxM,
        salaryRawText: salaryRaw || (minM && maxM ? `${minM} تا ${maxM} میلیون تومان` : 'توافقی'),
        postedDate: iso,
        daysAgo,
        skills,
        matchedTopics: detectTopicsFromText(`${title} ${skills.join(' ')} ${summary}`),
        url,
        summary: summary || 'واردشده از فایل CSV',
      };
    });

    return { jobs };
  } catch {
    return { jobs: [], error: 'خطا در تجزیه فایل CSV.' };
  }
}
