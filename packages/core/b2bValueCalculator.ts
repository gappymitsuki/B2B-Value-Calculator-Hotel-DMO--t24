// B2B Value Calculator - Core Business Logic
// B2B価値計算機 - コアビジネスロジック
//
// Calculates the value that Gappy creates for hotel/DMO partners
// Gappyがホテル・DMOパートナーに提供する価値を計算する
//
// Value Model:
// 1. Staff time savings (工数削減): deflected inquiries × time × cost
// 2. Booking value (予約価値): booking intents/redirects/confirmations × value per unit
// 3. Total value (総価値): time savings + booking value
// 4. Suggested MRR (推奨月額): total value × pricing share (20-40%)
// 5. Contract potential score (契約可能性スコア): heuristic based on value & engagement

// ============================================
// Type Definitions
// ============================================

export interface PartnerValueConfig {
  partnerId: string;

  // Staff cost parameters (スタッフコスト設定)
  staffHourlyCostJpy: number; // Total loaded hourly cost (時給 + 人件費)
  avgInquiryMinutes: number; // Average minutes per inquiry (平均問い合わせ対応時間)
  deflectionRate: number; // 0-1: fraction of sessions replacing inquiries (問い合わせ代替率)

  // Booking value parameters (予約価値設定)
  valuePerBookingIntentJpy: number; // Value per booking intent (予約意向あたりの価値)
  valuePerBookingRedirectJpy: number; // Value per booking redirect (誘導あたりの価値)
  valuePerConfirmedBookingJpy: number; // Value per confirmed booking (確定予約あたりの価値)

  // Pricing heuristic (料金設定ヒューリスティック)
  mrrShareLow: number; // 0-1: lower bound share (下限シェア)
  mrrShareHigh: number; // 0-1: upper bound share (上限シェア)

  // Scoring parameters (スコアリング設定)
  valueScalingFactorJpy: number; // Scaling factor for value score (価値スコア係数)
}

export interface PartnerUsageMetrics {
  sessionsFromPartner: number; // Unique sessions from this partner (ユニークセッション数)
  bookingIntents: number; // Booking intents created (予約意向数)
  bookingRedirects: number; // Redirects to booking providers (予約誘導数)
  bookingConfirms: number; // Confirmed bookings (確定予約数)
  from: Date; // Period start (期間開始)
  to: Date; // Period end (期間終了)
}

export interface PartnerValueResult {
  partnerId: string;
  periodDays: number; // Length of measurement period (測定期間の日数)

  // Time savings (工数削減)
  deflectedInquiries: number; // Estimated inquiries deflected (推定代替問い合わせ数)
  timeSavedHours: number; // Hours of staff time saved (削減された工数)
  costSavingsJpy: number; // Monetary value of time saved (工数削減の金銭価値)

  // Booking value (予約価値)
  bookingValueJpy: number; // Total booking-related value (予約関連価値の合計)
  bookingValueBreakdown: {
    intentsValue: number; // Value from intents (意向価値)
    redirectsValue: number; // Value from redirects (誘導価値)
    confirmsValue: number; // Value from confirmations (確定価値)
  };

  // Total value (総価値)
  totalValueJpy: number; // Cost savings + booking value (工数削減 + 予約価値)

  // Pricing suggestion (料金提案)
  suggestedMrrLowJpy: number; // Suggested MRR lower bound (推奨MRR下限)
  suggestedMrrHighJpy: number; // Suggested MRR upper bound (推奨MRR上限)

  // Contract scoring (契約スコアリング)
  contractPotentialScore: number; // 0-100 score for sales prioritization (契約可能性スコア)
  scoreBreakdown: {
    valueScore: number; // 0-60: based on total value (価値ベーススコア)
    sessionScore: number; // 0-20: based on session volume (セッション量スコア)
    intentScore: number; // 0-20: based on booking intent volume (予約意向量スコア)
  };
}

// ============================================
// Calculation Functions
// ============================================

