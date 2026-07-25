/**
 * 转换 ai-tree-3d(1).html 的数据为统一树文件格式 v2
 */

import * as fs from 'fs';
import * as path from 'path';

// 从 HTML 文件中提取的数据
const ai_tree_data = {
  trunks: [
    {
      id: 'ai-models',
      name: 'AI大模型',
      color: '#64b5f6',
      description: 'AI大模型相关技术',
      categories: [
        { id: 'text', name: '文本模型', eventIds: [] },
        { id: 'image', name: '图片模型', eventIds: [] },
        { id: 'video', name: '视频模型', eventIds: [] },
        { id: 'other', name: '其他专业模型', eventIds: [] },
      ],
    },
    {
      id: 'agent',
      name: 'Agent',
      color: '#ab47bc',
      description: 'AI Agent相关技术',
      categories: [
        { id: 'general', name: '通用AI Agent', eventIds: [] },
        { id: 'coding', name: '编程Agent', eventIds: [] },
        { id: 'research', name: '研究分析Agent', eventIds: [] },
        { id: 'workflow', name: '工作流Agent', eventIds: [] },
        { id: 'service', name: '客服销售Agent', eventIds: [] },
        { id: 'platform', name: 'Agent平台框架', eventIds: [] },
        { id: 'data', name: '数据分析Agent', eventIds: [] },
        { id: 'design', name: '设计创意Agent', eventIds: [] },
      ],
    },
    {
      id: 'hardware',
      name: '智能硬件',
      color: '#66bb6a',
      description: '智能硬件相关技术',
      categories: [
        { id: 'phone', name: 'AI手机', eventIds: [] },
        { id: 'pc', name: 'AI PC', eventIds: [] },
        { id: 'wearable', name: '智能穿戴/XR', eventIds: [] },
        { id: 'home', name: '智能家居', eventIds: [] },
        { id: 'humanoid', name: '人形机器人', eventIds: [] },
        { id: 'quadruped', name: '四足机器人', eventIds: [] },
        { id: 'drone', name: '无人机', eventIds: [] },
        { id: 'autodrive', name: '自动驾驶', eventIds: [] },
        { id: 'service-robot', name: '服务机器人', eventIds: [] },
        { id: 'medical', name: '医疗工业机器人', eventIds: [] },
      ],
    },
  ],
};

