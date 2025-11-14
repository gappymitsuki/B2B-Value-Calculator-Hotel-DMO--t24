// B2B Value Calculator API - Summary Endpoint
// B2B価値計算API - サマリーエンドポイント
//
// GET /api/b2b-value-calculator/[partnerId]/summary?from=YYYY-MM-DD&to=YYYY-MM-DD
//
// Returns comprehensive value calculation for a partner including:
// - Usage metrics (sessions, bookings, etc.)
// - Cost savings from deflected inquiries
// - Booking value from intents/redirects/confirmations
// - Suggested MRR range
// - Contract potential score

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@gappy/db";
import {
  fetchPartnerUsageMetrics,
  fetchPartnerValueConfig,
} from "@gappy/db/b2bValueMetrics";
import {
  calculatePartnerValue,
  type PartnerValueConfig,
  type PartnerUsageMetrics,
  type PartnerValueResult,
} from "@gappy/core";

// ============================================
// Response Types
// ============================================

interface B2BValueSummaryResponse {
  partnerId: string;
  partnerName: string;
  partnerType: string;
  period: {
    from: string; // ISO date string
    to: string; // ISO date string
    days: number;
  };
  config: PartnerValueConfig;
  metrics: PartnerUsageMetrics & {
    from: string; // ISO date string
    to: string; // ISO date string
  };
  result: PartnerValueResult;
}

interface ErrorResponse {
  error: string;
  details?: string;
}

// ============================================
// GET Handler
// ============================================

export async function GET(
  request: NextRequest,
  { params }: { params: { partnerId: string } }
): Promise<NextResponse<B2BValueSummaryResponse | ErrorResponse>> {
  try {
    const { partnerId } = params;
    const searchParams = request.nextUrl.searchParams;

    // Parse and validate query parameters
    // クエリパラメータを解析・検証
    const fromStr = searchParams.get("from");
    const toStr = searchParams.get("to");

    if (!fromStr || !toStr) {
      return NextResponse.json(
        {
          error: "Missing required query parameters",
          details: "Both 'from' and 'to' date parameters are required (YYYY-MM-DD format)",
        },
        { status: 400 }
      );
    }

    // Parse dates
    // 日付を解析
    const from = new Date(fromStr);
    const to = new Date(toStr);

    // Validate dates
    // 日付を検証
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      return NextResponse.json(
        {
          error: "Invalid date format",
          details: "Dates must be in ISO format (YYYY-MM-DD)",
        },
        { status: 400 }
      );
    }

    if (from > to) {
      return NextResponse.json(
        {
          error: "Invalid date range",
          details: "'from' date must be before or equal to 'to' date",
        },
        { status: 400 }
      );
    }

    // Fetch partner to verify it exists
    // パートナーが存在するか確認
    const partner = await prisma.partner.findUnique({
      where: { id: partnerId },
      select: {
        id: true,
        name: true,
        type: true,
      },
    });

    if (!partner) {
      return NextResponse.json(
        {
          error: "Partner not found",
          details: `No partner found with ID: ${partnerId}`,
        },
        { status: 404 }
      );
    }

    // Fetch partner value configuration
    // パートナーの価値計算設定を取得
    const configWithPartner = await fetchPartnerValueConfig(partnerId);

    if (!configWithPartner) {
      return NextResponse.json(
        {
          error: "Partner value configuration not found",
          details: `No value configuration found for partner: ${partnerId}. Please create a configuration first.`,
        },
        { status: 404 }
      );
    }

    // Extract config (remove partner relation for response)
    // 設定を抽出（レスポンス用にpartnerリレーションを除去）
    const config: PartnerValueConfig = {
      partnerId: configWithPartner.partnerId,
      staffHourlyCostJpy: configWithPartner.staffHourlyCostJpy,
      avgInquiryMinutes: configWithPartner.avgInquiryMinutes,
      deflectionRate: configWithPartner.deflectionRate,
      valuePerBookingIntentJpy: configWithPartner.valuePerBookingIntentJpy,
      valuePerBookingRedirectJpy: configWithPartner.valuePerBookingRedirectJpy,
      valuePerConfirmedBookingJpy: configWithPartner.valuePerConfirmedBookingJpy,
      mrrShareLow: configWithPartner.mrrShareLow,
      mrrShareHigh: configWithPartner.mrrShareHigh,
      valueScalingFactorJpy: configWithPartner.valueScalingFactorJpy,
    };

    // Fetch usage metrics
    // 利用メトリクスを取得
    const metrics = await fetchPartnerUsageMetrics({
      partnerId,
      from,
      to,
    });

    // Calculate value
    // 価値を計算
    const result = calculatePartnerValue(config, metrics);

    // Build response
    // レスポンスを構築
    const response: B2BValueSummaryResponse = {
      partnerId: partner.id,
      partnerName: partner.name,
      partnerType: partner.type,
      period: {
        from: from.toISOString(),
        to: to.toISOString(),
        days: result.periodDays,
      },
      config,
      metrics: {
        ...metrics,
        from: metrics.from.toISOString(),
        to: metrics.to.toISOString(),
      },
      result,
    };

    return NextResponse.json(response, { status: 200 });
  } catch (error) {
    console.error("Error in B2B value calculator API:", error);

    return NextResponse.json(
      {
        error: "Internal server error",
        details:
          error instanceof Error ? error.message : "Unknown error occurred",
      },
      { status: 500 }
    );
  }
}
