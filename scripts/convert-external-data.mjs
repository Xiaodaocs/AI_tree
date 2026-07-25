/**
 * 外部数据转换脚本
 * 从 ai-tree-3d(1).html 提取产品数据，转换为 .aitree.json 格式
 */

import * as fs from 'fs';
import * as path from 'path';

// 读取 HTML 文件
const htmlPath = 'D:/Wechat_cc/xwechat_files/wxid_xt9rslwaznc822_122e/msg/file/2026-07/ai-tree-3d(1).html';
const html = fs.readFileSync(htmlPath, 'utf-8');

// 提取产品数据（通过正则匹配）
const productArrays = {
  ai_text: extractArray(html, 'const ai_text = [', '];'),
  ai_image: extractArray(html, 'const ai_image = [', '];'),
  ai_video: extractArray(html, 'const ai_video = [', '];'),
  ai_other: extractArray(html, 'const ai_other = [', '];'),
  agent_general: extractArray(html, 'const agent_general = [', '];'),
  agent_coding: extractArray(html, 'const agent_coding = [', '];'),
  agent_research: extractArray(html, 'const agent_research = [', '];'),
  agent_workflow: extractArray(html, 'const agent_workflow = [', '];'),
  agent_service: extractArray(html, 'const agent_service = [', '];'),
  agent_platform: extractArray(html, 'const agent_platform = [', '];'),
  agent_data: extractArray(html, 'const agent_data = [', '];'),
  agent_design: extractArray(html, 'const agent_design = [', '];'),
  hw_phone: extractArray(html, 'const hw_phone = [', '];'),
  hw_pc: extractArray(html, 'const hw_pc = [', '];'),
  hw_wearable: extractArray(html, 'const hw_wearable = [', '];'),
  hw_home: extractArray(html, 'const hw_home = [', '];'),
  hw_humanoid: extractArray(html, 'const hw_humanoid = [', '];'),
  hw_quadruped: extractArray(html, 'const hw_quadruped = [', '];'),
  hw_drone: extractArray(html, 'const hw_drone = [', '];'),
  hw_autodrive: extractArray(html, 'const hw_autodrive = [', '];'),
  hw_service: extractArray(html, 'const hw_service = [', '];'),
  hw_medical: extractArray(html, 'const hw_medical = [', '];'),
  hw_extra: extractArray(html, 'const hw_extra = [', '];'),
};

// 提取国家映射
const countryMap = extractCountryMap(html);

// 产品数据映射
const categoryMap = {
  ai_text: { trunk: 'text', category: '文本模型' },
  ai_image: { trunk: 'image', category: '图片模型' },
  ai_video: { trunk: 'video', category: '视频模型' },
  ai_other: { trunk: 'other', category: '其他专业模型' },
  agent_general: { trunk: 'text', category: '通用AI Agent' },
  agent_coding: { trunk: 'text', category: '编程Agent' },
  agent_research: { trunk: 'text', category: '研究分析Agent' },
  agent_workflow: { trunk: 'text', category: '工作流Agent' },
  agent_service: { trunk: 'text', category: '客服销售Agent' },
  agent_platform: { trunk: 'text', category: 'Agent平台框架' },
  agent_data: { trunk: 'text', category: '数据分析Agent' },
  agent_design: { trunk: 'text', category: '设计创意Agent' },
  hw_phone: { trunk: 'other', category: 'AI手机' },
  hw_pc: { trunk: 'other', category: 'AI PC' },
  hw_wearable: { trunk: 'other', category: '智能穿戴/XR' },
  hw_home: { trunk: 'other', category: '智能家居' },
  hw_humanoid: { trunk: 'other', category: '人形机器人' },
  hw_quadruped: { trunk: 'other', category: '四足机器人' },
  hw_drone: { trunk: 'other', category: '无人机' },
  hw_autodrive: { trunk: 'other', category: '自动驾驶' },
  hw_service: { trunk: 'other', category: '服务机器人' },
  hw_medical: { trunk: 'other', category: '医疗工业机器人' },
};

// 转换产品数据为 Event 格式
const nodes = [];
let nodeId = 1;

