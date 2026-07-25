import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import vm from 'node:vm';

const sourcePath = process.argv[2];
const outputPath = process.argv[3];

if (!sourcePath || !outputPath) {
  throw new Error(
    '用法: node scripts/generate-ai-tree-import.mjs <源HTML> <输出.aitree.json>',
  );
}

const html = readFileSync(sourcePath, 'utf8');
const start = html.indexOf('const ai_text =');
const end = html.indexOf('// SBC DATA');
if (start < 0 || end < 0 || end <= start) {
  throw new Error('未在 HTML 中找到 RAW DATA 与 CATS 数据段');
}

// The selected segment contains only array/object literals and one push call.
// It deliberately excludes the renderer and all browser-side scene code.
const dataProgram = html
  .slice(start, end)
  .replaceAll('const ', 'var ')
  .replace(/\/\/ Extra drone product[\s\S]*?CATS\[2\]\.subs\[6\]\.products\.push\(\.\.\.hw_extra\);/m, (match) =>
    match.replace('var hw_extra', 'var hw_extra'),
  );
const sandbox = Object.create(null);
vm.runInNewContext(dataProgram, sandbox, { timeout: 1_000 });
const cats = sandbox.CATS;
if (!Array.isArray(cats)) throw new Error('HTML 中的 CATS 不是数组');

const countryFor = (name) => {
  const china = /豆包|通义|文心|Kimi|智谱|讯飞|MiniMax|宇树|优必选|小米|蔚蓝|云深处|DJI|亿航|百度|Pony|AutoX|小马|Momenta|普渡|擎朗|高仙|云迹|优地|微创|Honor|华为|OPPO|vivo|可灵|即梦|Vidu|HunyuanVideo|Dify|Coze|MetaGPT|ChatDev|小度|天猫精灵|小爱|Roborock|Dreame|智元|开普勒|Fourier/.test(name);
  if (china) return 'china';
  if (/FANUC|软银/.test(name)) return 'japan';
  if (/Mistral|Mixtral|Universal Robots/.test(name)) return 'europe';
  return 'us';
};

const architectureFor = (concepts) => {
  if (concepts.includes('MoE混合专家')) return 'MoE混合专家';
  if (concepts.some((concept) => /扩散|Diffusion|DiT|Flow Matching/.test(concept))) return 'Diffusion';
  if (concepts.some((concept) => /Transformer|端到端/.test(concept))) return 'Decoder-Only';
  return 'other';
};

const coreTechsFor = (concepts) => {
  const match = (pattern) => concepts.some((concept) => pattern.test(concept));
  return [
    match(/RLHF|PPO|DPO|GRPO|纯RL|强化学习/) && 'RLHF对齐',
    match(/上下文/) && '超长上下文',
    match(/RAG|知识增强/) && '知识增强',
    match(/多模态|图像生成|文生图/) && '视觉跨模态',
    match(/实时联网/) && '实时联网',
    match(/Agent|工具调用|浏览器控制|自主执行/) && 'Agent原生',
    match(/代码生成|代码补全|代码审查/) && '代码专项微调',
    match(/思维链|推理/) && '数学推理增强',
    match(/扩散|Diffusion|DiT|Flow Matching/) && '扩散生成',
    match(/视频|时空|运动控制/) && '视频时序建模',
    match(/语音|TTS|声音/) && '语音原生融合',
  ].filter(Boolean);
};

const shapeFor = (trunkIndex, categoryName) => {
  if (trunkIndex === 1) return 'diamond';
  if (/硬件|机器人|无人机|驾驶/.test(categoryName)) return 'octahedron';
  if (/图片|设计/.test(categoryName)) return 'cube';
  return 'sphere';
};

const generatedAt = statSync(sourcePath).mtime.toISOString();
let sequence = 0;
const nodes = [];
const trunks = cats.map((trunk, trunkIndex) => {
  const trunkId = `trunk-${trunkIndex}`;
  const color = `#${Number(trunk.color).toString(16).padStart(6, '0')}`;
  const categories = trunk.subs.map((sub, categoryIndex) => {
    const categoryId = `${trunkId}-cat-${categoryIndex}`;
    const eventIds = sub.products.map(([title, version, influence, concepts]) => {
      const id = `node-${++sequence}`;
      const importance = Math.max(1, Math.min(10, influence / 100));
      const milestoneLevel = importance >= 9 ? 'S' : importance >= 7.5 ? 'A' : importance >= 5 ? 'B' : importance >= 3.5 ? 'C' : 'D';
      nodes.push({
        id,
        title,
        summary: `${title} ${version}`,
        date: generatedAt.slice(0, 10),
        source: basename(sourcePath),
        trunk: trunkIndex === 0 ? (/图片/.test(sub.name) ? 'image' : /视频/.test(sub.name) ? 'video' : /其他/.test(sub.name) ? 'other' : 'text') : trunkIndex === 1 ? 'text' : 'other',
        category: trunk.name,
        subcategory: sub.name,
        open_source: concepts.includes('开源') ? 'open' : 'closed',
        country: countryFor(title),
        architecture: architectureFor(concepts),
        core_techs: coreTechsFor(concepts),
        importance,
        sentiment: 0,
        milestone_level: milestoneLevel,
        position: [0, 0, 0],
        size: importance * 0.1,
        color,
        shape: shapeFor(trunkIndex, sub.name),
        glow_color: milestoneLevel === 'S' ? '#FFD700' : color,
        is_new: false,
        company: title,
        version,
        related_count: 0,
        tags: concepts,
        taxonomy_concepts: concepts,
        metadata: { influence, source: basename(sourcePath) },
      });
      return id;
    });
    return { id: categoryId, name: sub.name, eventIds };
  });
  return { id: trunkId, name: trunk.name, color, description: `${trunk.name}相关技术`, categories };
});

const output = {
  kind: 'ai-evolution-tree-dynamic',
  version: 2,
  exported_at: new Date().toISOString(),
  tree: { generated_at: generatedAt, trunks, nodes, connections: [] },
};

writeFileSync(outputPath, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
console.log(`已生成 ${outputPath}: ${trunks.length} 条主干，${nodes.length} 个节点`);
