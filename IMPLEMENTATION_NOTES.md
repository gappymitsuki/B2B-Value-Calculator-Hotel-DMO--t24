# Implementation Notes - B2B Value Calculator v1

## Task: T24 - PMF Tools / Monetization

**Objective**: Create an internal tool that converts usage data into quantitative value metrics for hotel/DMO partners.

## Completed Deliverables

### ✅ 1. Core Calculation Module
**File**: `packages/core/b2bValueCalculator.ts`

- Implements all business logic for value calculation
- Pure TypeScript functions (no side effects)
- Fully typed with comprehensive interfaces
- Transparent, explainable formulas
- Includes default configuration factory

**Key Functions**:
- `calculatePartnerValue()` - Main calculation function
- `createDefaultConfig()` - Generates sensible defaults

### ✅ 2. Database Schema & Models
**File**: `packages/db/schema.prisma`

Added models:
- `PartnerValueConfig` - Stores partner-specific assumptions
- `Partner` - Hotel/DMO/Hostel partners
- `EventLog` - Tracks sessions, bookings, redirects
- `BookingIntent` - Booking intent records
- `Activity` - Available activities

### ✅ 3. Data Access Layer
**File**: `packages/db/b2bValueMetrics.ts`

Functions:
- `fetchPartnerUsageMetrics()` - Queries usage data for period
- `fetchPartnerValueConfig()` - Retrieves partner config
- `upsertPartnerValueConfig()` - Creates/updates config

### ✅ 4. API Endpoint
**File**: `apps/admin/app/api/b2b-value-calculator/[partnerId]/summary/route.ts`

- GET endpoint with date range parameters
- Comprehensive error handling
- Returns full calculation results
- Validated input parameters

### ✅ 5. Admin UI Page
**File**: `apps/admin/app/(insight)/b2b-value-calculator/[partnerId]/page.tsx`

Features:
- Date range selector (7/30/90 days)
- Top metric cards (value, MRR, score, time)
- Detailed breakdowns (time savings, booking value)
- Configuration display (all assumptions visible)
- Sales narrative generator
- Contract potential score visualization

### ✅ 6. Shared UI Components
**Files**: `packages/ui/*`

Components:
- Card, CardHeader, CardTitle, CardDescription, CardContent
- Badge (with variants)
- Table, TableHeader, TableBody, TableRow, TableHead, TableCell

### ✅ 7. Supporting Files
- `README.md` - Comprehensive documentation
- `.env.example` - Environment template
- `.gitignore` - Git ignore rules
- `seed.ts` - Sample data generator
- Configuration files (turbo.json, tsconfig.json, etc.)

## Value Calculation Model

### Time Savings Formula
```
deflectedInquiries = sessionsFromPartner × deflectionRate
timeSavedHours = deflectedInquiries × avgInquiryMinutes ÷ 60
costSavingsJpy = timeSavedHours × staffHourlyCostJpy
```

### Booking Value Formula
```
bookingValueJpy =
  (bookingIntents × valuePerBookingIntentJpy) +
  (bookingRedirects × valuePerBookingRedirectJpy) +
  (bookingConfirms × valuePerConfirmedBookingJpy)
```

### MRR Suggestion Formula
```
totalValueJpy = costSavingsJpy + bookingValueJpy
normalizedValueJpy = totalValueJpy × (30 / periodDays)
suggestedMrrLowJpy = normalizedValueJpy × mrrShareLow
suggestedMrrHighJpy = normalizedValueJpy × mrrShareHigh
```

### Contract Potential Score (0-100)
```
valueScore (0-60) = (normalizedValue / scalingFactor) × 60
sessionScore (0-20) = log10(sessions + 1) × 10
intentScore (0-20) = log10(intents + 1) × 10
totalScore = clamp(valueScore + sessionScore + intentScore, 0, 100)
```

## Test Scenarios

