export interface MlProductPrediction {
  productId: string;
  name: string;
  slug: string;
  category: string;
  image: string | null;
  price: number;
  stock: number | null;
  restockAlert: boolean;
  mlScore: number;
  winProbability: number;
  confidence: number;
  trend: string;
  predictedUnits: number;
  projectedRevenue: number;
  totalUnitsSold: number;
  recent14dUnits: number;
  prev14dUnits: number;
  growthPct: number;
  orders30d: number;
  weeklySeries: number[];
  reasons: string[];
}

export interface MlCategoryForecast {
  category: string;
  predictedUnits: number;
  projectedRevenue: number;
  topProduct: string;
  momentumScore: number;
}

export interface MlForecastResponse {
  engine: 'python' | 'ts-fallback';
  pythonVersion?: string;
  algorithm: string;
  generatedAt: string;
  horizonDays: number;
  ordersAnalyzed: number;
  productsEvaluated: number;
  topPick: MlProductPrediction | null;
  predictions: MlProductPrediction[];
  categoryForecast: MlCategoryForecast[];
}

