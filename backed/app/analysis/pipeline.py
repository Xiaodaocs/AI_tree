from typing import Any

import structlog
from openai import AsyncOpenAI

from app.models.dynamic_category import DynamicCategory
from app.models.branch_creation_log import BranchCreationLog

logger = structlog.get_logger()

DYNAMIC_SIMILARITY_THRESHOLD = 0.70
DYNAMIC_CATEGORY_COLORS = [
    "#F87171", "#FB923C", "#FBBF24", "#A3E635", "#34D399",
    "#22D3EE", "#60A5FA", "#818CF8", "#C084FC", "#F472B6",
    "#FB7185", "#E879F9", "#2DD4BF", "#FBA8C4", "#93C5FD",
]


class AnalysisPipeline:
    def __init__(self, session_factory=None):
        self.classifier = Classifier()
        self.scorer = Scorer()
        self.correlator = Correlator()
        self.embedder = Embedder()
        self.deduplicator = Deduplicator()
        self.layout_engine = LayoutEngine()
        self.summarizer = Summarizer()
        self.tag_generator = TagGenerator()
        self.dynamic_classifier = DynamicClassifier(session_factory) if session_factory else None

    async def run(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        classified = await self.classifier.classify_batch(events)
        scored = await self.scorer.score_batch(classified)
        tagged = await self.tag_generator.generate_tags_batch(scored)
        embedded = await self.embedder.embed_batch(tagged)

        if self.dynamic_classifier:
            embedded = await self._dynamic_classify(embedded)

        summarized = []
        for event in embedded:
            if self._should_summarize(event):
                summarized.append(await self.summarizer.summarize(event))
            else:
                summarized.append(event)

        logger.info("Analysis pipeline complete", input=len(events), output=len(summarized))
        return summarized

    def _should_summarize(self, event: dict[str, Any]) -> bool:
        return True

    async def _dynamic_classify(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        FALLBACK_CATEGORIES = {"other_text", "image_gen", "text_to_video", "code"}

        for event in events:
            trunk = event.get("trunk", "text")
            cat = event.get("category", "")

            if cat not in FALLBACK_CATEGORIES:
                continue

            is_ai = await self.dynamic_classifier.is_ai_related(event)
            if not is_ai:
                logger.info(
                    "Skipped non-AI article in dynamic classify",
                    title=event.get("title", "")[:50],
                )
                continue

            matched = await self.dynamic_classifier.classify(event, trunk)
            if matched:
                event["category"] = matched
                event["_dynamic_category"] = True
                continue

            result = await self.dynamic_classifier.create_new_category(event, trunk)
            if result:
                category_path, log_info = result
                event["category"] = category_path
                event["_dynamic_category"] = True

                if log_info:
                    await self.dynamic_classifier.write_creation_log(log_info, event)

                logger.info(
                    "New dynamic branch created",
                    trunk=trunk,
                    category=category_path,
                    title=event.get("title", "")[:50],
                )

        return events


class Classifier:
    TRUNK_KEYWORDS = {
        "text": [
            "language model", "llm", "transformer", "attention", "gpt", "bert", "llama",
            "mistral", "claude", "gemini", "fine-tuning", "prompt", "token", "inference",
            "chatbot", "nlp", "reasoning", "chain-of-thought", "rag", "retrieval",
            "text generation", "summarization", "translation", "openai", "deepseek",
            "qwen", "yi", "moonshot", "zhipu", "baichuan", "chatglm", "ernie",
            "text-to-text", "language understanding", "machine translation",
        ],
        "image": [
            "image generation", "text-to-image", "stable diffusion", "midjourney",
            "dall-e", "flux", "image model", "gan", "diffusion model", "image synthesis",
            "visual generation", "image editing", "inpainting", "outpainting",
            "image recognition", "computer vision", "object detection", "segmentation",
            "image classification", "visual question", "vqa", "ocr",
        ],
        "video": [
            "video generation", "text-to-video", "sora", "runway", "pika", "video model",
            "video synthesis", "video editing", "motion generation", "animation",
            "video understanding", "video classification", "video reasoning",
            "frame interpolation", "video prediction", "video diffusion",
        ],
        "other": [
            "code generation", "code completion", "copilot", "codex", "code model",
            "speech recognition", "tts", "text-to-speech", "audio generation",
            "speech synthesis", "music generation", "whisper", "voice model",
            "multimodal", "multimodal model", "vision-language", "world model",
            "embodied", "robotics", "scientific", "biology", "medical", "drug discovery",
            "protein", "weather", "quantum", "reasoning model", "math model",
        ],
    }

    CATEGORY_KEYWORDS = {
        "gpt_series": [
            "gpt", "gpt-4", "gpt-4o", "gpt-4-turbo", "gpt-4.5", "gpt-5",
            "chatgpt", "openai o1", "openai o3", "openai", "chatgpt",
        ],
        "claude_series": [
            "claude", "claude 3", "claude 3.5", "claude 4", "anthropic",
            "claude sonnet", "claude opus", "claude haiku",
        ],
        "gemini_series": [
            "gemini", "gemini 1.5", "gemini 2.0", "gemini pro", "gemini ultra",
            "gemini flash", "google deepmind", "google ai",
        ],
        "llama_series": [
            "llama", "llama 2", "llama 3", "llama 4", "meta ai", "meta llama",
        ],
        "china_llm": [
            "qwen", "qwen2", "qwen2.5", "tongyi", "alibaba ai",
            "deepseek", "deepseek-v2", "deepseek-v3", "deepseek-r1",
            "kimi", "moonshot", "zhipu", "chatglm", "glm", "glm-4",
            "baidu", "ernie", "wenxin", "baichuan", "minimax",
            "bytedance", "doubao", "kuaishou", "kling", "kling",
            "01.ai", "yi model", "sensetime", "tencent hunyuan",
            "chinese llm", "china ai", "chinese ai",
        ],
        "mistral_series": [
            "mistral", "mixtral", "mistral large", "mistral small", "mistral ai",
        ],
        "grok_series": [
            "grok", "grok-1", "grok-2", "grok-3", "xai", "x.ai", "elon musk ai",
        ],
        "command_series": [
            "cohere", "command r", "command r+", "command a", "cohere ai",
        ],
        "image_gen": [
            "stable diffusion", "sd xl", "sd3", "sd 3.5", "stability ai",
            "midjourney", "midjourney v6", "midjourney v7",
            "dall-e", "dall-e 3", "dalle3", "dalle",
            "flux", "flux.1", "flux pro", "black forest labs",
            "adobe firefly", "imagen", "image generation", "text-to-image",
            "image generator", "image synthesis", "ideogram", "leonardo ai",
            "playground ai", "recraft",
        ],
        "image_edit": [
            "segment anything", "sam 2", "controlnet", "ip-adapter",
            "instructpix2pix", "image editing", "image inpainting",
            "image understanding", "vision model", "visual understanding",
            "gpt-4v", "gpt-4 vision", "claude vision", "gemini vision",
        ],
        "image_enhance": [
            "real-esrgan", "gfpgan", "codeformer", "magnific ai",
            "image super-resolution", "image upscaling", "face restoration",
            "image restoration", "image enhancement",
        ],
        "3d_gen": [
            "point-e", "shap-e", "triposr", "luma ai", "meshy",
            "3d generation", "3d model", "3d asset", "3d reconstruction",
            "nerf", "gaussian splatting", "3d gaussian",
        ],
        "text_to_video": [
            "sora", "openai video", "video generation", "text-to-video",
            "runway", "gen-2", "gen-3", "gen-4", "runwayml",
            "pika", "pika labs", "pika 1.0", "pika 2.0",
            "kling", "kuaishou", "veo", "video model",
            "luma dream machine", "cogvideox", "hunyuan video",
            "wan2.1", "open-sora", "vidu", "hailuo",
        ],
        "video_edit": [
            "video editing", "video understanding", "video analysis",
            "heygen", "synthesia", "d-id", "runway act-one",
            "digital human", "video processing", "video-to-video",
        ],
        "motion": [
            "animated drawings", "stable video diffusion", "dynamicrafter",
            "animatediff", "motion generation", "animation", "motion model",
            "motion capture", "motion transfer",
        ],
        "code": [
            "codellama", "starcoder", "code model", "code generation",
            "code completion", "copilot", "github copilot", "codex",
            "deepseek-coder", "qwen-coder", "codegemma", "wizardcoder",
            "programming", "code assistant", "coding assistant",
            "code review", "code fix", "code quality",
        ],
        "reasoning": [
            "reasoning model", "reasoning", "math model", "math proof",
            "deepseek-r1", "o1", "o3", "qwq", "chain-of-thought",
            "mathematical reasoning", "logical reasoning", "theorem proving",
            "alpha geometry", "alpha proof", "math olympiad",
        ],
        "audio": [
            "whisper", "speech recognition", "tts", "text-to-speech",
            "elevenlabs", "bark", "xtts", "audiocraft", "voice model",
            "speech synthesis", "voice cloning", "voice generation",
            "audio generation", "sesame", "cerebras", "speech-to-text",
            "voice assistant", "voice agent",
        ],
        "music": [
            "suno", "suno ai", "udio", "musiclm", "stable audio",
            "riffusion", "music generation", "music ai", "music model",
            "ai music", "song generation", "music composition",
        ],
        "unified_multimodal": [
            "multimodal", "multi-modal", "vision-language", "multimodal model",
            "gpt-4o", "gemini 2.0", "unified model", "any-to-any",
            "omnimodal", "cross-modal", "multimodal llm", "vlm",
        ],
        "domain_specific": [
            "alphafold", "protein", "biology", "medical", "drug discovery",
            "scientific", "science", "weather", "climate", "quantum",
            "chemistry", "materials", "physics", "bioinformatics",
            "med-palm", "biogpt", "scilm", "fingpt",
            "domain specific", "vertical model", "specialized model",
        ],
    }

    OPEN_SOURCE_KEYWORDS = {
        "open": ["open source", "open-source", "open weight", "open model", "open release", "openweight", "public release", "apache", "mit license", "cc by", "community model"],
        "closed": ["closed source", "proprietary", "api only", "closed model", "enterprise only", "commercial", "closed beta", "private"],
        "semi": ["open but", "limited open", "research only", "non-commercial", "academic only", "partially open", "gated release"],
    }

    COUNTRY_KEYWORDS = {
        "us": ["openai", "google", "meta", "anthropic", "microsoft", "nvidia", "apple", "stability ai", "xai", "elon musk", "runway", "midjourney", "perplexity", "cohere"],
        "china": ["alibaba", "qwen", "tongyi", "baidu", "ernie", "zhipu", "chatglm", "deepseek", "moonshot", "kimi", "bytedance", "doubao", "tencent", "minimax", "01.ai", "yi", "baichuan", "kuaishou", "kling", "sensetime"],
        "europe": ["mistral", "deepmind", "stability", "hugging face", "huggingface", "aleph alpha", "kyutai", "silo"],
        "japan": ["rinna", "stability ai japan", "abeja", "preferred networks", "sakana"],
    }

    async def classify(self, event: dict[str, Any]) -> dict[str, Any]:
        text = f"{event.get('title', '')} {event.get('summary', '')}".lower()

        trunk_scores = {trunk: 0 for trunk in self.TRUNK_KEYWORDS}
        for trunk, keywords in self.TRUNK_KEYWORDS.items():
            for kw in keywords:
                if kw.lower() in text:
                    trunk_scores[trunk] += 1
        best_trunk = max(trunk_scores, key=trunk_scores.get)
        event["trunk"] = best_trunk if trunk_scores[best_trunk] > 0 else "text"

        cat_scores: dict[str, int] = {}
        for cat, keywords in self.CATEGORY_KEYWORDS.items():
            cat_scores[cat] = 0
            for kw in keywords:
                if kw.lower() in text:
                    cat_scores[cat] += 1
        best_cat = max(cat_scores, key=cat_scores.get)
        if cat_scores[best_cat] > 0:
            event["category"] = best_cat
        else:
            trunk_fallbacks = {
                "text": "other_text",
                "image": "image_gen",
                "video": "text_to_video",
                "other": "code",
            }
            event["category"] = trunk_fallbacks.get(event.get("trunk", "text"), "other_text")

        open_scores = {k: 0 for k in self.OPEN_SOURCE_KEYWORDS}
        for level, keywords in self.OPEN_SOURCE_KEYWORDS.items():
            for kw in keywords:
                if kw.lower() in text:
                    open_scores[level] += 1
        best_open = max(open_scores, key=open_scores.get)
        event["open_source"] = best_open if open_scores[best_open] > 0 else None

        country_scores = {k: 0 for k in self.COUNTRY_KEYWORDS}
        for country, keywords in self.COUNTRY_KEYWORDS.items():
            for kw in keywords:
                if kw.lower() in text:
                    country_scores[country] += 1
        best_country = max(country_scores, key=country_scores.get)
        event["country"] = best_country if country_scores[best_country] > 0 else None

        architecture = self._detect_architecture(text)
        event["architecture"] = architecture

        core_techs = self._detect_core_techs(text)
        event["core_techs"] = core_techs

        return event

    async def classify_batch(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [await self.classify(e) for e in events]

    def _detect_architecture(self, text: str) -> str | None:
        arch_map = {
            "Decoder-Only": ["decoder-only", "decoder only", "autoregressive", "gpt-like", "next token"],
            "Encoder-Decoder": ["encoder-decoder", "encoder decoder", "seq2seq", "t5", "bart"],
            "Encoder-Only": ["encoder-only", "encoder only", "bert-like", "bert"],
            "MoE": ["moe", "mixture of experts", "mixture-of-experts", "sparse moe", "switch transformer"],
            "Diffusion": ["diffusion", "diffusion model", "denoising", "ddpm", "latent diffusion"],
            "GAN": ["gan", "generative adversarial", "adversarial network"],
            "DiT": ["dit", "diffusion transformer", "diffusion transformer"],
            "Autoregressive": ["autoregressive", "auto-regressive", "next-frame"],
            "SSM": ["mamba", "state space", "ssm", "structured state space", "s4"],
            "RWKV": ["rwkv", "receptance weighted"],
            "JEPA": ["jepa", "joint embedding", "world model"],
            "RetNet": ["retnet", "retentive network"],
        }
        for arch, keywords in arch_map.items():
            for kw in keywords:
                if kw.lower() in text:
                    return arch
        return None

    def _detect_core_techs(self, text: str) -> list[str]:
        techs_map = {
            "RLHF对齐": ["rlhf", "reinforcement learning from human", "human feedback", "alignment"],
            "超长上下文": ["long context", "128k", "200k", "1m tokens", "million tokens", "extended context", "long sequence"],
            "工具调用": ["tool use", "tool calling", "function calling", "tool-use", "plugin"],
            "代码生成": ["code generation", "code completion", "codex", "code generation", "programming"],
            "多模态融合": ["multimodal", "multi-modal", "vision-language", "text+image", "vl model"],
            "RAG检索增强": ["rag", "retrieval augmented", "retrieval-augmented", "grounding"],
            "Agent智能体": ["agent", "autonomous", "agentic", "multi-agent", "swarm"],
            "思维链推理": ["chain-of-thought", "cot", "reasoning", "step-by-step", "o1", "o3", "tree of thought"],
            "MoE稀疏架构": ["moe", "mixture of experts", "sparse activation"],
            "量化部署": ["quantization", "quantized", "int8", "int4", "gptq", "awq", "gguf"],
            "蒸馏技术": ["distillation", "distilled", "teacher", "knowledge distillation"],
            "DALL-E图像生成": ["dall-e", "dalle", "text-to-image", "image generation"],
            "视频生成": ["video generation", "text-to-video", "sora", "video model"],
            "音频处理": ["tts", "speech", "audio", "whisper", "voice"],
            "安全对齐": ["safety", "red team", "guardrail", "constitutional", "content filter"],
            "世界模型": ["world model", "world simulation", "sora", "physical simulation"],
            "蛋白质预测": ["protein", "alphafold", "folding", "esm", "biology"],
        }
        result = []
        for tech, keywords in techs_map.items():
            for kw in keywords:
                if kw.lower() in text:
                    result.append(tech)
                    break
        return result[:5]


class Scorer:
    IMPORTANCE_KEYWORDS = {
        "S": ["breakthrough", "revolutionary", "transformative", "first-ever", "milestone", "gpt-4", "gpt-5", "gemini", "h100", "b200", "agi", "sora", "claude 3.5", "gpt-4o", "deepseek-r1"],
        "A": ["state-of-the-art", "sota", "record", "largest", "new model", "release", "launch", "acquisition", "funding", "billion", "100m", "million users"],
        "B": ["improvement", "novel", "novel approach", "new method", "benchmark", "update", "upgrade", "new version", "fine-tuned"],
        "C": ["paper", "proposal", "experiment", "study", "survey", "review", "announcement", "blog"],
        "D": ["minor", "patch", "fix", "bug fix", "roadmap", "preview"],
    }

    async def score(self, event: dict[str, Any]) -> dict[str, Any]:
        text = f"{event.get('title', '')} {event.get('summary', '')}".lower()
        scores = {level: 0 for level in self.IMPORTANCE_KEYWORDS}

        for level, keywords in self.IMPORTANCE_KEYWORDS.items():
            for kw in keywords:
                if kw.lower() in text:
                    scores[level] += 1

        best = max(scores, key=scores.get)
        level_map = {"S": 9.5, "A": 8.0, "B": 6.0, "C": 4.0, "D": 2.0}
        event["importance"] = level_map.get(best, 5.0)
        event["milestone_level"] = best if scores[best] > 0 else "C"
        return event

    async def score_batch(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [await self.score(e) for e in events]


class Correlator:
    async def find_connections(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return []


class Embedder:
    def __init__(self) -> None:
        from app.config import settings

        self._client: AsyncOpenAI | None = None
        self._model: str = settings.llm_embedding_model
        self._api_key: str = settings.llm_api_key
        self._base_url: str = settings.llm_base_url
        self._dim: int = settings.llm_embedding_dim
        self._enabled: bool = bool(self._api_key and self._model)

    def _get_client(self) -> AsyncOpenAI:
        if self._client is None:
            self._client = AsyncOpenAI(api_key=self._api_key, base_url=self._base_url)
        return self._client

    async def embed(self, event: dict[str, Any]) -> dict[str, Any]:
        if not self._enabled:
            return event

        text = f"{event.get('title', '')} {event.get('summary', '')}"[:2000]
        try:
            client = self._get_client()
            response = await client.embeddings.create(
                model=self._model,
                input=text,
                dimensions=self._dim,
            )
            event["embedding"] = response.data[0].embedding
        except Exception as e:
            logger.warning("Embedding failed", title=event.get("title"), error=str(e))

        return event

    async def embed_batch(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        results = []
        for e in events:
            results.append(await self.embed(e))
        return results


class Deduplicator:
    async def deduplicate(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        seen = set()
        result = []
        for e in events:
            key = e.get("content_hash") or f"{e.get('title', '')}"
            if key not in seen:
                seen.add(key)
                result.append(e)
        return result


class LayoutEngine:
    async def compute_layout(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return events


class DynamicClassifier:
    AI_RELEVANCE_PROMPT = """你是一个AI技术内容审核专家。判断以下文章是否与人工智能(AI)相关。

AI相关的内容包括但不限于：
- 大语言模型(LLM)、GPT、Claude、Gemini等
- 机器学习、深度学习、神经网络
- 计算机视觉、图像生成、视频生成
- 语音识别、语音合成、音乐生成
- AI芯片、AI硬件、AI基础设施
- AI应用、AI Agent、AI编程
- 多模态模型、具身智能、机器人
- AI安全、AI对齐、AI伦理
- AI在科学/医疗/金融等领域的应用

不相关的内容包括：
- 纯互联网/移动应用（不涉及AI）
- 传统软件工程（不涉及AI）
- 非AI的硬件/芯片
- 一般商业/财经新闻（不涉及AI）
- 纯娱乐/八卦

请只返回一个单词："yes"（相关）或 "no"（不相关）

文章标题：{title}
文章摘要：{summary}"""

    HIERARCHY_PROMPT = """你是一个AI技术分类专家。根据以下文章内容，为其确定在技术分支树中的层级位置。

已有的一级分支（level=1）：
{level1_branches}

已有分支的完整层级结构（含子分支）：
{all_branches}

要求：
1. 判断文章最适合属于哪个已有分支（任意层级），返回格式：分支名
2. 如果文章属于某个已有分支的新子方向，返回格式：父分支名 -> 新子分支名
3. 如果是全新的一级分支，返回格式：新分支名
4. 只返回层级路径，不要其他内容
5. 子分支名用中文，3-6个字

文章标题：{title}
文章摘要：{summary}
主干分类：{trunk}"""

    NAME_PROMPT = """你是一个AI技术分类专家。根据以下文章内容，为该文章所属的技术领域起一个简短的分支名称。

要求：
1. 名称用中文，3-8个字
2. 名称要能概括该文章涉及的技术方向
3. 只返回名称，不要其他内容
4. 不要使用"其他"、"综合"等泛泛的名称

文章标题：{title}
文章摘要：{summary}
主干分类：{trunk}"""

    CLASSIFY_PROMPT = """你是一个AI技术分类专家。判断以下文章属于哪个已有的技术分支，如果不属于任何已有分支，返回"none"。

已有分支列表：
{existing_categories}

要求：
1. 只返回分支名称（完全匹配已有分支名）或 "none"
2. 不要返回其他内容
3. 如果文章主题与已有分支明显相关则匹配，否则返回"none"

文章标题：{title}
文章摘要：{summary}"""

    def __init__(self, session_factory) -> None:
        from app.config import settings

        self._session_factory = session_factory
        self._client: AsyncOpenAI | None = None
        self._model: str = settings.llm_model
        self._api_key: str = settings.llm_api_key
        self._base_url: str = settings.llm_base_url
        self._enabled: bool = bool(self._api_key)

    def _get_client(self) -> AsyncOpenAI:
        if self._client is None:
            self._client = AsyncOpenAI(api_key=self._api_key, base_url=self._base_url)
        return self._client

    @staticmethod
    def _cosine_similarity(a: list[float], b: list[float]) -> float:
        import math

        dot = sum(x * y for x, y in zip(a, b))
        norm_a = math.sqrt(sum(x * x for x in a))
        norm_b = math.sqrt(sum(x * x for x in b))
        if norm_a == 0 or norm_b == 0:
            return 0.0
        return dot / (norm_a * norm_b)

    async def is_ai_related(self, event: dict[str, Any]) -> bool:
        if not self._enabled:
            return True

        text = f"{event.get('title', '')} {event.get('summary', '')}".lower()
        strong_signals = [
            "llm", "gpt", "claude", "gemini", "llama", "mistral", "qwen",
            "deepseek", "chatgpt", "transformer", "attention", "fine-tuning",
            "diffusion model", "stable diffusion", "midjourney", "dall-e",
            "neural network", "deep learning", "machine learning",
            "embedding", "token", "prompt", "rag", "chain-of-thought",
            "ai model", "ai agent", "ai chip", "ai safety", "ai alignment",
            "text-to-image", "text-to-video", "image generation",
            "speech recognition", "text-to-speech", "whisper",
            "multimodal", "vision-language", "reinforcement learning",
            "generative ai", "copilot", "codex",
            "人工智能", "大模型", "深度学习", "神经网络", "机器学习", "大语言模型",
            "AI芯片", "算力", "机器人", "具身智能", "人形机器人", "智能体",
            "自动驾驶", "智能驾驶", "文生图", "文生视频", "多模态",
            "向量数据库", "知识图谱", "检索增强生成",
            "强化学习", "微调", "预训练", "提示词", "提示工程",
            "自然语言处理", "计算机视觉", "语音识别", "语音合成",
            "开源大模型", "国产大模型", "推理", "训练",
            "扩散模型", "生成式", "Agent", "RAG", "GPU",
            "sora", "suno", "runway", "perplexity", "cursor",
            "groq", "cerebras", "anthropic", "cohere", "stability",
        ]
        for sig in strong_signals:
            if sig in text:
                return True

        prompt = self.AI_RELEVANCE_PROMPT.format(
            title=event.get("title", ""),
            summary=(event.get("summary") or "")[:800],
        )
        try:
            client = self._get_client()
            response = await client.chat.completions.create(
                model=self._model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_tokens=5,
            )
            result = response.choices[0].message.content
            if result:
                result = result.strip().lower()
                return "yes" in result
        except Exception as e:
            logger.warning("AI relevance check failed", error=str(e))

        return True

    async def classify(
        self,
        event: dict[str, Any],
        trunk: str,
    ) -> str | None:
        async with self._session_factory() as db:
            from sqlalchemy import select

            result = await db.execute(
                select(DynamicCategory).where(DynamicCategory.trunk == trunk)
            )
            existing = result.scalars().all()

            if not existing:
                return None

            embedding = event.get("embedding")

            if embedding:
                best_cat = None
                best_sim = DYNAMIC_SIMILARITY_THRESHOLD

                for cat in existing:
                    if cat.centroid is None:
                        continue
                    sim = self._cosine_similarity(embedding, cat.centroid)
                    if sim > best_sim:
                        best_sim = sim
                        best_cat = cat

                if best_cat is not None:
                    n = best_cat.sample_count
                    new_centroid = [
                        (best_cat.centroid[i] * n + embedding[i]) / (n + 1)
                        for i in range(len(embedding))
                    ]
                    best_cat.centroid = new_centroid
                    best_cat.sample_count = n + 1
                    await db.commit()
                    return self._build_category_path(best_cat, existing)

            if self._enabled:
                matched = await self._llm_classify(event, existing)
                if matched:
                    matched.sample_count += 1
                    await db.commit()
                    return self._build_category_path(matched, existing)

            return None

    async def create_new_category(
        self,
        event: dict[str, Any],
        trunk: str,
    ) -> tuple[str, dict[str, Any] | None] | None:
        is_ai = await self.is_ai_related(event)
        if not is_ai:
            logger.info(
                "Skipped non-AI article in create_new_category",
                title=event.get("title", "")[:50],
            )
            return None

        async with self._session_factory() as db:
            from sqlalchemy import select

            result = await db.execute(
                select(DynamicCategory).where(DynamicCategory.trunk == trunk)
            )
            existing = result.scalars().all()

            if self._enabled and existing:
                hierarchy_result = await self._llm_determine_hierarchy(event, trunk, existing)
                if hierarchy_result:
                    category_path, log_info = hierarchy_result
                    return category_path, log_info

            name = await self._generate_name(event, trunk)
            if not name:
                return None

            result = await db.execute(
                select(DynamicCategory).where(
                    DynamicCategory.trunk == trunk,
                    DynamicCategory.name == name,
                    DynamicCategory.parent_id.is_(None),
                )
            )
            if result.scalar():
                return name, None

            from sqlalchemy import func

            result = await db.execute(
                select(func.count()).select_from(DynamicCategory)
            )
            idx = result.scalar() or 0
            color = DYNAMIC_CATEGORY_COLORS[idx % len(DYNAMIC_CATEGORY_COLORS)]

            embedding = event.get("embedding")
            centroid = embedding if embedding else [0.0] * 1536

            cat = DynamicCategory(
                trunk=trunk,
                name=name,
                label=name,
                centroid=centroid,
                sample_count=1,
                level=1,
                color=color,
            )
            db.add(cat)
            await db.commit()

            log_info = {
                "branch_id": cat.id,
                "branch_name": name,
                "branch_label": name,
                "trunk": trunk,
                "level": 1,
                "parent_branch_id": None,
                "parent_branch_name": None,
            }

            logger.info("Dynamic category created", trunk=trunk, name=name, level=1)
            return name, log_info

    async def _llm_determine_hierarchy(
        self,
        event: dict[str, Any],
        trunk: str,
        existing: list[DynamicCategory],
    ) -> tuple[str, dict[str, Any]] | None:
        level1 = [c for c in existing if c.level == 1]
        level1_names = "\n".join(f"- {c.name}" for c in level1)
        all_names = "\n".join(
            f"- {'  ' * (c.level - 1)}{c.name} (L{c.level})"
            for c in sorted(existing, key=lambda x: (x.level, x.name))
        )

        prompt = self.HIERARCHY_PROMPT.format(
            level1_branches=level1_names or "(无)",
            all_branches=all_names or "(无)",
            title=event.get("title", ""),
            summary=(event.get("summary") or "")[:600],
            trunk=trunk,
        )
        try:
            client = self._get_client()
            response = await client.chat.completions.create(
                model=self._model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
                max_tokens=100,
            )
            raw = response.choices[0].message.content
            if not raw:
                return None
            raw = raw.strip().strip("'").strip('"').strip("。").strip("，")

            return await self._parse_hierarchy_result(raw, event, trunk, existing)

        except Exception as e:
            logger.warning("LLM hierarchy determination failed", error=str(e))
            return None

    async def _parse_hierarchy_result(
        self,
        raw: str,
        event: dict[str, Any],
        trunk: str,
        existing: list[DynamicCategory],
    ) -> tuple[str, dict[str, Any]] | None:
        if " -> " in raw:
            parts = [p.strip() for p in raw.split(" -> ")]
            parent_name = parts[0]
            child_name = parts[-1] if len(parts) > 1 else parts[0]

            parent_cat = None
            for c in existing:
                if c.name == parent_name:
                    parent_cat = c
                    break

            if parent_cat is None:
                parent_cat = next((c for c in existing if c.name == child_name), None)
                if parent_cat:
                    return self._build_category_path(parent_cat, existing), None

            if parent_cat and child_name and child_name != parent_name:
                return await self._create_child_category(
                    event, trunk, parent_cat, child_name
                )

            if parent_cat:
                return self._build_category_path(parent_cat, existing), None

        existing_match = next((c for c in existing if c.name == raw), None)
        if existing_match:
            async with self._session_factory() as db:
                existing_match.sample_count += 1
                await db.commit()
            return self._build_category_path(existing_match, existing), None

        return None

    async def _create_child_category(
        self,
        event: dict[str, Any],
        trunk: str,
        parent_cat: DynamicCategory,
        child_name: str,
    ) -> tuple[str, dict[str, Any]]:

        async with self._session_factory() as db:
            from sqlalchemy import select

            existing_child = await db.execute(
                select(DynamicCategory).where(
                    DynamicCategory.trunk == trunk,
                    DynamicCategory.name == child_name,
                    DynamicCategory.parent_id == parent_cat.id,
                )
            )
            child = existing_child.scalar()
            if child:
                child.sample_count += 1
                await db.commit()
                path = self._build_category_path(child, [parent_cat, child])
                return path, None

            from sqlalchemy import func

            result = await db.execute(
                select(func.count()).select_from(DynamicCategory)
            )
            idx = result.scalar() or 0
            color = DYNAMIC_CATEGORY_COLORS[idx % len(DYNAMIC_CATEGORY_COLORS)]

            embedding = event.get("embedding")
            centroid = embedding if embedding else [0.0] * 1536

            child = DynamicCategory(
                trunk=trunk,
                name=child_name,
                label=child_name,
                centroid=centroid,
                sample_count=1,
                level=parent_cat.level + 1,
                parent_id=parent_cat.id,
                color=color,
            )
            db.add(child)
            await db.commit()

            log_info = {
                "branch_id": child.id,
                "branch_name": child_name,
                "branch_label": child_name,
                "trunk": trunk,
                "level": child.level,
                "parent_branch_id": parent_cat.id,
                "parent_branch_name": parent_cat.name,
            }

            logger.info(
                "Dynamic sub-branch created",
                trunk=trunk,
                parent=parent_cat.name,
                child=child_name,
                level=child.level,
            )
            return f"{parent_cat.name} -> {child_name}", log_info

    @staticmethod
    def _build_category_path(
        cat: DynamicCategory,
        all_cats: list[DynamicCategory],
    ) -> str:
        parts = [cat.name]
        current = cat
        while current.parent_id:
            parent = next(
                (c for c in all_cats if c.id == current.parent_id), None
            )
            if parent is None:
                break
            parts.insert(0, parent.name)
            current = parent
        return " -> ".join(parts) if len(parts) > 1 else parts[0]

    async def _llm_classify(
        self,
        event: dict[str, Any],
        existing: list[DynamicCategory],
    ) -> DynamicCategory | None:
        if not existing:
            return None

        names = [
            self._build_category_path(c, existing) for c in existing
        ]
        cat_list = "\n".join(f"- {n}" for n in names)
        prompt = self.CLASSIFY_PROMPT.format(
            existing_categories=cat_list,
            title=event.get("title", ""),
            summary=(event.get("summary") or "")[:500],
        )
        try:
            client = self._get_client()
            response = await client.chat.completions.create(
                model=self._model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.1,
                max_tokens=50,
            )
            name = response.choices[0].message.content
            if name:
                name = name.strip().strip("'").strip('"').strip("。").strip("，")
                for cat in existing:
                    if cat.name == name:
                        return cat
                    path = self._build_category_path(cat, existing)
                    if path == name:
                        return cat
        except Exception as e:
            logger.warning("LLM dynamic classify failed", error=str(e))

        return None

    async def _generate_name(self, event: dict[str, Any], trunk: str) -> str | None:
        if not self._enabled:
            return self._keyword_name(event, trunk)

        try:
            client = self._get_client()
            prompt = self.NAME_PROMPT.format(
                title=event.get("title", ""),
                summary=(event.get("summary") or "")[:500],
                trunk=trunk,
            )
            response = await client.chat.completions.create(
                model=self._model,
                messages=[
                    {"role": "user", "content": prompt},
                ],
                temperature=0.3,
                max_tokens=50,
            )
            name = response.choices[0].message.content
            if name:
                name = name.strip().strip("'").strip('"').strip("。").strip("，")
                if len(name) > 20:
                    name = name[:20]
                if name and name != "none":
                    return name
        except Exception as e:
            logger.warning("Dynamic category naming failed", error=str(e))

        return self._keyword_name(event, trunk)

    @staticmethod
    def _keyword_name(event: dict[str, Any], trunk: str) -> str | None:
        text = f"{event.get('title', '')} {event.get('summary', '')}".lower()

        KEYWORD_MAP = {
            "量子": "量子计算",
            "芯片": "AI芯片",
            "机器人": "机器人",
            "自动驾驶": "自动驾驶",
            "医疗": "AI医疗",
            "药物": "AI制药",
            "蛋白质": "蛋白质预测",
            "天气": "AI气象",
            "教育": "AI教育",
            "法律": "AI法律",
            "金融": "AI金融",
            "安全": "AI安全",
            "对齐": "AI对齐",
            "伦理": "AI伦理",
            "游戏": "AI游戏",
            "搜索": "AI搜索",
            "数据库": "AI数据库",
            "硬件": "AI硬件",
            "边缘计算": "边缘AI",
            "嵌入式": "嵌入式AI",
            "神经科学": "神经科学",
            "脑机": "脑机接口",
            "ar": "AR/VR",
            "vr": "AR/VR",
            "虚拟现实": "AR/VR",
            "增强现实": "AR/VR",
            "数字人": "数字人",
            "虚拟人": "数字人",
        }

        for keyword, name in KEYWORD_MAP.items():
            if keyword in text:
                return name

        return None

    async def write_creation_log(self, log_info: dict[str, Any], event: dict[str, Any]) -> None:
        async with self._session_factory() as db:
            log_entry = BranchCreationLog(
                branch_id=log_info["branch_id"],
                branch_name=log_info["branch_name"],
                branch_label=log_info["branch_label"],
                trunk=log_info["trunk"],
                level=log_info["level"],
                parent_branch_id=log_info.get("parent_branch_id"),
                parent_branch_name=log_info.get("parent_branch_name"),
                trigger_title=event.get("title", "")[:500],
                is_read=False,
            )
            db.add(log_entry)
            await db.commit()


class Summarizer:
    SYSTEM_PROMPT = """你是一个AI科技新闻分析助手。根据提供的结构化信息，生成简洁的中文摘要和洞察。

输出格式必须是JSON：
{
  "ai_summary": "2-3句话的中文摘要，概括事件核心内容",
  "ai_insight": "一句话点出这个事件的意义或影响"
}"""

    def __init__(self) -> None:
        from app.config import settings

        self._client: AsyncOpenAI | None = None
        self._model: str = settings.llm_model
        self._api_key: str = settings.llm_api_key
        self._base_url: str = settings.llm_base_url
        self._enabled: bool = bool(self._api_key)

    def _get_client(self) -> AsyncOpenAI:
        if self._client is None:
            self._client = AsyncOpenAI(api_key=self._api_key, base_url=self._base_url)
        return self._client

    def _build_prompt(self, event: dict[str, Any]) -> str:
        parts = [
            f"标题：{event.get('title', '')}",
            f"原始摘要：{event.get('summary') or '无'}",
            f"来源：{event.get('source', '')}",
        ]
        if event.get("trunk"):
            parts.append(f"模态：{event['trunk']}")
        if event.get("category"):
            parts.append(f"系列：{event['category']}")
        if event.get("open_source"):
            parts.append(f"开源状态：{event['open_source']}")
        if event.get("country"):
            parts.append(f"国家/地区：{event['country']}")
        if event.get("architecture"):
            parts.append(f"架构：{event['architecture']}")
        if event.get("core_techs"):
            parts.append(f"核心技术：{', '.join(event['core_techs'])}")
        if event.get("milestone_level"):
            parts.append(f"重要程度：{event['milestone_level']}级")
        if event.get("tags"):
            parts.append(f"标签：{', '.join(event['tags'])}")

        return "\n".join(parts)

    async def summarize(self, event: dict[str, Any]) -> dict[str, Any]:
        if not self._enabled:
            if not event.get("summary") and event.get("full_content"):
                content = event["full_content"]
                if len(content) > 500:
                    event["summary"] = content[:500] + "..."
            return event

        try:
            client = self._get_client()
            response = await client.chat.completions.create(
                model=self._model,
                messages=[
                    {"role": "system", "content": self.SYSTEM_PROMPT},
                    {"role": "user", "content": self._build_prompt(event)},
                ],
                temperature=0.3,
                max_tokens=500,
            )
            content = response.choices[0].message.content
            if content:
                import json
                import re

                try:
                    result = json.loads(content)
                except json.JSONDecodeError:
                    match = re.search(r"\{[\s\S]*\}", content)
                    if match:
                        result = json.loads(match.group())
                    else:
                        event["ai_summary"] = content[:500]
                        return event
                event["ai_summary"] = result.get("ai_summary", "")
                event["ai_insight"] = result.get("ai_insight", "")
        except Exception as e:
            logger.warning("AI summarization failed", title=event.get("title"), error=str(e))

        if not event.get("summary") and event.get("full_content"):
            content = event["full_content"]
            if len(content) > 500:
                event["summary"] = content[:500] + "..."

        return event


class TagGenerator:
    async def generate_tags(self, event: dict[str, Any]) -> dict[str, Any]:
        return event

    async def generate_tags_batch(self, events: list[dict[str, Any]]) -> list[dict[str, Any]]:
        return [await self.generate_tags(e) for e in events]