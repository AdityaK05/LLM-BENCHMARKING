// backend/src/seed.ts
// Run: npx tsx src/seed.ts
import prisma from "./lib/prisma";

async function seed() {
  console.log("🌱 Seeding database...\n");

  const models = [
    {
      name: "Gemini 2.0 Flash",
      provider: "GOOGLE" as const,
      slug: "gemini-2.0-flash",
      costPerToken: 0.0000001,
    },
    {
      name: "Gemini 1.5 Pro",
      provider: "GOOGLE" as const,
      slug: "gemini-1.5-pro",
      costPerToken: 0.00000125,
    },
    {
      name: "Llama 3.3 70B",
      provider: "GROQ" as const,
      slug: "llama-3.3-70b-versatile",
      costPerToken: 0.00000059,
    },
    {
      name: "Llama 3.1 8B",
      provider: "GROQ" as const,
      slug: "llama-3.1-8b-instant",
      costPerToken: 0.00000005,
    },
    {
      name: "Mixtral 8x7B",
      provider: "OPENROUTER" as const,
      slug: "mistralai/mixtral-8x7b-instruct",
      costPerToken: 0.00000024,
    },
    {
      name: "DeepSeek V3",
      provider: "OPENROUTER" as const,
      slug: "deepseek/deepseek-chat-v3-0324",
      costPerToken: 0.00000014,
    },
  ];

  for (const model of models) {
    await prisma.model.upsert({
      where: { slug: model.slug },
      update: model,
      create: model,
    });
    console.log(`  ✅ ${model.name} (${model.provider})`);
  }

  console.log(`\n🎉 Seeded ${models.length} models`);
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
