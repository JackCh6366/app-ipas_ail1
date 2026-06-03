import { Question } from "./types";

export const IPAS_QUESTIONS: Question[] = [
  {
    id: "ipas-ml-01",
    category: "機器學習與特徵工程",
    question: "在機器學習中，當特徵之間存在高度相關（共線性，Multicollinearity）時，以下哪一種正規化技術（Regularization）最適合用來進行特徵選擇，將不重要的特徵係數直接壓縮至 0？",
    options: {
      A: "L1 正規化 (Lasso 回歸)",
      B: "L2 正規化 (Ridge 回歸)",
      C: "最大似然估計 (Maximum Likelihood)",
      D: "主成分分析 (PCA)"
    },
    correctAnswer: "A",
    difficulty: "中",
    source: "歷屆精選題"
  },
  {
    id: "ipas-dl-02",
    category: "深度學習與電腦視覺",
    question: "在設計卷積神經網路（CNN）進行影像邊緣特徵擷取時，常會在卷積層（Convolutional Layer）之後加入池化層（Pooling Layer），關於最大池化（Max-Pooling）的主要目，下列敘述何者錯誤？",
    options: {
      A: "降低特徵圖（Feature Map）的空間維度，進而減少訓練參數",
      B: "提供平移不變性（Translation Invariance），提升對於影像微小形變的穩健度",
      C: "保留該局部感知域中最強烈的激活特徵反應",
      D: "透過權重共享技術來增加神經元的多層線性表達力"
    },
    correctAnswer: "D",
    difficulty: "中",
    source: "歷屆精選題"
  },
  {
    id: "ipas-nlp-03",
    category: "自然語言與大型語言模型",
    question: "在 Transformer 機制中，「自注意力機制（Self-Attention）」能夠計算句子中不同單字之間的關聯強度。請問該機制中，哪一個矩陣用來與關鍵字矩陣（Key, K）進行點積運算以決定注意力的權重分布？",
    options: {
      A: "解答矩陣 (Value, V)",
      B: "查詢矩陣 (Query, Q)",
      C: "隱藏狀態矩陣 (Hidden State, H)",
      D: "位置編碼矩陣 (Positional Encoding)"
    },
    correctAnswer: "B",
    difficulty: "難",
    source: "官網模擬題"
  },
  {
    id: "ipas-proj-04",
    category: "AI 專案規劃與方法論",
    question: "依據跨行業數據挖掘標準流程（CRISP-DM），在完成「業務理解（Business Understanding）」與「數據理解（Data Understanding）」後，下一步應該進行哪一個階段？",
    options: {
      A: "模型評估 (Evaluation)",
      B: "模型建模 (Modeling)",
      C: "數據準備 (Data Preparation)",
      D: "系統部署 (Deployment)"
    },
    correctAnswer: "C",
    difficulty: "易",
    source: "學會公開考題"
  },
  {
    id: "ipas-eth-05",
    category: "AI 倫理與法規隱私",
    question: "為了在不洩漏個人敏感隱私前提下進行大數據AI分析，下列哪一項隱私保護技術是利用在原始數據中加入精心計算過的數學雜訊（Mathematical Noise），從而在數學上保證外部攻擊者無法重建具體個人的真實記錄？",
    options: {
      A: "SHA-256 單向雜湊演算法",
      B: "差分隱私 (Differential Privacy)",
      C: "聯邦學習本地更新 (Federated Updates)",
      D: "資料遮罩、遮蔽 (Data Masking)"
    },
    correctAnswer: "B",
    difficulty: "難",
    source: "112年度第一次能力鑑定題"
  },
  {
    id: "ipas-ml-06",
    category: "機器學習與特徵工程",
    question: "在建置一個用於檢測極罕見疾病的二元分類模型時，資料集中的陽性樣本（生病）僅占 0.5%。模型如果盲目預測全為陰性（健康），其準確度（Accuracy）仍可高達 99.5%。在此不均衡資料集下，為了最有效評估模型對於「真正陽性確診」的抓取能力，應優先監控下列哪一項評估指標？",
    options: {
      A: "特異度 (Specificity)",
      B: "精準率 (Precision)",
      C: "召回率 (Recall / Sensitivity)",
      D: "陰性預測值 (Negative Predictive Value)"
    },
    correctAnswer: "C",
    difficulty: "中",
    source: "111年度第二次能力鑑定題"
  },
  {
    id: "ipas-proj-07",
    category: "AI 專案規劃與方法論",
    question: "在規劃工廠預測性維護 AI 專案時，若發現感測器歷史數據中「設備故障（Faulty）」的標註缺失，且沒有足夠的人力進行人工標記，在專案評估初期最適合採行何種機器學習典範來建立初期異常偵測機制？",
    options: {
      A: "非監督式學習 (Unsupervised Learning) 進行異常檢測 (Anomaly Detection)",
      B: "監督式學習 (Supervised Learning) 訓練多分類決策樹",
      C: "增強學習 (Reinforcement Learning) 規劃代理人最佳化動作",
      D: "半監督式主動學習 (Active Learning) 進行全面模型重訓"
    },
    correctAnswer: "A",
    difficulty: "中",
    source: "官網模擬題"
  },
  {
    id: "ipas-dl-08",
    category: "深度學習與電腦視覺",
    question: "使用梯度下降法（Gradient Descent）訓練深層神經網路時，因為連鎖律（Chain Rule）的乘積項小於 1 的部分多次疊加，常會導致靠近輸入層的網路權重幾乎無法更新。請問此現象稱為什麼，且下列哪一種激活函數（Activation Function）最能有效紓解此問題？",
    options: {
      A: "梯度爆炸 (Gradient Explosion)；使用 Sigmoid",
      B: "梯度消失 (Gradient Vanishing)；使用 ReLU",
      C: "鞍點阻礙 (Saddle Point)；使用 Tanh",
      D: "內部協變變量偏移 (Internal Covariate Shift)；使用 Softmax"
    },
    correctAnswer: "B",
    difficulty: "中",
    source: "112年度第二次能力鑑定題"
  },
  {
    id: "ipas-nlp-09",
    category: "自然語言與大型語言模型",
    question: "近來大型語言模型（LLM）常面臨「幻覺（Hallucination）」，即一本正經地回答虛假謬誤的事實。為了在不重新微調（Fine-tuning）龐大參數的前提下，外部動態檢索企業最新正確文件、說明手冊等作為背景知識提供給 LLM 進行回答。這種架構稱為什麼？",
    options: {
      A: "RLHF (來自人類回饋的強化學習)",
      B: "LoRA (低秩適應微調)",
      C: "RAG (檢索增強生成)",
      D: "CoT (思維鏈提示詞)"
    },
    correctAnswer: "C",
    difficulty: "易",
    source: "113年度精選模擬考題"
  },
  {
    id: "ipas-eth-10",
    category: "AI 倫理與法規隱私",
    question: "金融信貸評估模型在使用複雜非線性的梯度提升決策樹（XGBoost）或神經網絡時，被稱為「黑盒子（Black-Box）」，極易導致用戶對授信駁回感到不滿，且可能涉及性別或年齡等算法偏見（Bias）。為了符合歐盟 GDPR 與現代金融監管要求，最需要導入下列哪一項人工智慧技術範疇？",
    options: {
      A: "對抗性機器學習 (Adversarial Machine Learning)",
      B: "可解釋性人工智慧 (Explainable AI, XAI，如 SHAP 或 LIME)",
      C: "自動化機器學習 (AutoML)",
      D: "超參數調優 (Hyperparameter Tuning)"
    },
    correctAnswer: "B",
    difficulty: "中",
    source: "113年度最新趨勢模擬題"
  }
];

export const CATEGORIES = [
  "全部領域",
  "機器學習與特徵工程",
  "深度學習與電腦視覺",
  "自然語言與大型語言模型",
  "AI 專案規劃與方法論",
  "AI 倫理與法規隱私"
];