### Example 1: Medium Usage Hotel
**Config**:
- staffHourlyCostJpy: 3000
- avgInquiryMinutes: 6
- deflectionRate: 0.3
- valuePerBookingIntentJpy: 800

**Metrics (30 days)**:
- sessions: 400
- bookingIntents: 60

**Expected Results**:
- deflectedInquiries: 120
- timeSavedHours: 12h
- costSavingsJpy: ¥36,000
- bookingValueJpy: ¥48,000
- totalValueJpy: ¥84,000
- suggestedMrr: ¥16,800 - ¥33,600

### Example 2: High Volume DMO
**Metrics (30 days)**:
- sessions: 200
- bookingIntents: 50
- bookingRedirects: 30

**Expected**: Higher total value due to redirect value

## Technical Architecture

```
┌─────────────────────────────────────────┐
│           Admin UI (Next.js)            │
│  /b2b-value-calculator/[partnerId]      │
└─────────────┬───────────────────────────┘
              │
              ├─→ GET /api/b2b-value-calculator/[partnerId]/summary
              │
┌─────────────▼───────────────────────────┐
│        API Route (Next.js)              │
│  - Validates params                     │
│  - Fetches config & metrics             │
│  - Calls core calculator                │
└─────────────┬───────────────────────────┘
              │
    ┌─────────┴─────────┐
    │                   │
┌───▼──────────┐  ┌────▼────────────────┐
│  DB Package  │  │  Core Package       │
│  - Prisma    │  │  - Business Logic   │
│  - Queries   │  │  - Calculations     │
└──────────────┘  └─────────────────────┘
```

## Quality Criteria Met

✅ **Transparent formulas** - All calculations visible and documented
✅ **Explicit assumptions** - All config parameters shown in UI
✅ **Easy to tweak** - Partner-specific configs in database
✅ **Consistent** - Pure functions with no side effects
✅ **Easy to explain** - Clear naming and documentation
✅ **Parameterized** - Per-partner configuration support

## Future Enhancements (v2+)

1. **Editable Config UI**
   - In-app configuration editing
   - Live preview of calculation changes

2. **Historical Trending**
   - Compare multiple time periods
   - Trend visualization charts

3. **Bulk Analysis**
   - Compare all partners side-by-side
   - Ranking and prioritization dashboard

4. **Export Features**
   - PDF generation for sales decks
   - CSV export for spreadsheets

5. **Real Booking Confirmations**
   - Integration with booking providers
   - Actual conversion tracking

6. **Machine Learning**
   - Predict conversion rates
   - Optimize deflection rate estimates

## Notes for Next Developer

- All calculations are in `packages/core/b2bValueCalculator.ts`
- To change formulas, edit this file and add tests
- To add new metrics, update `PartnerUsageMetrics` type
- To add new config params, update Prisma schema and types
- UI is fully client-side rendered with API fetch
- Consider adding loading skeletons if slow

## Testing

To test with sample data:

```bash
# 1. Set up database
pnpm db:push

# 2. Run seed script
cd packages/db
npx tsx seed.ts

# 3. Start dev server
pnpm dev

# 4. Visit
http://localhost:3000/b2b-value-calculator/partner-hotel-1
```

## Files Created

Total files: 30+

Core implementation:
- 1 core calculation module
- 1 Prisma schema
- 2 DB helpers (metrics + client)
- 1 API route
- 1 UI page
- 3 UI components
- 1 seed script

Supporting:
- README, env example, gitignore
- 8 config files (package.json, tsconfig, etc.)
- 1 homepage

## Time Investment

Estimated: 4-6 hours for complete implementation including:
- Architecture design
- Core calculation logic
- Database schema
- API development
- UI implementation
- Documentation
- Sample data

## Success Metrics

This tool enables:
- Clear value proposition for partners
- Data-driven pricing decisions
- Sales prioritization via contract score
- Quantitative PoC evaluation
- Investor discussions with real numbers
