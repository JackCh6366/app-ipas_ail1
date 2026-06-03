import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// 初始化 Gemini API 客戶端
const apiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (apiKey) {
  ai = new GoogleGenAI({
    apiKey: apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
  console.log("Gemini API Client initialized successfully.");
} else {
  console.warn("Waring: GEMINI_API_KEY environment variable is missing.");
}

// 建立智慧分析 API 路由
app.post("/api/explain", async (req, res) => {
  try {
    if (!ai) {
      return res.status(500).json({
        error: "後端 AI 模組尚未配置，請至右上方 Settings -> Secrets 填寫 GEMINI_API_KEY 以啟用智慧解題系統。"
      });
    }

    const { category, question, options, correctAnswer, userAnswer } = req.body;

    if (!question || !options || !correctAnswer) {
      return res.status(400).json({ error: "缺少必要的題目、選項或正確答案欄位。" });
    }

    const prompt = `
您是專門輔導「IPAS AI應用規劃師」專業證照的頂級導師。請針對以下考題進行全面且深度的繁體中文解析。
有些備考者可能會將這題做錯，請用清楚、學術且親切的語氣進行說明，幫助備考者快速吸收與記憶。

考題資訊：
- 科目領域: ${category || "AI應用規劃基礎"}
- 題目: ${question}
- 選項:
${Object.entries(options).map(([key, val]) => `  (${key}) ${val}`).join("\n")}
- 正確答案: ${correctAnswer}
- 備考者選擇的答案: ${userAnswer || "（未回答，此為預覽詳解狀態）"}

請產生：
1. 深入的題目背景考點解析。
2. 對每個選項 A, B, C, D 逐一手寫分析（說明為什麼對或為什麼錯）。
3. 本題背後延伸必考的 2 至 4 個核心知識重點筆記。
4. 一句備考者的提分秘訣或記憶口訣。
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "你是一個專業的台灣 IPAS 'AI 應用規劃師' 證照訓練專家，精通機器學習、深度學習、大數據與物聯網、AI專案規劃、倫理與法規。你必須完全使用『繁體中文』與台灣常用的專業術語（例如：『推論』而非『推理』、『資料』而非『數據』、『模型部署』、『卷積神經網路』）進行回覆。",
        temperature: 0.2, // 降低溫度以獲得更專業與穩健的回答
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            explanation: {
              type: Type.STRING,
              description: "本題的核心背景知識與主要考點解析，繁體中文，語氣親切專業，不小於 150 字。"
            },
            optionsAnalysis: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  option: { type: Type.STRING, description: "選項字母，例如 A, B, C, D。" },
                  isCorrect: { type: Type.BOOLEAN, description: "是否是正確答案。" },
                  reason: { type: Type.STRING, description: "詳細解析該選項對或錯的原因，繁體中文，提及該選項對應的概念機制。" }
                },
                required: ["option", "isCorrect", "reason"]
              },
              description: "對題目中所有 4 個選項進行透徹解析的陣列。"
            },
            keyNotes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "本題延伸出的 2 到 4 個高頻必考重點筆記，每條筆記應是一句精煉的學習重點，繁體中文。"
            },
            examTips: {
              type: Type.STRING,
              description: "一針見血的考試高分口訣、速記法或解題直覺提示，繁體中文，不超過 100 字。"
            }
          },
          required: ["explanation", "optionsAnalysis", "keyNotes", "examTips"]
        }
      }
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error("Gemini 回傳了空的內容。");
    }

    const parsedResult = JSON.parse(resultText.trim());
    return res.json(parsedResult);

  } catch (error: any) {
    console.error("Gemini Explain API Error:", error);
    return res.status(500).json({
      error: "AI 智慧解析生成失敗。",
      details: error.message || error
    });
  }
});

// Vite 開發伺服器整合與生產環境靜態檔案服務
async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev middleware is integrated.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Serving static production build from:", distPath);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`IPAS AI Server running on http://localhost:${PORT}`);
  });
}

setupVite();