// 产品数据（从 ai-tree-3d(1).html 提取）
const products = {
  // AI大模型 - 文本模型
  text: [
    ['ChatGPT', 'GPT-4o', 900, ['MoE混合专家', 'RLHF', 'PPO', '多模态', '工具调用', '代码生成', '128K上下文', 'RMSNorm']],
    ['o1', 'o1-pro', 700, ['推理时间扩展', '思维链CoT', '过程奖励模型PRM', '强化学习', 'RLHF']],
    ['Gemini', '2.5 Pro', 750, ['MoE混合专家', '多模态', 'SwiGLU', '1M上下文', '思维链CoT', 'RMSNorm']],
    ['Claude', '4 Opus', 1000, ['RMSNorm', 'SwiGLU', 'GQA分组查询', '宪法AI', '200K上下文', '多模态', '思维链CoT']],
    ['Grok', '3', 200, ['MoE混合专家', 'RMSNorm', 'SwiGLU', '335K上下文', '多模态']],
    ['Phi', '4', 50, ['密集模型', 'RMSNorm', 'SwiGLU', 'GQA分组查询', '16K上下文', '知识蒸馏']],
    ['Nemotron', '4 340B', 15, ['MoE混合专家', 'RMSNorm', 'SwiGLU', 'GQA分组查询', 'SFT+RLAIF']],
    ['豆包', 'Pro 128K', 180, ['密集模型', 'RMSNorm', 'SwiGLU', '128K上下文', '多模态', '工具调用']],
    ['通义千问', 'Qwen 3', 250, ['MoE混合专家', 'RMSNorm', 'SwiGLU', '思维链CoT', '128K上下文', '多模态']],
    ['DeepSeek', 'R1/V3', 400, ['MoE混合专家', '多头潜在注意力MLA', 'FP8训练', '纯RL训练', '思维链CoT', '128K上下文']],
    ['文心一言', 'ERNIE 4.5', 200, ['密集模型', '知识增强预训练', 'RLHF', '多模态', 'RMSNorm']],
    ['Kimi', 'k1.5', 600, ['密集模型', '128K上下文', '思维链CoT', 'RMSNorm', 'SwiGLU']],
    ['智谱清言', 'GLM-4', 80, ['自回归填空GLM', 'RMSNorm', 'SwiGLU', '多模态', '工具调用']],
    ['讯飞星火', 'V4.0', 60, ['密集模型', '知识增强预训练', 'RLHF', '多模态', '思维链CoT']],
    ['MiniMax', 'abab6.5', 30, ['MoE混合专家', '线性注意力', '4M上下文', '多模态', 'RMSNorm']],
    ['LLaMA', '4 Maverick', 300, ['开源', '密集模型', 'RMSNorm', 'SwiGLU', 'GQA分组查询', 'MoE混合专家', '多模态']],
    ['Mistral', 'Large 2', 150, ['开源', '密集模型', 'GQA分组查询', '滑动窗口注意力', 'RMSNorm', 'SwiGLU']],
    ['Mixtral', '8x22B', 60, ['开源', 'MoE混合专家', '8专家2激活', '滑动窗口注意力', 'RMSNorm', 'SwiGLU']],
    ['Qwen开源', '3 235B', 120, ['开源', 'MoE混合专家', '128专家8激活', 'RMSNorm', 'SwiGLU', '思维链CoT']],
    ['DeepSeek开源', 'V3 671B', 280, ['开源', 'MoE混合专家', '多头潜在注意力MLA', 'FP8训练', 'RMSNorm', 'SwiGLU']],
    ['Yi', 'Lightning', 20, ['开源', 'MoE混合专家', 'RMSNorm', 'SwiGLU', 'GQA分组查询']],
    ['GLM开源', '4 9B', 15, ['开源', '自回归填空GLM', '密集模型', 'RMSNorm', 'SwiGLU']],
    ['Codestral', '25.01', 25, ['开源', '代码生成', '密集模型', 'RMSNorm', 'SwiGLU']],
    ['GPT-NeoX', '20B', 5, ['开源', '密集模型', 'LayerNorm', 'GELU', '残差连接']],
    ['DBRX', '1', 8, ['开源', 'MoE混合专家', '16专家4激活', 'RMSNorm', 'SwiGLU']],
    ['Command R', 'R+', 10, ['密集模型', 'RMSNorm', 'SwiGLU', 'GQA分组查询', '128K上下文', '工具调用']],
  ],
  // AI大模型 - 图片模型
  image: [
    ['Midjourney', 'V6.1', 800, ['扩散模型', 'Transformer架构', '文生图', '图生图']],
    ['DALL-E', '3', 500, ['扩散模型', 'Transformer架构', '文生图', '多模态理解']],
    ['Stable Diffusion', '3.5', 350, ['扩散模型', 'VAE', '开源', '文生图', 'ControlNet']],
    ['FLUX', '1.1 Pro', 180, ['Flow Matching流匹配', 'Transformer架构', 'DiT', '文生图']],
    ['Imagen', '3', 200, ['扩散模型', '级联生成', 'Transformer架构', '文生图']],
    ['Adobe Firefly', '3', 250, ['扩散模型', '商用授权安全', '文生图', '图像编辑']],
    ['通义万相', '2.1', 80, ['扩散模型', '文生图', '多模态', '中文理解']],
    ['文心一格', '3.0', 40, ['扩散模型', '文生图', '知识增强', '中文理解']],
    ['Ideogram', '2.0', 60, ['扩散模型', 'Transformer架构', '文生图', '文字渲染']],
  ],
  // AI大模型 - 视频模型
  video: [
    ['Sora', '最新', 950, ['Diffusion Transformer', '时空Patch', '文生视频', '60s生成']],
    ['Veo', '2', 300, ['扩散模型', 'Transformer架构', '文生视频', '1080p']],
    ['Runway Gen-3', 'Alpha', 450, ['自回归+扩散', '文生视频', '图生视频', '运动控制']],
    ['可灵', '1.6', 350, ['3D-VAE', '时空注意力', '文生视频', '2min生成']],
    ['即梦', '最新', 120, ['扩散模型', '因果卷积', '文生视频', '多模态']],
    ['Pika', '2.0', 250, ['扩散模型', '文生视频', '视频编辑', '特效控制']],
    ['HunyuanVideo', '1.2', 60, ['Diffusion Transformer', '文生视频', '时空注意力', '开源']],
    ['Vidu', '2.0', 20, ['扩散模型', '文生视频', '4s生成', '中国风格']],
    ['Topaz Video AI', '4', 35, ['扩散模型', '视频增强', '超分辨率', '帧插值']],
    ['Luma Dream', '1.5', 55, ['扩散模型', '文生视频', '3D理解', '开源']],
  ],
  // AI大模型 - 其他专业模型
  other: [
    ['Suno', 'V4', 300, ['因果Transformer', '音频扩散', '文生音乐', '歌曲生成']],
    ['Udio', 'v1.5', 80, ['扩散模型', '文生音乐', '高保真音频', '多风格']],
    ['ElevenLabs', 'v3', 200, ['TTS语音合成', '声音克隆', '多语言', '情感控制']],
    ['CosyVoice', '2.0', 50, ['TTS语音合成', '零样本克隆', '流式合成', '开源']],
    ['Meshy', 'V2', 40, ['3D生成', '文本/图→3D', 'PBR材质', '网格优化']],
    ['Tripo', 'V2', 15, ['3D生成', '前馈网络', '三角面网格', '实时生成']],
    ['Perplexity', 'Pro', 500, ['RAG检索增强', '多模态', '128K上下文', '实时联网']],
    ['NLLB', '200', 3, ['多语言翻译', '编码器-解码器', '200+语言', '密集模型']],
    ['Google Translate', 'v3', 25, ['多语言翻译', '端到端', '多模态', '密集模型']],
  ],
  // Agent - 通用AI Agent
  general: [
    ['ChatGPT Operator', '最新', 800, ['浏览器控制', '工具调用', '任务规划', '多步推理', '多模态', '沙箱执行', 'MCP协议']],
    ['Claude Computer Use', '4 Opus', 900, ['屏幕理解', 'GUI操作', '工具调用', '长上下文', '代码执行', '人机协作', '多模态']],
    ['Gemini Mariner', '2.5 Pro', 300, ['浏览器控制', '多模态', '长上下文', '工具调用', '任务规划', '实时联网']],
    ['Microsoft Copilot', '365', 700, ['Office集成', '工具调用', 'RAG检索增强', '企业知识库', '多模态', '会议助手']],
    ['Google Workspace AI', 'Gemini', 350, ['文档助手', '邮件助手', '表格助手', 'RAG检索增强', '多模态', '企业集成']],
    ['Notion AI', '最新', 200, ['文档生成', '问答', '自动填充', 'RAG检索增强', '项目管理', '模板生成']],
    ['Apple Intelligence', 'iOS 18', 600, ['端侧模型', '系统级集成', 'Siri升级', '写作工具', '图像生成', '隐私保护']],
    ['Amazon Alexa+', '最新', 100, ['语音交互', '智能家居', '第三方集成', '多轮对话', '购物助手', '日程管理']],
  ],
  // Agent - 编程Agent
  coding: [
    ['Cursor', 'Agent', 600, ['IDE集成', '多文件编辑', '代码生成', '终端操作', '上下文感知', '自主执行']],
    ['Devin', '最新', 400, ['全流程开发', '自主调试', '浏览器控制', '代码生成', '任务规划', '沙箱执行']],
    ['OpenHands', '最新', 80, ['开源', '沙箱执行', '多工具', '代码生成', '终端操作', 'Web浏览']],
    ['Windsurf', 'Cascade', 200, ['IDE集成', '代码流', '多文件编辑', '上下文感知', '自动补全', '命令行']],
    ['GitHub Copilot', 'Agent', 700, ['IDE集成', '多文件编辑', 'PR生成', '代码审查', '测试生成', 'Issue处理']],
    ['Claude Code', '最新', 1500, ['终端集成', '多文件编辑', 'Git操作', '代码理解', '自主执行', '工具调用']],
    ['OpenAI Codex', '最新', 1300, ['云端沙箱', '异步执行', 'GitHub集成', '多任务并行', '代码生成', '测试']],
    ['Amazon Q Dev', '最新', 100, ['AWS集成', '代码转换', '安全扫描', '代码生成', '架构建议', '企业代码库']],
    ['Replit Agent', '最新', 150, ['全栈生成', '部署一体', '数据库', '多文件', 'Web应用', '对话式']],
    ['v0', '最新', 200, ['UI生成', 'React/Next', '组件设计', '快速原型', '设计转代码', '迭代优化']],
    ['Bolt.new', '最新', 120, ['全栈Web', '即时预览', '对话式', '部署', '模板', '多框架']],
    ['Lovable', '最新', 80, ['产品构建', 'Supabase集成', 'UI生成', '全栈', '对话式', '快速迭代']],
  ],
  // Agent - 研究分析Agent
  research: [
    ['Perplexity', 'Pro', 500, ['RAG检索增强', '实时联网', '多源综合', '引用溯源', '多模态', '学术搜索']],
    ['ChatGPT Deep Research', '最新', 600, ['多步研究', '长报告', '数据分析', 'Web浏览', '文件生成', '多模态']],
    ['Gemini Deep Research', '2.5 Pro', 200, ['多步推理', '多模态', '长报告', 'Web浏览', '数据分析', '引用']],
    ['Consensus', '最新', 30, ['学术论文', '证据综合', '元分析', '科学问答', '引用', 'PPL判断']],
    ['Elicit', '最新', 20, ['系统综述', '论文筛选', '数据提取', '学术搜索', '结构化分析']],
    ['Scispace', '最新', 8, ['论文阅读', '解释摘要', '文献追踪', '学术搜索', '多语言']],
    ['You.com', 'Research', 40, ['多源综合', '实时联网', '引用', '问答', 'Web浏览', '多模态']],
  ],
  // Agent - 工作流Agent
  workflow: [
    ['Zapier AI', '最新', 200, ['应用集成', '自动化流程', '自然语言配置', '5000+应用', '数据处理', '定时任务']],
    ['n8n AI', '最新', 150, ['开源', '工作流编排', 'AI节点', '自托管', 'API集成', '代码自定义']],
    ['Make AI', '最新', 80, ['可视化编排', '应用集成', '自动化', '数据处理', 'API', '条件分支']],
    ['Relevance AI', '最新', 20, ['AI工作流', '知识库', '工具链', '多Agent协作', '企业定制']],
    ['Bardeen', '最新', 15, ['浏览器自动化', '工作流', '数据抓取', '应用集成', '模板', 'AI配置']],
    ['Lindy', '最新', 10, ['AI助手', '邮件处理', '日程管理', '会议', '知识库', '多Agent编排']],
    ['Workato', '最新', 50, ['企业集成', '自动化', 'API编排', '数据同步', '合规', 'AI辅助']],
  ],
  // Agent - 客服销售Agent
  service: [
    ['Intercom Fin', '最新', 80, ['客服对话', '知识库', '多渠道', '意图识别', '自动升级', '人工接管']],
    ['Zendesk AI', '最新', 60, ['客服自动化', '工单处理', '多语言', '情感分析', '意图分类', '报告']],
    ['Salesforce Einstein', '最新', 150, ['CRM集成', '销售预测', '客户洞察', '邮件生成', '商机推荐']],
    ['Ada', '最新', 15, ['无代码', '多渠道', '知识库', '自动回复', '数据分析', '多语言']],
    ['Sierra AI', '最新', 60, ['品牌定制', '客户互动', '电商', '订单处理', '退货管理', '品牌语调']],
    ['Forethought', '最新', 5, ['智能分流', '知识库', '客服辅助', '意图识别', '自动解决']],
  ],
  // Agent - Agent平台框架
  platform: [
    ['Dify', '最新', 200, ['开源', '可视化编排', 'RAG检索增强', '工具集成', '多模型', 'Agent模板']],
    ['Coze', '最新', 180, ['可视化', 'Bot构建', '插件市场', '多模型', '知识库', '发布平台']],
    ['LangGraph', '最新', 150, ['图结构', '状态机', '多Agent协作', 'LangChain生态', '持久化', '可视化']],
    ['CrewAI', '最新', 100, ['多Agent协作', '角色定义', '任务委派', '顺序/并行', '工具集成']],
    ['AutoGen', '最新', 80, ['多Agent对话', '代码执行', '人机协作', '微软生态', '灵活配置']],
    ['OpenAI Swarm', '最新', 300, ['轻量', '多Agent协作', '函数路由', '教学示例', '开源', 'Handoff机制']],
    ['MetaGPT', '最新', 50, ['角色仿真', 'SOP流程', '多Agent协作', '软件开发', '开源', '需求到代码']],
    ['ChatDev', '最新', 12, ['虚拟公司', '角色分工', '软件开发', '多Agent协作', '开源', 'ChatChain']],
  ],
  // Agent - 数据分析Agent
  data: [
    ['Julius AI', '最新', 40, ['数据分析', '可视化', '代码生成', '文件处理', '对话式', '多格式']],
    ['Hex AI', '最新', 25, ['SQL/Python', '协作', '可视化', '数据应用', 'AI辅助', 'BI']],
    ['DataGPT', '最新', 5, ['对话式分析', '可视化', '自动洞察', '文件上传', 'SQL生成']],
    ['Blaze', '最新', 3, ['电商分析', 'Shopify集成', '数据可视化', '自动洞察']],
    ['PandasAI', '最新', 10, ['开源', 'Python集成', '对话式', '数据操作', '可视化', '多模型']],
  ],
  // Agent - 设计创意Agent
  design: [
    ['Canva AI', 'Magic', 300, ['设计生成', '模板', 'Magic Studio', '品牌套件', '批量编辑', '多模态']],
    ['Figma AI', '最新', 250, ['UI设计', '自动布局', '组件建议', '原型生成', '设计系统', '协作']],
    ['Adobe Firefly', 'Agent', 200, ['图像生成', '编辑', '风格迁移', '商用授权', '创意套件']],
    ['Runway', 'Director', 500, ['视频生成', '编辑', '特效', '导演模式', '多模态', '创意控制']],
    ['Midjourney', 'V6.1', 800, ['图像生成', '风格化', '图生图', '文字渲染', '社区', '创意']],
  ],
  // 智能硬件 - AI手机
  phone: [
    ['iPhone 16 Pro', 'Apple Intelligence', 1200, ['端侧模型', 'NPU加速', 'Siri升级', '写作工具', '图像生成', '隐私保护', 'A18 Pro']],
    ['Galaxy S25', 'Galaxy AI', 500, ['端侧模型', '实时翻译', '圈搜', '图像生成', '写作助手', 'Bixby升级', '骁龙8 Elite']],
    ['Pixel 9 Pro', 'Gemini Nano', 350, ['端侧模型', 'Gemini集成', 'AI修图', '录音转写', '实时翻译', 'Tensor G4']],
    ['小米15', 'HyperAI', 200, ['端侧模型', '小爱升级', 'AI影像', '实时翻译', '多模态交互', '骁龙8 Elite']],
    ['OPPO Find X8', 'ColorOS AI', 60, ['端侧模型', 'AI消除', 'AI抠图', '小布助手', '实时翻译', '天玑9400']],
    ['vivo X200', 'BlueLM', 50, ['端侧模型', 'AI影像', '原子通知', '蓝心助手', '多模态', '天玑9400']],
    ['华为Mate 70', '盘古', 400, ['端侧模型', '盘古大模型', 'AI影像', '智慧交互', '鸿蒙生态', '麒麟9020']],
    ['Honor Magic 7', 'MagicOS', 40, ['端侧模型', '任意门', 'AI离线翻译', '护眼', 'MagicLive', '骁龙8 Elite']],
    ['Nothing Phone 3', 'Glyph AI', 30, ['端侧模型', 'AI助手', 'Glyph界面', '实时翻译', '多模态', '骁龙8 Elite']],
  ],
  // 智能硬件 - AI PC
  pc: [
    ['Surface Pro 11', 'Copilot+', 200, ['NPU 45TOPS', 'Copilot键', '端侧AI', '续航增强', 'Windows AI', '骁龙X Elite']],
    ['Dell XPS AI', 'Copilot+', 30, ['NPU', '端侧AI', 'Copilot集成', '长续航', '轻薄设计', 'Ultra 7']],
    ['HP OmniBook', 'Copilot+', 20, ['NPU', 'AI会议', '端侧推理', 'Copilot集成', '长续航', 'Ultra 7']],
    ['Lenovo Yoga AI', 'Copilot+', 35, ['NPU', 'AI助手', '端侧推理', '触控', 'Copilot键', 'Ultra 7']],
    ['ASUS Zenbook AI', 'Copilot+', 25, ['NPU', 'StoryCube', '端侧AI', '长续航', '轻薄', 'Ultra 9']],
    ['MacBook M4', 'Apple Intelligence', 800, ['Neural Engine', '端侧模型', 'Apple Silicon', '统一内存', 'Siri升级', '图像生成']],
    ['ThinkPad X1 AI', 'Copilot+', 15, ['NPU', '端侧AI', '商务安全', 'Copilot键', '长续航', 'Ultra 7']],
    ['MSI Prestige AI', 'Copilot+', 18, ['NPU', '端侧AI', '创作加速', 'Copilot集成', '轻薄', 'Ultra 7']],
  ],
  // 智能硬件 - 智能穿戴/XR
  wearable: [
    ['Apple Watch S10', 'watchOS 11', 600, ['健康传感', '血氧', 'ECG', '睡眠监测', 'Siri升级', '运动识别']],
    ['Meta Ray-Ban', 'Meta AI', 500, ['AI摄像头', '语音交互', '实时识别', '直播', '音乐', '拍照']],
    ['Apple Vision Pro', 'visionOS', 900, ['空间计算', '眼动追踪', '手势识别', 'Micro-OLED', 'M2芯片', '3D摄影']],
    ['Meta Orion', '原型', 400, ['AR眼镜', '手势识别', 'EMG腕带', '空间显示', 'AI助手', '轻量化']],
    ['XREAL One', '最新', 50, ['AR眼镜', '空间显示', '3DoF', 'Type-C', '轻量', '影音娱乐']],
    ['Rokid AR', '最新', 20, ['AR眼镜', '空间显示', '手势识别', '多场景', '国产', '轻便']],
    ['Samsung Galaxy Ring', '最新', 150, ['健康监测', '睡眠追踪', '钛金属', '轻量', 'Galaxy生态']],
    ['Oura Ring 4', '最新', 80, ['健康传感', '睡眠', '体温', 'HRV', '长续航', '钛金属']],
  ],
  // 智能硬件 - 智能家居
  home: [
    ['Echo', 'Alexa+', 300, ['语音交互', '智能家居中枢', '第三方技能', '多房间', '音乐', 'Alexa+']],
    ['HomePod', 'Siri', 200, ['空间音频', '语音交互', '智能家居', 'Siri升级', '音质', 'Apple生态']],
    ['Google Nest Hub', 'Gemini', 150, ['语音交互', '智能显示', '家庭中枢', 'Gemini', '睡眠传感', 'Matter']],
    ['小度X11', '文心', 40, ['语音交互', '智能显示', '儿童模式', '家庭监控', '教育', '文心一言']],
    ['天猫精灵', '通义', 30, ['语音交互', '智能家居', '电商购物', '儿童教育', '通义千问']],
    ['小爱同学', 'MiLM', 100, ['语音交互', '米家生态', '全屋智能', '音乐', '控制中枢', '大模型']],
    ['Roborock S8 MaxV', '最新', 80, ['激光雷达', 'AI避障', '自清洁', '语音控制', '路径规划', '地图构建']],
    ['Dreame X50', '最新', 50, ['激光雷达', 'AI识别', '自清洁', '路径规划', '长续航', '机械臂']],
  ],
  // 智能硬件 - 人形机器人
  humanoid: [
    ['Tesla Optimus', 'Gen 2', 1100, ['40+自由度', '灵巧手', 'FSD视觉', '端到端AI', '全身协调', '工厂应用']],
    ['Figure 02', '最新', 600, ['全身60+自由度', '灵巧手', 'OpenAI合作', '视觉语言模型', '工厂测试']],
    ['Agility Digit', '最新', 100, ['双足行走', '负载40kg', '室外机动', '电池续航', '物流场景']],
    ['宇树H1', '最新', 250, ['全身运动', '3米/秒跑', '后空翻', '开源控制', '高扭矩关节', '中国']],
    ['宇树G1', '最新', 150, ['人形', '轻量', '高灵活', '低价', '研发教育', '23自由度']],
    ['优必选Walker X', '最新', 120, ['全身运动', '工业场景', '双足行走', '智能交互', '中国', '商用']],
    ['小米CyberOne', '最新', 80, ['人形', '铁大', '21自由度', '视觉识别', '自研电机', '展示']],
    ['Fourier GR-2', '最新', 60, ['人形', '42自由度', '柔性控制', '康复应用', '通用场景', '中国']],
    ['智元远征A2', '最新', 100, ['人形', 'A2平台', '灵巧手', 'PowerFlow', '工厂场景', '中国']],
    ['开普勒K2', '最新', 40, ['人形', '工业应用', '力控', '双足行走', '全身协调', '中国']],
  ],
  // 智能硬件 - 四足机器人
  quadruped: [
    ['Boston Dynamics Spot', '最新', 500, ['四足行走', 'AI避障', '负载14kg', 'IP67', '检测巡检', '机械臂']],
    ['宇树Go2', '最新', 200, ['四足', '消费级', 'AI跟随', '低价', '激光雷达', '可编程']],
    ['宇树B2', '最新', 50, ['四足', '工业级', '负载', '长续航', '户外', '巡检']],
    ['小米CyberDog 2', '最新', 80, ['四足', '仿生', '开源', 'AI跟随', '人脸识别', '展示']],
    ['蔚蓝科技Alice', '最新', 8, ['四足', '消费级', '家庭伴侣', '语音交互', '表情', '中国']],
    ['云深处绝影X30', '最新', 15, ['四足', '工业级', '负载', '户外', '巡检', '国产']],
  ],
  // 智能硬件 - 无人机
  drone: [
    ['DJI Mavic 4 Pro', '最新', 400, ['4/3 CMOS', 'AI避障', '4K/120', '全向避障', '35min续航', '图传']],
    ['DJI Avata 2', '最新', 200, ['FPV', '体感控制', '4K', '防撞', '沉浸式', '飞行眼镜']],
    ['Autel EVO III', '最新', 30, ['6K视频', 'AI识别', '长续航', '全向避障', '专业航拍']],
    ['Skydio X10', '最新', 50, ['AI自主飞行', '全向避障', '巡检', '工业', '热成像', 'GPS拒止']],
    ['DJI机场2', '最新', 20, ['自动化', '无人值守', '定时巡检', '远程指挥', '行业应用']],
    ['亿航EH216', '最新', 150, ['载人eVTOL', '自动驾驶', '城市空中交通', '多旋翼', '取证', '中国']],
    ['DJI Mini 4 Pro', '最新', 60, ['轻量249g', 'AI避障', '4K HDR', '长续航', '便携', '一键短片']],
  ],
  // 智能硬件 - 自动驾驶
  autodrive: [
    ['Tesla FSD', 'v12', 1000, ['纯视觉', '端到端神经网络', 'BEV', '影子模式', '大规模数据', '自研芯片']],
    ['Waymo Driver', 'v5', 600, ['多传感器', '激光雷达', '高精地图', 'L4', '无人出租车', '凤凰城']],
    ['百度Apollo Go', '萝卜快跑', 200, ['多传感器', '激光雷达', 'L4', '无人出租车', '多城市', '中国']],
    ['Pony.ai', '最新', 40, ['多传感器', 'L4', 'Robotaxi', '无人卡车', '多城市', '中国']],
    ['AutoX', '最新', 25, ['L4', '无人出租车', '多传感器', '深圳', '广州', '中国']],
    ['小马智行', '最新', 45, ['L4', '多传感器', '乘用车', '卡车', '多城市', '中国']],
    ['Momenta', '最新', 35, ['多传感器', '量产辅助', 'L4', '数据驱动', '中国', '高速NOA']],
  ],
  // 智能硬件 - 服务机器人
  'service-robot': [
    ['普渡贝尔拉', '最新', 40, ['送餐', '激光雷达', '避障', '多楼层', '语音交互', '餐饮']],
    ['擎朗T10', '最新', 20, ['配送', '消毒', '多功能', '激光雷达', '避障', '中国']],
    ['高仙机器人', '最新', 15, ['清洁', '商用', '激光雷达', '自主充电', '大面积', '中国']],
    ['云迹科技', '最新', 8, ['酒店服务', '配送', '语音', '乘梯', '中国', '商用']],
    ['优地科技', '最新', 3, ['配送', '楼宇', '激光雷达', '避障', '中国', '商用']],
    ['软银Pepper', '最新', 100, ['人形', '情感交互', '语音', '零售', '接待', '日本']],
  ],
  // 智能硬件 - 医疗工业机器人
  medical: [
    ['Intuitive da Vinci', '5', 300, ['手术机器人', '微创', '4自由度', '3D视觉', '力反馈', '全球装机']],
    ['Medtronic Hugo', '最新', 80, ['手术机器人', '模块化', '开放平台', '多专科', '远程']],
    ['微创图迈', '最新', 25, ['手术机器人', '国产', '微创', '4臂', '3D视觉', '中国']],
    ['ABB YuMi', '最新', 40, ['协作机器人', '双臂', '人机协作', '精密装配', '安全', '工业']],
    ['FANUC CRX', '最新', 45, ['协作机器人', '易编程', '负载多样', '工业', '长寿命', '日本']],
    ['Universal Robots', 'UR20', 60, ['协作机器人', '易编程', '开源生态', '负载', '工业', '丹麦']],
  ],
};

