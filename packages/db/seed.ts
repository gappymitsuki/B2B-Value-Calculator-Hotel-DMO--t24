// Database Seed Script
// データベースシードスクリプト
//
// Creates sample partners and configurations for testing the B2B Value Calculator

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create sample partners
  // サンプルパートナーを作成
  console.log("Creating partners...");

  const hotel1 = await prisma.partner.upsert({
    where: { id: "partner-hotel-1" },
    update: {},
    create: {
      id: "partner-hotel-1",
      name: "Tokyo Grand Hotel",
      type: "HOTEL",
    },
  });

  const hostel1 = await prisma.partner.upsert({
    where: { id: "partner-hostel-1" },
    update: {},
    create: {
      id: "partner-hostel-1",
      name: "Shibuya Backpackers Hostel",
      type: "HOSTEL",
    },
  });

  const dmo1 = await prisma.partner.upsert({
    where: { id: "partner-dmo-1" },
    update: {},
    create: {
      id: "partner-dmo-1",
      name: "Kyoto Tourism Association",
      type: "DMO",
    },
  });

  console.log(`✓ Created partners: ${hotel1.name}, ${hostel1.name}, ${dmo1.name}`);

  // Create value configurations
  // 価値計算設定を作成
  console.log("Creating value configurations...");

  await prisma.partnerValueConfig.upsert({
    where: { partnerId: hotel1.id },
    update: {},
    create: {
      partnerId: hotel1.id,
      staffHourlyCostJpy: 3500, // Higher cost for hotel
      avgInquiryMinutes: 8, // More detailed inquiries
      deflectionRate: 0.35,
      valuePerBookingIntentJpy: 1000,
      valuePerBookingRedirectJpy: 0,
      valuePerConfirmedBookingJpy: 6000,
      mrrShareLow: 0.2,
      mrrShareHigh: 0.4,
      valueScalingFactorJpy: 50000,
    },
  });

  await prisma.partnerValueConfig.upsert({
    where: { partnerId: hostel1.id },
    update: {},
    create: {
      partnerId: hostel1.id,
      staffHourlyCostJpy: 2500, // Lower cost for hostel
      avgInquiryMinutes: 5,
      deflectionRate: 0.4, // Higher deflection rate
      valuePerBookingIntentJpy: 600,
      valuePerBookingRedirectJpy: 0,
      valuePerConfirmedBookingJpy: 4000,
      mrrShareLow: 0.2,
      mrrShareHigh: 0.4,
      valueScalingFactorJpy: 40000,
    },
  });

  await prisma.partnerValueConfig.upsert({
    where: { partnerId: dmo1.id },
    update: {},
    create: {
      partnerId: dmo1.id,
      staffHourlyCostJpy: 3000,
      avgInquiryMinutes: 10, // More comprehensive inquiries
      deflectionRate: 0.25, // Conservative
      valuePerBookingIntentJpy: 800,
      valuePerBookingRedirectJpy: 100, // DMO values redirects
      valuePerConfirmedBookingJpy: 5000,
      mrrShareLow: 0.15, // Lower pricing for DMO
      mrrShareHigh: 0.3,
      valueScalingFactorJpy: 60000,
    },
  });

  console.log("✓ Created value configurations");

  // Create sample activities
  // サンプルアクティビティを作成
  console.log("Creating sample activities...");

  const activity1 = await prisma.activity.upsert({
    where: { id: "activity-1" },
    update: {},
    create: {
      id: "activity-1",
      name: "Tokyo Tower Visit",
      description: "Visit the iconic Tokyo Tower with panoramic city views",
      category: "SIGHTSEEING",
      priceJpy: 3000,
      durationMinutes: 120,
      prefecture: "Tokyo",
      city: "Minato",
      area: "Shiba",
    },
  });

  const activity2 = await prisma.activity.upsert({
    where: { id: "activity-2" },
    update: {},
    create: {
      id: "activity-2",
      name: "Sushi Making Workshop",
      description: "Learn to make authentic sushi from a professional chef",
      category: "COOKING",
      priceJpy: 8000,
      durationMinutes: 180,
      prefecture: "Tokyo",
      city: "Chuo",
      area: "Tsukiji",
    },
  });

  console.log(`✓ Created activities: ${activity1.name}, ${activity2.name}`);

  // Create sample event logs and booking intents
  // サンプルイベントログと予約意向を作成
  console.log("Creating sample events and booking intents...");

  const now = new Date();
  const thirtyDaysAgo = new Date(now);
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  // Create 100 sample sessions for hotel1
  for (let i = 0; i < 100; i++) {
    const sessionId = `session-hotel-${i}`;
    const eventDate = new Date(
      thirtyDaysAgo.getTime() +
        Math.random() * (now.getTime() - thirtyDaysAgo.getTime())
    );

    await prisma.eventLog.create({
      data: {
        eventType: "SESSION_START",
        sessionId,
        partnerId: hotel1.id,
        createdAt: eventDate,
      },
    });

    // 20% of sessions result in booking intent
    if (Math.random() < 0.2) {
      await prisma.bookingIntent.create({
        data: {
          sessionId,
          partnerId: hotel1.id,
          activityId: Math.random() > 0.5 ? activity1.id : activity2.id,
          status: "CREATED",
          availableMinutes: 180,
          createdAt: eventDate,
        },
      });
    }

    // 10% of sessions result in booking redirect
    if (Math.random() < 0.1) {
      await prisma.eventLog.create({
        data: {
          eventType: "BOOKING_REDIRECT_PERFORMED",
          sessionId,
          partnerId: hotel1.id,
          activityId: Math.random() > 0.5 ? activity1.id : activity2.id,
          createdAt: eventDate,
        },
      });
    }
  }

  // Create 50 sample sessions for hostel1
  for (let i = 0; i < 50; i++) {
    const sessionId = `session-hostel-${i}`;
    const eventDate = new Date(
      thirtyDaysAgo.getTime() +
        Math.random() * (now.getTime() - thirtyDaysAgo.getTime())
    );

    await prisma.eventLog.create({
      data: {
        eventType: "SESSION_START",
        sessionId,
        partnerId: hostel1.id,
        createdAt: eventDate,
      },
    });

    // 15% booking intent rate for hostel
    if (Math.random() < 0.15) {
      await prisma.bookingIntent.create({
        data: {
          sessionId,
          partnerId: hostel1.id,
          activityId: Math.random() > 0.5 ? activity1.id : activity2.id,
          status: "CREATED",
          availableMinutes: 240,
          createdAt: eventDate,
        },
      });
    }
  }

  // Create 200 sample sessions for DMO
  for (let i = 0; i < 200; i++) {
    const sessionId = `session-dmo-${i}`;
    const eventDate = new Date(
      thirtyDaysAgo.getTime() +
        Math.random() * (now.getTime() - thirtyDaysAgo.getTime())
    );

    await prisma.eventLog.create({
      data: {
        eventType: "SESSION_START",
        sessionId,
        partnerId: dmo1.id,
        createdAt: eventDate,
      },
    });

    // 25% booking intent rate for DMO (higher engagement)
    if (Math.random() < 0.25) {
      await prisma.bookingIntent.create({
        data: {
          sessionId,
          partnerId: dmo1.id,
          activityId: Math.random() > 0.5 ? activity1.id : activity2.id,
          status: "CREATED",
          availableMinutes: 300,
          createdAt: eventDate,
        },
      });
    }

    // DMO has more redirects
    if (Math.random() < 0.15) {
      await prisma.eventLog.create({
        data: {
          eventType: "BOOKING_REDIRECT_PERFORMED",
          sessionId,
          partnerId: dmo1.id,
          activityId: Math.random() > 0.5 ? activity1.id : activity2.id,
          createdAt: eventDate,
        },
      });
    }
  }

  console.log("✓ Created sample events and booking intents");

  console.log("\n🎉 Seeding complete!");
  console.log("\nSample partner IDs:");
  console.log(`  - Hotel: ${hotel1.id}`);
  console.log(`  - Hostel: ${hostel1.id}`);
  console.log(`  - DMO: ${dmo1.id}`);
  console.log("\nYou can now test the B2B Value Calculator at:");
  console.log(`  http://localhost:3000/b2b-value-calculator/${hotel1.id}`);
}

main()
  .catch((e) => {
    console.error("Error seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
