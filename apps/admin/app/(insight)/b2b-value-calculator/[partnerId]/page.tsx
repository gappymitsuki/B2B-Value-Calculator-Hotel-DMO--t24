// B2B Value Calculator - Partner Detail Page
// B2B価値計算機 - パートナー詳細ページ
//
// Displays comprehensive value calculation for a specific partner including:
// - Total value created (cost savings + booking value)
// - Suggested MRR range
// - Contract potential score
// - Detailed breakdowns of all metrics and assumptions

"use client";

import { useEffect, useState } from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@gappy/ui";

// ============================================
// Types (matching API response)
// ============================================

interface B2BValueSummaryResponse {
  partnerId: string;
  partnerName: string;
  partnerType: string;
  period: {
    from: string;
    to: string;
    days: number;
  };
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
  };
  metrics: {
    sessionsFromPartner: number;
    bookingIntents: number;
    bookingRedirects: number;
    bookingConfirms: number;
  };
  result: {
    periodDays: number;
    deflectedInquiries: number;
    timeSavedHours: number;
    costSavingsJpy: number;
    bookingValueJpy: number;
    bookingValueBreakdown: {
      intentsValue: number;
      redirectsValue: number;
      confirmsValue: number;
    };
    totalValueJpy: number;
    suggestedMrrLowJpy: number;
    suggestedMrrHighJpy: number;
    contractPotentialScore: number;
    scoreBreakdown: {
      valueScore: number;
      sessionScore: number;
      intentScore: number;
    };
  };
}

// ============================================
// Date Range Presets
// ============================================

const DATE_RANGE_PRESETS = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
];

// ============================================
// Main Component
// ============================================