/**
 * Calculate the value that Gappy creates for a partner
 * パートナーに対してGappyが創出する価値を計算する
 *
 * This is the main calculation function that combines:
 * - Staff time savings from deflected inquiries
 * - Booking-related value from intents, redirects, and confirmations
 * - Pricing suggestions based on value created
 * - Contract potential scoring for sales prioritization
 *
 * @param config - Partner-specific configuration and assumptions
 * @param metrics - Actual usage metrics for the period
 * @returns Comprehensive value calculation results
 */
export function calculatePartnerValue(
  config: PartnerValueConfig,
  metrics: PartnerUsageMetrics
): PartnerValueResult {
  // Calculate period length in days
  // 期間の日数を計算
  const periodMs = metrics.to.getTime() - metrics.from.getTime();
  const periodDays = Math.max(1, periodMs / (1000 * 60 * 60 * 24));

  // ========================================
  // 1. Staff Time Savings (工数削減)
  // ========================================

  // Calculate how many inquiries were deflected by Gappy
  // Gappyによって代替された問い合わせ数を計算
  // Assumption: deflectionRate of sessions replace a staff inquiry
  const deflectedInquiries = Math.floor(
    metrics.sessionsFromPartner * config.deflectionRate
  );

  // Calculate hours saved
  // 削減された工数（時間）を計算
  const timeSavedHours =
    (deflectedInquiries * config.avgInquiryMinutes) / 60;

  // Calculate monetary value of time saved
  // 削減工数の金銭価値を計算
  const costSavingsJpy = Math.floor(
    timeSavedHours * config.staffHourlyCostJpy
  );

  // ========================================
  // 2. Booking Value (予約価値)
  // ========================================

  // Calculate value from booking intents
  // 予約意向からの価値を計算
  const intentsValue =
    metrics.bookingIntents * config.valuePerBookingIntentJpy;

  // Calculate value from booking redirects
  // 予約誘導からの価値を計算
  const redirectsValue =
    metrics.bookingRedirects * config.valuePerBookingRedirectJpy;

  // Calculate value from confirmed bookings
  // 確定予約からの価値を計算
  const confirmsValue =
    metrics.bookingConfirms * config.valuePerConfirmedBookingJpy;

  // Total booking value
  // 予約価値の合計
  const bookingValueJpy = intentsValue + redirectsValue + confirmsValue;

  const bookingValueBreakdown = {
    intentsValue,
    redirectsValue,
    confirmsValue,
  };

  // ========================================
  // 3. Total Value Created (総価値)
  // ========================================

  const totalValueJpy = costSavingsJpy + bookingValueJpy;

  // ========================================
  // 4. Suggested MRR (推奨月額料金)
  // ========================================

  // Normalize to 30-day period if necessary
  // 30日間に正規化（必要な場合）
  const normalizedValueJpy = totalValueJpy * (30 / periodDays);

  // Calculate MRR range based on value share
  // 価値シェアに基づいてMRRレンジを計算
  // We price at 20-40% of value created (configurable)
  const suggestedMrrLowJpy = Math.floor(
    normalizedValueJpy * clamp(config.mrrShareLow, 0, 1)
  );

  const suggestedMrrHighJpy = Math.floor(
    normalizedValueJpy * clamp(config.mrrShareHigh, 0, 1)
  );

  // ========================================
  // 5. Contract Potential Score (契約可能性スコア)
  // ========================================

  const scoreBreakdown = calculateContractPotentialScore(
    config,
    metrics,
    normalizedValueJpy
  );

  const contractPotentialScore = clamp(
    scoreBreakdown.valueScore +
      scoreBreakdown.sessionScore +
      scoreBreakdown.intentScore,
    0,
    100
  );

  // ========================================
  // Return Result
  // ========================================

  return {
    partnerId: config.partnerId,
    periodDays: Math.round(periodDays),
    deflectedInquiries,
    timeSavedHours: roundToDecimals(timeSavedHours, 1),
    costSavingsJpy,
    bookingValueJpy,
    bookingValueBreakdown,
    totalValueJpy,
    suggestedMrrLowJpy,
    suggestedMrrHighJpy,
    contractPotentialScore: Math.round(contractPotentialScore),
    scoreBreakdown,
  };
}

