// B2B Value Metrics - Data Access Layer
// B2B価値メトリクスのデータアクセス層
//
// Fetches partner-specific usage metrics for value calculation
// パートナー固有の利用データを取得して価値計算に使用する

import { prisma } from "./client";

export interface FetchPartnerUsageParams {
  partnerId: string;
  from: Date;
  to: Date;
}

export interface PartnerUsageMetrics {
  sessionsFromPartner: number;
  bookingIntents: number;
  bookingRedirects: number;
  bookingConfirms: number;
  from: Date;
  to: Date;
}

/**
 * Fetch usage metrics for a partner within a date range
 * パートナーの利用メトリクスを指定期間で取得する
 *
 * @param params - Partner ID and date range
 * @returns Usage metrics including sessions, booking intents, redirects, and confirmations
 */
export async function fetchPartnerUsageMetrics(
  params: FetchPartnerUsageParams
): Promise<PartnerUsageMetrics> {
  const { partnerId, from, to } = params;

  // Count unique sessions from this partner
  // このパートナーからのユニークセッション数をカウント
  // We use SESSION_START events to track session origination
  const sessionStartEvents = await prisma.eventLog.findMany({
    where: {
      partnerId,
      eventType: "SESSION_START",
      createdAt: {
        gte: from,
        lte: to,
      },
    },
    select: {
      sessionId: true,
    },
    distinct: ["sessionId"],
  });

  const sessionsFromPartner = sessionStartEvents.length;

  // Count booking intents created from this partner
  // このパートナーからの予約意向数をカウント
  const bookingIntents = await prisma.bookingIntent.count({
    where: {
      partnerId,
      createdAt: {
        gte: from,
        lte: to,
      },
    },
  });

  // Count booking redirect events
  // 予約サイト誘導イベント数をカウント
  const bookingRedirects = await prisma.eventLog.count({
    where: {
      partnerId,
      eventType: "BOOKING_REDIRECT_PERFORMED",
      createdAt: {
        gte: from,
        lte: to,
      },
    },
  });

  // Count booking confirmation events
  // 予約確定イベント数をカウント
  const bookingConfirms = await prisma.eventLog.count({
    where: {
      partnerId,
      eventType: "BOOKING_CONFIRMED",
      createdAt: {
        gte: from,
        lte: to,
      },
    },
  });

  return {
    sessionsFromPartner,
    bookingIntents,
    bookingRedirects,
    bookingConfirms,
    from,
    to,
  };
}

/**
 * Fetch partner value configuration
 * パートナーの価値計算設定を取得する
 *
 * @param partnerId - Partner ID
 * @returns Partner value config or null if not found
 */
export async function fetchPartnerValueConfig(partnerId: string) {
  return prisma.partnerValueConfig.findUnique({
    where: { partnerId },
    include: {
      partner: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
    },
  });
}

/**
 * Create or update partner value configuration
 * パートナーの価値計算設定を作成または更新する
 *
 * @param partnerId - Partner ID
 * @param config - Configuration values
 * @returns Created or updated config
 */
export async function upsertPartnerValueConfig(
  partnerId: string,
  config: {
    staffHourlyCostJpy: number;
    avgInquiryMinutes: number;
    deflectionRate: number;
    valuePerBookingIntentJpy: number;
    valuePerBookingRedirectJpy: number;
    valuePerConfirmedBookingJpy: number;
    mrrShareLow: number;
    mrrShareHigh: number;
    valueScalingFactorJpy: number;
  }
) {
  return prisma.partnerValueConfig.upsert({
    where: { partnerId },
    create: {
      partnerId,
      ...config,
    },
    update: config,
  });
}