export default function B2BValueCalculatorPage({
  params,
}: {
  params: { partnerId: string };
}) {
  const { partnerId } = params;

  // State
  const [data, setData] = useState<B2BValueSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState(30); // Default: last 30 days

  // Fetch data when component mounts or date range changes
  // コンポーネントマウント時または日付範囲変更時にデータを取得
  useEffect(() => {
    fetchData();
  }, [partnerId, dateRange]);

  async function fetchData() {
    try {
      setLoading(true);
      setError(null);

      // Calculate date range
      // 日付範囲を計算
      const to = new Date();
      const from = new Date();
      from.setDate(from.getDate() - dateRange);

      const fromStr = from.toISOString().split("T")[0];
      const toStr = to.toISOString().split("T")[0];

      // Fetch data from API
      // APIからデータを取得
      const response = await fetch(
        `/api/b2b-value-calculator/${partnerId}/summary?from=${fromStr}&to=${toStr}`
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to fetch data");
      }

      const result = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  // ========================================
  // Loading & Error States
  // ========================================

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2 mb-8"></div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-32 bg-gray-200 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-7xl mx-auto">
          <Card>
            <CardContent className="py-8">
              <div className="text-center">
                <h3 className="text-lg font-semibold text-red-600 mb-2">
                  Error Loading Data
                </h3>
                <p className="text-gray-600">{error}</p>
                <button
                  onClick={fetchData}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
                >
                  Retry
                </button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (!data) {
    return null;
  }

  // ========================================
  // Render Main Content
  // ========================================

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            B2B Value Calculator
            <span className="text-sm font-normal text-gray-500 ml-3">
              (Hotel/DMO)
            </span>
          </h1>
          <p className="text-gray-600">
            Estimate cost savings and booking value created by Gappy for this partner
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Gappy導入による工数削減・予約価値を可視化
          </p>
        </div>

        {/* Partner Info & Date Range Selector */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {data.partnerName}
            </h2>
            <p className="text-sm text-gray-500">
              {data.partnerType} • Partner ID: {data.partnerId}
            </p>
          </div>
          <div className="flex gap-2">
            {DATE_RANGE_PRESETS.map((preset) => (
              <button
                key={preset.days}
                onClick={() => setDateRange(preset.days)}
                className={`px-4 py-2 rounded text-sm font-medium transition-colors ${
                  dateRange === preset.days
                    ? "bg-blue-600 text-white"
                    : "bg-white text-gray-700 border border-gray-300 hover:bg-gray-50"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Top Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <MetricCard
            title="Total Value Created"
            value={formatCurrency(data.result.totalValueJpy)}
            subtitle={`Over ${data.result.periodDays} days`}
            variant="primary"
          />
          <MetricCard
            title="Suggested MRR Range"
            value={`${formatCurrency(data.result.suggestedMrrLowJpy)} – ${formatCurrency(data.result.suggestedMrrHighJpy)}`}
            subtitle="20-40% of value"
            variant="success"
          />
          <MetricCard
            title="Contract Potential"
            value={`${data.result.contractPotentialScore}/100`}
            subtitle="Sales priority score"
            variant="info"
          />
          <MetricCard
            title="Time Saved"
            value={`${data.result.timeSavedHours}h`}
            subtitle={`≈ ${formatCurrency(data.result.costSavingsJpy)}`}
            variant="default"
          />
        </div>

        {/* Time Savings Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Time Savings & Cost Reduction</CardTitle>
            <CardDescription>
              工数削減・コスト削減 - Staff time saved by deflecting inquiries
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Metric</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Sessions from Partner</TableCell>
                  <TableCell>{data.metrics.sessionsFromPartner.toLocaleString()}</TableCell>
                  <TableCell className="text-gray-600">
                    Total unique sessions originating from this partner
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Deflection Rate</TableCell>
                  <TableCell>{(data.config.deflectionRate * 100).toFixed(0)}%</TableCell>
                  <TableCell className="text-gray-600">
                    Fraction of sessions replacing staff inquiries
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Deflected Inquiries</TableCell>
                  <TableCell>{data.result.deflectedInquiries.toLocaleString()}</TableCell>
                  <TableCell className="text-gray-600">
                    Estimated inquiries handled by Gappy instead of staff
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Avg Inquiry Time</TableCell>
                  <TableCell>{data.config.avgInquiryMinutes} min</TableCell>
                  <TableCell className="text-gray-600">
                    Average minutes per inquiry
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Time Saved</TableCell>
                  <TableCell className="font-semibold">{data.result.timeSavedHours}h</TableCell>
                  <TableCell className="text-gray-600">
                    Total hours of staff time saved
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Staff Hourly Cost</TableCell>
                  <TableCell>{formatCurrency(data.config.staffHourlyCostJpy)}/h</TableCell>
                  <TableCell className="text-gray-600">
                    Loaded cost per hour (wage + overhead)
                  </TableCell>
                </TableRow>
                <TableRow className="bg-blue-50">
                  <TableCell className="font-bold">Cost Savings</TableCell>
                  <TableCell className="font-bold text-blue-600">
                    {formatCurrency(data.result.costSavingsJpy)}
                  </TableCell>
                  <TableCell className="text-gray-600">
                    Monetary value of time saved
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Booking Value Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Booking Value Breakdown</CardTitle>
            <CardDescription>
              予約価値内訳 - Value from booking intents, redirects, and confirmations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Count</TableHead>
                  <TableHead>Value per Unit</TableHead>
                  <TableHead>Total Value</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">
                    Booking Intents
                    <br />
                    <span className="text-xs text-gray-500">予約意向</span>
                  </TableCell>
                  <TableCell>{data.metrics.bookingIntents.toLocaleString()}</TableCell>
                  <TableCell>{formatCurrency(data.config.valuePerBookingIntentJpy)}</TableCell>
                  <TableCell className="font-semibold">
                    {formatCurrency(data.result.bookingValueBreakdown.intentsValue)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    Booking Redirects
                    <br />
                    <span className="text-xs text-gray-500">予約誘導</span>
                  </TableCell>
                  <TableCell>{data.metrics.bookingRedirects.toLocaleString()}</TableCell>
                  <TableCell>{formatCurrency(data.config.valuePerBookingRedirectJpy)}</TableCell>
                  <TableCell className="font-semibold">
                    {formatCurrency(data.result.bookingValueBreakdown.redirectsValue)}
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    Confirmed Bookings
                    <br />
                    <span className="text-xs text-gray-500">確定予約</span>
                  </TableCell>
                  <TableCell>{data.metrics.bookingConfirms.toLocaleString()}</TableCell>
                  <TableCell>{formatCurrency(data.config.valuePerConfirmedBookingJpy)}</TableCell>
                  <TableCell className="font-semibold">
                    {formatCurrency(data.result.bookingValueBreakdown.confirmsValue)}
                  </TableCell>
                </TableRow>
                <TableRow className="bg-green-50">
                  <TableCell className="font-bold">Total Booking Value</TableCell>
                  <TableCell>-</TableCell>
                  <TableCell>-</TableCell>
                  <TableCell className="font-bold text-green-600">
                    {formatCurrency(data.result.bookingValueJpy)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Contract Potential Score Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Contract Potential Score Breakdown</CardTitle>
            <CardDescription>
              契約可能性スコア内訳 - Heuristic for sales prioritization
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">
                  Total Score
                </span>
                <span className="text-2xl font-bold text-blue-600">
                  {data.result.contractPotentialScore}/100
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-3">
                <div
                  className="bg-blue-600 h-3 rounded-full transition-all"
                  style={{ width: `${data.result.contractPotentialScore}%` }}
                ></div>
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Component</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Max</TableHead>
                  <TableHead>Description</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Value Score</TableCell>
                  <TableCell>{data.result.scoreBreakdown.valueScore.toFixed(1)}</TableCell>
                  <TableCell>60</TableCell>
                  <TableCell className="text-gray-600">
                    Based on total value created
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Session Score</TableCell>
                  <TableCell>{data.result.scoreBreakdown.sessionScore.toFixed(1)}</TableCell>
                  <TableCell>20</TableCell>
                  <TableCell className="text-gray-600">
                    Based on session volume (engagement)
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Intent Score</TableCell>
                  <TableCell>{data.result.scoreBreakdown.intentScore.toFixed(1)}</TableCell>
                  <TableCell>20</TableCell>
                  <TableCell className="text-gray-600">
                    Based on booking intent volume (conversion)
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Assumptions (Configuration) Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Partner Configuration & Assumptions</CardTitle>
            <CardDescription>
              パートナー設定・想定値 - All calculations are based on these configurable values
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <ConfigItem
                label="Staff Hourly Cost"
                value={formatCurrency(data.config.staffHourlyCostJpy) + "/h"}
                description="Loaded cost including overhead"
              />
              <ConfigItem
                label="Avg Inquiry Time"
                value={`${data.config.avgInquiryMinutes} min`}
                description="Average minutes per inquiry"
              />
              <ConfigItem
                label="Deflection Rate"
                value={`${(data.config.deflectionRate * 100).toFixed(0)}%`}
                description="Sessions replacing inquiries"
              />
              <ConfigItem
                label="Booking Intent Value"
                value={formatCurrency(data.config.valuePerBookingIntentJpy)}
                description="Value per intent"
              />
              <ConfigItem
                label="Booking Redirect Value"
                value={formatCurrency(data.config.valuePerBookingRedirectJpy)}
                description="Value per redirect"
              />
              <ConfigItem
                label="Confirmed Booking Value"
                value={formatCurrency(data.config.valuePerConfirmedBookingJpy)}
                description="Value per confirmation"
              />
              <ConfigItem
                label="MRR Share (Low)"
                value={`${(data.config.mrrShareLow * 100).toFixed(0)}%`}
                description="Lower bound of value share"
              />
              <ConfigItem
                label="MRR Share (High)"
                value={`${(data.config.mrrShareHigh * 100).toFixed(0)}%`}
                description="Upper bound of value share"
              />
            </div>
          </CardContent>
        </Card>

        {/* Sales Narrative Helper */}
        <Card>
          <CardHeader>
            <CardTitle>Sales Narrative</CardTitle>
            <CardDescription>
              営業用ナラティブ - Use this summary in sales conversations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <p className="text-gray-800 leading-relaxed">
                In the last <strong>{data.result.periodDays} days</strong>, Gappy is estimated
                to have saved your staff approximately{" "}
                <strong className="text-blue-600">{data.result.timeSavedHours} hours</strong> and
                generated{" "}
                <strong className="text-green-600">
                  {formatCurrency(data.result.bookingValueJpy)}
                </strong>{" "}
                in booking-related value, for a total of{" "}
                <strong className="text-purple-600">
                  {formatCurrency(data.result.totalValueJpy)}
                </strong>{" "}
                of value created. Based on that, a monthly fee of{" "}
                <strong className="text-orange-600">
                  {formatCurrency(data.result.suggestedMrrLowJpy)}–
                  {formatCurrency(data.result.suggestedMrrHighJpy)}
                </strong>{" "}
                (20-40% of value) would still leave a strong ROI for your business.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ============================================
// Helper Components
// ============================================

interface MetricCardProps {
  title: string;
  value: string;
  subtitle: string;
  variant: "primary" | "success" | "info" | "default";
}

function MetricCard({ title, value, subtitle, variant }: MetricCardProps) {
  const variantClasses = {
    primary: "border-blue-200 bg-blue-50",
    success: "border-green-200 bg-green-50",
    info: "border-purple-200 bg-purple-50",
    default: "border-gray-200 bg-white",
  };

  const valueClasses = {
    primary: "text-blue-700",
    success: "text-green-700",
    info: "text-purple-700",
    default: "text-gray-900",
  };

  return (
    <Card className={variantClasses[variant]}>
      <CardContent className="py-6">
        <h3 className="text-sm font-medium text-gray-600 mb-2">{title}</h3>
        <p className={`text-2xl font-bold ${valueClasses[variant]} mb-1`}>
          {value}
        </p>
        <p className="text-xs text-gray-500">{subtitle}</p>
      </CardContent>
    </Card>
  );
}

interface ConfigItemProps {
  label: string;
  value: string;
  description: string;
}

function ConfigItem({ label, value, description }: ConfigItemProps) {
  return (
    <div className="border border-gray-200 rounded-lg p-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className="text-lg font-semibold text-gray-900">{value}</span>
      </div>
      <p className="text-xs text-gray-500">{description}</p>
    </div>
  );
}

// ============================================
// Utility Functions
// ============================================

function formatCurrency(amount: number): string {
  return `¥${amount.toLocaleString("ja-JP")}`;
}