/**
 * Calculate contract potential score (0-100)
 * 契約可能性スコアを計算 (0-100)
 *
 * Scoring heuristic:
 * - Value score (0-60): Based on total value created
 * - Session score (0-20): Based on session volume (engagement)
 * - Intent score (0-20): Based on booking intent volume (conversion)
 *
 * This is a simple heuristic to help prioritize sales efforts.
 * Higher scores indicate partners more likely to convert and pay.
 *
 * @param config - Partner configuration
 * @param metrics - Usage metrics
 * @param normalizedValueJpy - Total value normalized to 30 days
 * @returns Score breakdown
 */
function calculateContractPotentialScore(
  config: PartnerValueConfig,
  metrics: PartnerUsageMetrics,
  normalizedValueJpy: number
): {
  valueScore: number;
  sessionScore: number;
  intentScore: number;
} {
  // Value score (0-60): Higher value = higher score
  // 価値スコア (0-60): 価値が高いほどスコアが高い
  // We use the scaling factor to normalize across different partner sizes
  const valueScore = clamp(
    (normalizedValueJpy / config.valueScalingFactorJpy) * 60,
    0,
    60
  );

  // Session score (0-20): Based on session volume
  // セッションスコア (0-20): セッション数に基づく
  // Logarithmic scale to handle wide range of volumes
  const sessionScore = clamp(
    Math.log10(metrics.sessionsFromPartner + 1) * 10,
    0,
    20
  );

  // Intent score (0-20): Based on booking intent volume
  // 意向スコア (0-20): 予約意向数に基づく
  // Higher conversion intent = more valuable partner
  const intentScore = clamp(
    Math.log10(metrics.bookingIntents + 1) * 10,
    0,
    20
  );

  return {
    valueScore: roundToDecimals(valueScore, 1),
    sessionScore: roundToDecimals(sessionScore, 1),
    intentScore: roundToDecimals(intentScore, 1),
  };
}

// ============================================
// Utility Functions
// ============================================

/**
 * Clamp a number between min and max
 * 数値を最小値と最大値の間に制限する
 */
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Round to specified number of decimal places
 * 指定された小数点以下の桁数に丸める
 */
function roundToDecimals(value: number, decimals: number): number {
  const multiplier = Math.pow(10, decimals);
  return Math.round(value * multiplier) / multiplier;
}

// ============================================
// Default Configuration Factory
// ============================================

/**
 * Create a default configuration for a partner
 * パートナーのデフォルト設定を作成する
 *
 * These are sensible defaults for a typical Japanese hotel/hostel.
 * Should be customized per partner based on their specific situation.
 *
 * @param partnerId - Partner ID
 * @returns Default configuration
 */
export function createDefaultConfig(
  partnerId: string
): PartnerValueConfig {
  return {
    partnerId,
    // Staff cost: ¥3000/hour (typical loaded cost for front desk staff)
    // スタッフコスト: 3000円/時 (フロントスタッフの標準的な人件費)
    staffHourlyCostJpy: 3000,

    // Average inquiry: 6 minutes (reasonable for "what to do" questions)
    // 平均問い合わせ時間: 6分 (「何ができるか」という質問の標準的な時間)
    avgInquiryMinutes: 6,

    // Deflection rate: 30% (conservative assumption)
    // 代替率: 30% (控えめな想定)
    deflectionRate: 0.3,

    // Booking intent value: ¥800 (CPA-style value per intent)
    // 予約意向価値: 800円 (意向あたりのCPA的価値)
    valuePerBookingIntentJpy: 800,

    // Redirect value: ¥0 (conservative - no value unless confirmed)
    // 誘導価値: 0円 (保守的 - 確定しない限り価値なし)
    valuePerBookingRedirectJpy: 0,

    // Confirmed booking: ¥5000 (high value for actual booking)
    // 確定予約: 5000円 (実際の予約の高価値)
    valuePerConfirmedBookingJpy: 5000,

    // MRR share: 20-40% of value created
    // MRRシェア: 創出価値の20-40%
    mrrShareLow: 0.2,
    mrrShareHigh: 0.4,

    // Value scaling: ¥50,000 = ~50 points
    // 価値係数: 50,000円 ≈ 50点
    valueScalingFactorJpy: 50000,
  };
}
