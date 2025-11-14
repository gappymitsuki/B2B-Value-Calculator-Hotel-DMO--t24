# Gappy B2B Value Calculator v1

An internal tool for calculating and visualizing the value that Gappy creates for hotel/DMO partners.

## Overview

The B2B Value Calculator helps Gappy's founders, PMs, and BD team quantify the value we provide to partners through:

- **Staff Time Savings** (工数削減): Estimated hours and cost saved by deflecting guest inquiries
- **Booking Value** (予約価値): Revenue generated from booking intents, redirects, and confirmations
- **Suggested MRR** (推奨月額): Pricing recommendation based on value created
- **Contract Potential Score** (契約可能性スコア): Sales prioritization heuristic

## Architecture

This is a TypeScript monorepo using:

- **Turborepo** for build orchestration
- **pnpm** for package management
- **Next.js 14** (App Router) for the admin app
- **Prisma** for database ORM
- **Tailwind CSS** for styling

### Project Structure

```
.
├── apps/
│   └── admin/              # Next.js admin dashboard
│       └── app/
│           ├── api/        # API routes
│           └── (insight)/  # UI pages
├── packages/
│   ├── core/               # Business logic (value calculation)
│   ├── db/                 # Prisma schema & data access
│   └── ui/                 # Shared React components
└── ...
```

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 8+
- PostgreSQL database

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd B2B-Value-Calculator-Hotel-DMO--t24
```

2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your DATABASE_URL
```

4. Set up the database:
```bash
pnpm db:push  # Push schema to database
```

### Development

Start the development server:
```bash
pnpm dev
```

The admin app will be available at `http://localhost:3000`

### Database Management

```bash
# Push schema changes to database
pnpm db:push

# Run migrations
pnpm db:migrate

# Open Prisma Studio (database GUI)
pnpm db:studio
```

## Usage

### 1. Create Partner Value Configuration

Before calculating value for a partner, you need to create their configuration. This can be done via Prisma Studio or programmatically:

```typescript
import { upsertPartnerValueConfig } from "@gappy/db/b2bValueMetrics";

await upsertPartnerValueConfig("partner-id", {
  staffHourlyCostJpy: 3000,
  avgInquiryMinutes: 6,
  deflectionRate: 0.3,
  valuePerBookingIntentJpy: 800,
  valuePerBookingRedirectJpy: 0,
  valuePerConfirmedBookingJpy: 5000,
  mrrShareLow: 0.2,
  mrrShareHigh: 0.4,
  valueScalingFactorJpy: 50000,
});
```

### 2. View Value Calculator

Navigate to:
```
/b2b-value-calculator/[partnerId]
```

Example: `http://localhost:3000/b2b-value-calculator/clwxyz123`

### 3. API Access

**GET** `/api/b2b-value-calculator/[partnerId]/summary`

Query parameters:
- `from` (required): Start date (YYYY-MM-DD)
- `to` (required): End date (YYYY-MM-DD)

Example:
```
GET /api/b2b-value-calculator/clwxyz123/summary?from=2024-01-01&to=2024-01-31
```

## Value Calculation Model

### 1. Time Savings (工数削減)

```
deflectedInquiries = sessionsFromPartner × deflectionRate
timeSavedHours = deflectedInquiries × avgInquiryMinutes ÷ 60
costSavingsJpy = timeSavedHours × staffHourlyCostJpy
```

### 2. Booking Value (予約価値)

```
bookingValueJpy =
    (bookingIntents × valuePerBookingIntentJpy) +
    (bookingRedirects × valuePerBookingRedirectJpy) +
    (bookingConfirms × valuePerConfirmedBookingJpy)
```

### 3. Total Value & MRR (総価値・月額)

```
totalValueJpy = costSavingsJpy + bookingValueJpy
suggestedMrrLowJpy = totalValueJpy × mrrShareLow
suggestedMrrHighJpy = totalValueJpy × mrrShareHigh
```

### 4. Contract Potential Score (契約可能性スコア)

Simple heuristic (0-100):
- **Value Score** (0-60): Based on total value created
- **Session Score** (0-20): Based on session volume
- **Intent Score** (0-20): Based on booking intent volume

## Configuration Parameters

All calculations are based on partner-specific assumptions stored in `PartnerValueConfig`:

| Parameter | Type | Description | Default |
|-----------|------|-------------|---------|
| `staffHourlyCostJpy` | number | Staff hourly cost (¥) | 3000 |
| `avgInquiryMinutes` | number | Avg minutes per inquiry | 6 |
| `deflectionRate` | 0-1 | % of sessions replacing inquiries | 0.3 |
| `valuePerBookingIntentJpy` | number | Value per intent (¥) | 800 |
| `valuePerBookingRedirectJpy` | number | Value per redirect (¥) | 0 |
| `valuePerConfirmedBookingJpy` | number | Value per confirmation (¥) | 5000 |
| `mrrShareLow` | 0-1 | MRR lower bound (% of value) | 0.2 |
| `mrrShareHigh` | 0-1 | MRR upper bound (% of value) | 0.4 |
| `valueScalingFactorJpy` | number | Scaling for score calculation | 50000 |

## Key Files

### Core Business Logic
- `packages/core/b2bValueCalculator.ts` - Value calculation functions

### Data Access
- `packages/db/schema.prisma` - Database schema
- `packages/db/b2bValueMetrics.ts` - Usage metrics queries

### API
- `apps/admin/app/api/b2b-value-calculator/[partnerId]/summary/route.ts` - API endpoint

### UI
- `apps/admin/app/(insight)/b2b-value-calculator/[partnerId]/page.tsx` - Main UI page

## Development Notes

### Testing with Sample Data

You can seed sample data for testing:

```sql
-- Create a test partner
INSERT INTO "Partner" (id, name, type)
VALUES ('test-partner-1', 'Test Hotel', 'HOTEL');

-- Create value config
INSERT INTO "PartnerValueConfig" (
  id, "partnerId",
  "staffHourlyCostJpy", "avgInquiryMinutes", "deflectionRate",
  "valuePerBookingIntentJpy", "valuePerBookingRedirectJpy", "valuePerConfirmedBookingJpy",
  "mrrShareLow", "mrrShareHigh", "valueScalingFactorJpy"
) VALUES (
  'config-1', 'test-partner-1',
  3000, 6, 0.3,
  800, 0, 5000,
  0.2, 0.4, 50000
);

-- Create sample event logs
INSERT INTO "EventLog" (id, "eventType", "sessionId", "partnerId")
VALUES
  ('evt-1', 'SESSION_START', 'session-1', 'test-partner-1'),
  ('evt-2', 'SESSION_START', 'session-2', 'test-partner-1');

-- Create sample booking intents
INSERT INTO "BookingIntent" (id, "sessionId", "partnerId", status)
VALUES ('intent-1', 'session-1', 'test-partner-1', 'CREATED');
```

## Future Enhancements (v2+)

- [ ] Editable configuration UI (currently read-only)
- [ ] Historical trending (compare periods)
- [ ] Bulk partner analysis (compare all partners)
- [ ] Export to PDF/CSV for sales decks
- [ ] Integration with actual booking confirmation data
- [ ] A/B testing of different assumptions
- [ ] Machine learning for better conversion predictions

## License

Internal tool for Gappy. Not for public distribution.