// 生成节点数据
const nodes = [];
let nodeId = 1;

Object.entries(products).forEach(([categoryName, productList]) => {
  // 找到对应的 trunk 和 category
  let trunkId = null;
  let categoryId = null;

  for (const trunk of ai_tree_data.trunks) {
    const category = trunk.categories.find(c => c.id === categoryName);
    if (category) {
      trunkId = trunk.id;
      categoryId = category.id;
      break;
    }
  }

  if (!trunkId || !categoryId) {
    console.warn(`未找到类别 ${categoryName} 对应的主干和分类`);
    return;
  }

  productList.forEach((product) => {
    const [name, version, influence, concepts] = product;
    const eventId = `node-${nodeId++}`;

    // 推断主干
    let trunk = 'other';
    if (['text', 'image', 'video', 'other'].includes(categoryName)) {
      trunk = categoryName;
    } else if (categoryName === 'general' || categoryName === 'coding' || categoryName === 'research' || categoryName === 'workflow' || categoryName === 'service' || categoryName === 'platform' || categoryName === 'data' || categoryName === 'design') {
      trunk = 'text'; // Agent 主要使用文本交互
    }

    // 确定重要性（1-10）
    const importance = Math.min(10, Math.max(1, influence / 100));

    // 确定里程碑等级
    let milestone_level = 'D';
    if (importance >= 9) milestone_level = 'S';
    else if (importance >= 7.5) milestone_level = 'A';
    else if (importance >= 5) milestone_level = 'B';
    else if (importance >= 3.5) milestone_level = 'C';

    // 推断国家
    const chinese = ['豆包', '通义', '文心', 'Kimi', '智谱', '讯飞', 'MiniMax', '宇树', '优必选', '小米', '蔚蓝', '云深处', 'DJI', '亿航', '百度', 'Pony', 'AutoX', '小马', 'Momenta', '普渡', '擎朗', '高仙', '云迹', '优地', '微创', 'Honor', '华为', 'OPPO', 'vivo', '小米15', '可灵', '即梦', 'Vidu', 'HunyuanVideo'];
    const japanese = ['FANUC', '软银'];

    let country = 'us';
    if (chinese.some(n => name.includes(n))) country = 'china';
    else if (japanese.some(n => name.includes(n))) country = 'japan';
    else if (name.includes('Mistral') || name.includes('Mixtral') || name.includes('Universal Robots')) country = 'europe';

    // 推断架构
    let architecture = 'other';
    if (concepts.includes('MoE混合专家')) architecture = 'MoE混合专家';
    else if (concepts.includes('扩散模型')) architecture = 'Diffusion';
    else if (concepts.includes('Transformer')) architecture = 'Decoder-Only';
    else if (concepts.includes('端到端')) architecture = 'Decoder-Only';

    // 推断核心技术
    const core_techs = [];
    if (concepts.includes('RLHF')) core_techs.push('RLHF对齐');
    if (concepts.some(c => c.includes('上下文'))) core_techs.push('超长上下文');
    if (concepts.includes('RAG检索增强')) core_techs.push('知识增强');
    if (concepts.includes('多模态')) core_techs.push('视觉跨模态');
    if (concepts.includes('实时联网')) core_techs.push('实时联网');
    if (concepts.some(c => c.includes('Agent'))) core_techs.push('Agent原生');
    if (concepts.includes('代码生成')) core_techs.push('代码专项微调');
    if (concepts.includes('思维链CoT')) core_techs.push('数学推理增强');
    if (concepts.includes('扩散模型')) core_techs.push('扩散生成');
    if (concepts.includes('视频')) core_techs.push('视频时序建模');
    if (concepts.includes('语音')) core_techs.push('语音原生融合');

    nodes.push({
      id: eventId,
      title: name,
      summary: `${name} ${version}`,
      date: '2026-07-24',
      source: 'external-ai-tree-3d',
      trunk,
      category: categoryName,
      subcategory: name,
      open_source: concepts.includes('开源') ? 'open' : 'closed',
      country,
      architecture,
      core_techs: core_techs.length > 0 ? core_techs : [],
      importance,
      sentiment: 0,
      milestone_level,
      position: [0, 0, 0],
      size: importance * 0.1,
      color: ai_tree_data.trunks.find(t => t.id === trunkId)?.color || '#4CC97A',
      shape: trunk === 'text' ? 'diamond' : trunk === 'image' ? 'cube' : trunk === 'video' ? 'octahedron' : 'sphere',
      glow_color: milestone_level === 'S' ? '#FFD700' : (ai_tree_data.trunks.find(t => t.id === trunkId)?.color || '#4CC97A'),
      is_new: false,
      company: name,
      version,
      related_count: 0,
      tags: concepts,
      taxonomy_concepts: concepts,
      metadata: {
        influence,
        source: 'ai-tree-3d(1).html',
      },
    });

    // 添加到对应类别的 eventIds
    const trunkIndex = ai_tree_data.trunks.findIndex(t => t.id === trunkId);
    const categoryIndex = ai_tree_data.trunks[trunkIndex].categories.findIndex(c => c.id === categoryId);
    ai_tree_data.trunks[trunkIndex].categories[categoryIndex].eventIds.push(eventId);
  });
});

// 生成统一树文件格式
const treeFile = {
  kind: 'ai-evolution-tree',
  version: 2,
  format: 'dynamic',
  exported_at: new Date().toISOString(),
  generated_at: '2026-07-24T00:00:00.000Z',
  trunks: ai_tree_data.trunks,
  nodes,
  connections: [],
};

// 写入文件
const outputPath = path.join(process.cwd(), 'ai-tree-3d-v2.aitree.json');
fs.writeFileSync(outputPath, JSON.stringify(treeFile, null, 2), 'utf-8');

console.log(`✅ 转换完成！`);
console.log(`📄 输出文件: ${outputPath}`);
console.log(`🌳 一级主干数量: ${treeFile.trunks.length}`);
console.log(`📊 节点总数: ${treeFile.nodes.length}`);
console.log(`\n一级主干详情:`);
treeFile.trunks.forEach((trunk, index) => {
  console.log(`  ${index + 1}. ${trunk.name} (${trunk.id}) - ${trunk.categories.length} 个子类别`);
});