for (const [arrayName, products] of Object.entries(productArrays)) {
  if (!products || products.length === 0) continue;

  const categoryInfo = categoryMap[arrayName];
  if (!categoryInfo) continue;

  for (const product of products) {
    const [name, version, influence, concepts] = product;

    // 确定国家
    const country = countryMap[name] || 'US';

    // 将 influence (0-1000+) 转换为 importance (1-10)
    const importance = Math.min(10, Math.max(1, influence / 100));

    // 确定里程碑等级
    let milestone_level = 'D';
    if (importance >= 9) milestone_level = 'S';
    else if (importance >= 7.5) milestone_level = 'A';
    else if (importance >= 5) milestone_level = 'B';
    else if (importance >= 3.5) milestone_level = 'C';

    // 确定形状
    const shape = determineShape(categoryInfo.trunk, concepts);

    // 确定开源属性
    const open_source = concepts.includes('开源') ? 'open' : 'closed';

    // 确定架构
    const architecture = determineArchitecture(concepts);

    // 确定核心技术
    const core_techs = determineCoreTechs(concepts);

    const event = {
      id: `product-${nodeId++}`,
      title: name,
      summary: `${name} ${version}`,
      date: '2026-07-01',
      source: 'external-ai-tree-3d',
      trunk: categoryInfo.trunk,
      category: categoryInfo.category,
      subcategory: name,
      open_source,
      country,
      architecture,
      core_techs,
      importance: Math.round(importance * 100) / 100,
      sentiment: 0,
      milestone_level,
      position: [0, 0, 0], // 布局算法会重新计算
      size: importance * 0.1,
      color: getTrunkColor(categoryInfo.trunk),
      shape,
      glow_color: milestone_level === 'S' ? '#FFD700' : getTrunkColor(categoryInfo.trunk),
      is_new: false,
      company: name,
      version,
      related_count: 0,
      tags: concepts,
      taxonomy_concepts: concepts,
      metadata: {
        influence,
        source: 'ai-tree-3d.html',
      },
    };

    nodes.push(event);
  }
}

// 创建项目文件
const projectFile = {
  kind: 'ai-evolution-tree',
  version: 1,
  exported_at: new Date().toISOString(),
  tree: {
    generated_at: '2026-07-01T00:00:00.000Z',
    nodes,
    connections: [], // 暂时不添加连接
  },
};

// 写入文件
const outputPath = path.join(process.cwd(), 'external-data.aitree.json');
fs.writeFileSync(outputPath, JSON.stringify(projectFile, null, 2), 'utf-8');

console.log(`✓ 转换完成！`);
console.log(`  产品总数: ${nodes.length}`);
console.log(`  输出文件: ${outputPath}`);
console.log(`  按主干分类:`);
console.log(`    text: ${nodes.filter(n => n.trunk === 'text').length}`);
console.log(`    image: ${nodes.filter(n => n.trunk === 'image').length}`);
console.log(`    video: ${nodes.filter(n => n.trunk === 'video').length}`);
console.log(`    other: ${nodes.filter(n => n.trunk === 'other').length}`);

// 辅助函数

function extractArray(html, startMarker, endMarker) {
  const startIndex = html.indexOf(startMarker);
  if (startIndex === -1) return [];

  const endIndex = html.indexOf(endMarker, startIndex);
  if (endIndex === -1) return [];

  const arrayStr = html.substring(startIndex + startMarker.length, endIndex);

  try {
    // 使用 Function 构造器安全地解析数组
    return new Function(`return [${arrayStr}]`)();
  } catch (e) {
    console.error(`解析数组失败: ${e.message}`);
    return [];
  }
}

function extractCountryMap(html) {
  const match = html.match(/const COUNTRY_MAP = \{([^}]+)\};/s);
  if (!match) return {};

  const map = {};
  const lines = match[1].split('\n');
  for (const line of lines) {
    const m = line.match(/'([^']+)'\s*:\s*'([^']+)'/);
    if (m) {
      map[m[1]] = m[2];
    }
  }
  return map;
}

function determineShape(trunk, concepts) {
  if (trunk === 'text') return 'diamond';
  if (trunk === 'image') return 'cube';
  if (trunk === 'video') return 'octahedron';
  if (concepts.some(c => c.includes('机器人'))) return 'icosahedron';
  return 'sphere';
}

function determineArchitecture(concepts) {
  if (concepts.includes('MoE混合专家')) return 'MoE混合专家';
  if (concepts.includes('扩散模型') || concepts.includes('Diffusion')) return 'Diffusion';
  if (concepts.includes('Transformer')) return 'Decoder-Only';
  if (concepts.includes('端到端')) return 'Decoder-Only';
  return 'other';
}

function determineCoreTechs(concepts) {
  const techs = [];

  if (concepts.includes('RLHF')) techs.push('RLHF对齐');
  if (concepts.some(c => c.includes('上下文') || c.includes('长上下文'))) techs.push('超长上下文');
  if (concepts.includes('RAG检索增强')) techs.push('知识增强');
  if (concepts.includes('多模态') || concepts.includes('视觉')) techs.push('视觉跨模态');
  if (concepts.includes('实时联网')) techs.push('实时联网');
  if (concepts.some(c => c.includes('Agent') || c.includes('工具调用'))) techs.push('Agent原生');
  if (concepts.includes('代码生成')) techs.push('代码专项微调');
  if (concepts.includes('思维链CoT') || concepts.includes('推理')) techs.push('数学推理增强');
  if (concepts.includes('扩散模型')) techs.push('扩散生成');
  if (concepts.includes('视频') && concepts.includes('生成')) techs.push('视频时序建模');
  if (concepts.includes('语音') || concepts.includes('TTS')) techs.push('语音原生融合');

  return techs.length > 0 ? techs : ['自回归预训练'];
}

function getTrunkColor(trunk) {
  const colors = {
    text: '#4A90D9',
    image: '#9B6FD4',
    video: '#E8873A',
    other: '#4CC97A',
  };
  return colors[trunk] || '#4CC97A';
}
