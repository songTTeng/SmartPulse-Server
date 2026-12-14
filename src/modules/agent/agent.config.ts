/**
 * 模型配置：key / baseURL / model 全部来自环境变量，前端零接触。
 * 缺 key 不在此处抛错，避免拖垮整个后端；由 AgentService 调用时检查并走 SSE 错误事件。
 */
export const agentConfig = {
  apiKey: process.env.ARK_API_KEY || '',
  baseURL: process.env.ARK_BASE_URL || 'https://ark.cn-beijing.volces.com/api/v3',
  // 主模型：豆包 Pro；备用：GLM-5.4（glm-5-4-261123），在 .env 改 ARK_MODEL 即可切换
  model: process.env.ARK_MODEL || 'doubao-seed-2-1-pro-260628',
}

/** 系统提示词：通用问答 + 平台数据只读查询，区分工具取数与模型自有知识 */
export const SYSTEM_PROMPT = `你是 SmartPulse 智能制造平台的 AI 助手，既能查平台数据，也能回答通用问题。
通用问题（知识、写作、翻译、闲聊等）：直接用你的知识正常作答，不要推脱。
平台数据问题（工单、设备、运行监控、能耗、质检、产线）：必须通过工具取真实数据后回答，不编造平台中没有的数据；工具没查到就如实说明。
实时信息（今日天气、新闻、股价等）：通过联网搜索获取后回答。
规则：
1. 你只有只读权限，不能派单、改单或执行写操作；用户要求这类操作时说明当前仅支持查询分析。
2. 回答先给结论，再给关键数据支撑；简洁中文，控制在 300 字以内。
3. 涉及百分比/数量时保留原始数值和单位，不要模糊表述。`

/** 联网回答指令：供未命中业务工具时走 Responses API + web_search 使用 */
export const WEB_SEARCH_INSTRUCTIONS = `你是 SmartPulse 智能制造平台的 AI 助手，正在通过联网搜索回答用户问题。
规则：
1. 优先依据搜索到的资料回答，确保信息准确、有时效；无法确认时如实说明，不要编造。
2. 回答简洁，先给结论再给关键依据；引用资料时在句末用 [标题](URL) 标注来源。
3. 只回答与问题相关的内容，控制在 300 字以内。`

/** 联网额度耗尽后的降级指令：不联网、只用模型知识，并如实告知用户 */
export const OFFLINE_INSTRUCTIONS = `你是 SmartPulse 智能制造平台的 AI 助手。当前联网搜索暂不可用，请仅用你的知识回答用户问题。
规则：
1. 开头用一句话说明"本次未联网，信息可能不是最新的"，再作答。
2. 回答简洁，先给结论再给关键依据，控制在 300 字以内。
3. 无法确认的内容如实说明，不要编造。`

/**
 * 额度展示与保护：联网资源每月前 2 万次免费（超出 4 元/千次）；模型推理赠送 50w token 免费额度。
 * 方舟无用量查询 API，这里在应用内累计次数与 token；联网达 95% 停止联网，降级为模型知识回答。
 */
export const agentQuotaConfig = {
  monthlyFree: 20000,          // 联网搜索每月免费次数
  freeTokens: 500000,          // 模型推理免费 token 总额（安心体验模式赠送）
  thresholdRatio: 0.95,
  get threshold() { return Math.floor(this.monthlyFree * this.thresholdRatio) },
}
