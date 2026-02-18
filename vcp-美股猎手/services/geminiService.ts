import { GoogleGenAI } from "@google/genai";
import { GroundingChunk, VCPStockData } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Scans for stocks using Google Search Grounding to find recent VCP setups.
 * Returns structured JSON data.
 */
export const scanForVCPStocks = async (marketCap: string, sector: string): Promise<{ stocks: VCPStockData[]; sources: GroundingChunk[] }> => {
  try {
    const prompt = `
      你是一位精通马克·米勒维尼 (Mark Minervini) 波动收缩形态 (VCP) 的专业股市分析师。
      
      任务：利用 Google 搜索，寻找 3 只当前正在形成 VCP 形态或刚刚从 VCP 形态突破的美股 (US Stocks)。
      
      筛选范围：
      - 板块：${sector || "热门强势板块 (如科技、AI、生物医药)"}
      - 市值：${marketCap || "不限，但偏好流动性好的股票"}
      
      VCP 标准：
      1. 处于第二阶段上升趋势 (Stage 2 Uptrend)。
      2. 价格收缩 (Contraction)：波动幅度从左向右逐渐减小 (例如 -20% -> -10% -> -4%)。
      3. 成交量 (Volume)：在收缩紧凑处成交量枯竭。
      
      重要：请必须返回一个纯 JSON 数组字符串，不要包含 Markdown 代码块标记 (如 \`\`\`json)。
      
      JSON 格式要求如下 (数组中包含对象)：
      [
        {
          "symbol": "纯股票代码 (例如 NVDA, TSLA - 不要加前缀)",
          "name": "公司名称",
          "current_price": "当前价格 (字符串)",
          "pivot_point": "关键突破点描述 (例如: $145.50)",
          "pivot_price": 145.50, // 必须是数字类型，代表关键买入点价格
          "contractions": "简述收缩结构",
          "reasoning": "简短分析：为什么符合 VCP？"
        }
      ]
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", 
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    const text = response.text || "";
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    // Attempt to parse JSON
    let stocks: VCPStockData[] = [];
    try {
      // Cleanup markdown if present
      const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
      // Find the array brackets
      const arrayStart = cleanText.indexOf('[');
      const arrayEnd = cleanText.lastIndexOf(']');
      
      if (arrayStart !== -1 && arrayEnd !== -1) {
        const jsonStr = cleanText.substring(arrayStart, arrayEnd + 1);
        stocks = JSON.parse(jsonStr);
      } else {
        console.warn("Could not find JSON array in response text", text);
      }
    } catch (e) {
      console.error("JSON Parsing failed", e);
      // Fallback: Return empty array
    }

    return { stocks, sources: sources as GroundingChunk[] };

  } catch (error) {
    console.error("Gemini Scan Error:", error);
    throw new Error("扫描股票失败，请检查 API Key 或稍后再试。");
  }
};

/**
 * Analyzes an uploaded chart image for VCP characteristics.
 */
export const analyzeChartImage = async (base64Image: string): Promise<string> => {
  try {
    const prompt = `
      请基于马克·米勒维尼 (Mark Minervini) 的波动收缩形态 (VCP) 方法论分析这张股票图表。
      请用简体中文 (Simplified Chinese) 回答。
      
      请识别以下几点：
      1. 趋势：股票是否处于第二阶段上升趋势？(价格在 200 日均线上方，更高的高点和更高的低点)。
      2. 收缩：计算收缩次数 (T)。它们是否从左到右变得越来越紧凑？
      3. 深度：估算收缩的深度 (例如：第一次：20%，第二次：10%)。
      4. 成交量：你是否看到在盘整最紧凑的部分成交量枯竭？
      5. 关键点 (Pivot Point)：是否有明确的买入点？
      
      结论：这是一个有效的 VCP 形态吗？(强烈买入设置、加入观察列表 或 无效)。
      保持回答专业且具有可操作性。
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/png",
              data: base64Image,
            },
          },
          {
            text: prompt,
          },
        ],
      },
    });

    return response.text || "无法分析该图表。";

  } catch (error) {
    console.error("Gemini Vision Error:", error);
    throw new Error("图表分析失败。");
  }
};