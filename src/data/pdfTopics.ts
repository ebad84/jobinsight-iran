import { PdfTopicCluster, PdfTopicId } from '../types/jobs';

export const ATTACHED_PDF_PATH = '/assets/aistudio/LLM__RAG___Fine-tuning_47cd2f20.pdf';

export const PDF_TOPIC_CLUSTERS: PdfTopicCluster[] = [
  {
    id: 'llm_core',
    slideNumbers: 'اسلاید ۱، ۲، ۸',
    titleFa: 'مدل‌های زبانی بزرگ (Base LLMs)',
    titleEn: 'Large Language Models & Transformers',
    summaryFa:
      'شبکه‌های عصبی عمیق مبتنی بر معماری Transformer، پیش‌آموزش (Pre-training)، مدیریت Context، کنترل توهم (Hallucination) و توسعه دستیارهای کدنویسی و تولید محتوا.',
    searchKeywordsEn: ['LLM', 'Large Language Model', 'Transformer', 'NLP', 'GenAI', 'Generative AI', 'OpenAI API', 'vLLM'],
    searchKeywordsFa: ['مدل زبانی', 'پردازش زبان طبیعی', 'هوش مصنوعی مولد', 'مهندس هوش مصنوعی'],
    iranianJobTitles: [
      'مهندس هوش مصنوعی (AI / LLM Engineer)',
      'متخصص پردازش زبان طبیعی (NLP Engineer)',
      'توسعه‌دهنده هوش مصنوعی مولد (GenAI Developer)',
    ],
    coreTools: ['Python', 'PyTorch', 'Transformers', 'vLLM', 'FastAPI', 'OpenAI / Gemini / Ollama'],
  },
  {
    id: 'rag_vector',
    slideNumbers: 'اسلاید ۳، ۵، ۶، ۸',
    titleFa: 'معماری RAG و پایگاه‌داده‌های برداری',
    titleEn: 'RAG, Chunking, Embedding & Vector DB',
    summaryFa:
      'اتصال LLM به اسناد زنده و خصوصی سازمان بدون تغییر وزن‌ها؛ شامل تقطیر متن (Chunking)، بردارسازی (Embedding)، ذخیره‌سازی در پایگاه‌داده برداری و بازیابی دقیق با ارجاع به منبع.',
    searchKeywordsEn: ['RAG', 'LangChain', 'LlamaIndex', 'Vector Database', 'Milvus', 'Pinecone', 'Chroma', 'Qdrant', 'Embedding'],
    searchKeywordsFa: ['پایگاه داده برداری', 'جستجوی معنایی', 'چت‌بات سازمانی', 'دستیار هوشمند اسناد'],
    iranianJobTitles: [
      'مهندس پیاده‌سازی RAG و چت‌بات سازمانی',
      'توسعه‌دهنده LangChain / LlamaIndex',
      'مهندس جستجوی معنایی و پایگاه‌داده برداری',
    ],
    coreTools: ['LangChain', 'LlamaIndex', 'ChromaDB', 'Milvus', 'Qdrant', 'Pinecone', 'Elasticsearch'],
  },
  {
    id: 'finetuning_peft',
    slideNumbers: 'اسلاید ۴، ۵، ۶، ۹',
    titleFa: 'تنظیم دقیق (Fine-tuning) و PEFT / LoRA',
    titleEn: 'Fine-tuning, LoRA, QLoRA & PEFT',
    summaryFa:
      'بازآموزی مدل‌های پایه روی دیتاست‌های تخصصی (پزشکی، مالی، امنیت سایبری) با حفظ وزن‌های اصلی از طریق تکنیک‌های بهینه PEFT و LoRA برای کاهش هزینه GPU.',
    searchKeywordsEn: ['Fine-tuning', 'LoRA', 'QLoRA', 'PEFT', 'HuggingFace', 'DeepSpeed', 'Unsloth', 'RLHF', 'SFT'],
    searchKeywordsFa: ['فاین تیون', 'تنظیم دقیق مدل', 'یادگیری عمیق', 'آموزش مدل زبانی'],
    iranianJobTitles: [
      'مهندس یادگیری عمیق و Fine-tuning مدل‌های زبانی',
      'پژوهشگر هوش مصنوعی (AI Research Engineer)',
      'مهندس MLOps و آموزش مدل روی GPU',
    ],
    coreTools: ['HuggingFace TRL', 'PEFT / LoRA', 'DeepSpeed', 'Unsloth', 'PyTorch CUDA', 'Weights & Biases'],
  },
  {
    id: 'hybrid_enterprise',
    slideNumbers: 'اسلاید ۶، ۸، ۱۱',
    titleFa: 'معماری ترکیبی سازمانی (Hybrid RAG + FT)',
    titleEn: 'Hybrid Enterprise AI & LLMOps',
    summaryFa:
      'ترکیب Fine-tuning برای تسلط بر لحن و اصطلاحات تخصصی (بانکی، حقوقی، بیمه) با اتصال به RAG برای دسترسی لحظه‌ای به اسناد و بخشنامه‌های زنده.',
    searchKeywordsEn: ['LLMOps', 'MLOps', 'AI Architect', 'Enterprise AI', 'LangFuse', 'Ragas', 'Evaluation'],
    searchKeywordsFa: ['معمار هوش مصنوعی', 'مدیریت دانش سازمانی', 'ارزیابی مدل زبانی', 'زیرساخت هوش مصنوعی'],
    iranianJobTitles: [
      'معمار سیستم‌های هوش مصنوعی (AI Solutions Architect)',
      'سرپرست تیم هوش مصنوعی و LLMOps',
      'مهندس ارشد محصولات بانکی و مالی هوشمند',
    ],
    coreTools: ['Docker / Kubernetes', 'LangSmith / LangFuse', 'Ragas', 'Triton / TGI', 'Ray'],
  },
  {
    id: 'agentic_ai',
    slideNumbers: 'اسلاید ۱۰، ۱۲، ۱۴',
    titleFa: 'ایجنت‌های هوشمند (Agentic AI)',
    titleEn: 'Agentic AI, Tool Use & Autonomous Workflows',
    summaryFa:
      'گذر از پاسخ‌گویی ساده به اقدام خودکار؛ برنامه‌ریزی چندمرحله‌ای، فراخوانی ابزارها (Tool Calling) و اتصال به ایمیل، تقویم، CRM و نرم‌افزارهای مالی.',
    searchKeywordsEn: ['Agentic AI', 'AI Agent', 'LangGraph', 'CrewAI', 'AutoGen', 'MCP', 'Function Calling', 'n8n'],
    searchKeywordsFa: ['ایجنت هوشمند', 'عامل هوشمند', 'اتوماسیون هوشمند', 'سیستم عاملی'],
    iranianJobTitles: [
      'توسعه‌دهنده AI Agent و LangGraph',
      'مهندس اتوماسیون هوشمند و جریان‌های کاری AI',
      'مهندس سیستم‌های چندعاملی (Multi-Agent Engineer)',
    ],
    coreTools: ['LangGraph', 'CrewAI', 'AutoGen', 'MCP (Model Context Protocol)', 'n8n', 'PydanticAI'],
  },
  {
    id: 'multimodal_graphrag',
    slideNumbers: 'اسلاید ۱۰، ۱۴',
    titleFa: 'چندرسانه‌ای (Multimodal) و GraphRAG',
    titleEn: 'Multimodal AI, VLM & GraphRAG',
    summaryFa:
      'جست‌وجو و استدلال هم‌زمان روی متن، تصویر، صوت و ویدیو (از جمله تصاویر پزشکی MRI) در کنار درک روابط پیچیده مفاهیم روی گراف دانش (Knowledge Graph).',
    searchKeywordsEn: ['Multimodal', 'GraphRAG', 'VLM', 'Knowledge Graph', 'Neo4j', 'Whisper', 'OCR', 'Computer Vision'],
    searchKeywordsFa: ['چندرسانه‌ای', 'گراف دانش', 'پردازش صوت و تصویر', 'تبدیل گفتار به متن'],
    iranianJobTitles: [
      'مهندس هوش مصنوعی چندرسانه‌ای (Multimodal / VLM)',
      'متخصص گراف دانش و GraphRAG',
      'مهندس پردازش تصویر و زبان (Vision-Language)',
    ],
    coreTools: ['Neo4j', 'Microsoft GraphRAG', 'Whisper / TTS', 'CLIP / Qwen-VL', 'OpenCV'],
  },
  {
    id: 'slm_edge',
    slideNumbers: 'اسلاید ۹، ۱۰، ۱۳، ۱۴',
    titleFa: 'مدل‌های کوچک (SLMs) و هوش مصنوعی لبه (Edge AI)',
    titleEn: 'Small Language Models, Quantization & Edge AI',
    summaryFa:
      'کوچک‌سازی، کوانتیزاسیون و تنظیم دقیق مدل‌های سبک برای اجرای سریع، ارزان و آفلاین روی لپ‌تاپ، موبایل، سخت‌افزارهای محلی و سیستم‌های تعبیه‌شده.',
    searchKeywordsEn: ['SLM', 'Edge AI', 'Quantization', 'GGUF', 'ONNX', 'TensorRT', 'llama.cpp', 'Ollama'],
    searchKeywordsFa: ['هوش مصنوعی لبه', 'بهینه‌سازی استنتاج', 'مدل سبک آفلاین', 'کوانتیزاسیون'],
    iranianJobTitles: [
      'مهندس بهینه‌سازی مدل و استنتاج (Inference Engineer)',
      'مهندس Edge AI و اجرای آفلاین مدل‌ها',
      'توسعه‌دهنده سیستم‌های نهفته هوشمند',
    ],
    coreTools: ['llama.cpp', 'ONNX Runtime', 'TensorRT-LLM', 'GGUF / AWQ / GPTQ', 'C++ / Rust / Python'],
  },
];

export const TOPIC_MAP: Record<PdfTopicId, PdfTopicCluster> = PDF_TOPIC_CLUSTERS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PdfTopicId, PdfTopicCluster>
);

export function detectTopicsFromText(text: string): PdfTopicId[] {
  const normalized = text.toLowerCase();
  const matched: PdfTopicId[] = [];

  for (const cluster of PDF_TOPIC_CLUSTERS) {
    const keywords = [
      ...cluster.searchKeywordsEn,
      ...cluster.searchKeywordsFa,
      ...cluster.coreTools,
    ];
    const hit = keywords.some((kw) => normalized.includes(kw.toLowerCase()));
    if (hit) {
      matched.push(cluster.id);
    }
  }

  return matched.length > 0 ? matched : ['llm_core'];
}
