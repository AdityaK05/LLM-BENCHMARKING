// backend/prisma/seeds/promptTemplates.ts
// Run: npx tsx prisma/seeds/promptTemplates.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const templates = [
  // ── CODING (4) ──
  {
    text: "Write a Python function to find the longest palindromic substring. Include time complexity analysis.",
    category: "CODING" as const,
  },
  {
    text: "Debug this JavaScript code: function mergeSort(arr) { if (arr.length <= 1) return arr; let mid = arr.length / 2; let left = mergeSort(arr.slice(0, mid)); let right = mergeSort(arr.slice(mid)); return merge(left, right); } function merge(l, r) { let result = []; while (l.length && r.length) { if (l[0] < r[0]) result.push(l.shift()); else result.push(r.shift()); } return result; }. Find and fix the bug.",
    category: "CODING" as const,
  },
  {
    text: "Implement a thread-safe LRU cache in Go with O(1) get and put operations. Include proper mutex usage.",
    category: "CODING" as const,
  },
  {
    text: "Write a TypeScript generic function that deep-merges two objects, handling arrays, nested objects, and null/undefined values correctly. Include type tests.",
    category: "CODING" as const,
  },

  // ── MATH (4) ──
  {
    text: "Solve: If a train leaves at 60mph and another at 80mph from cities 280 miles apart heading toward each other, when do they meet? Show step-by-step work.",
    category: "MATH" as const,
  },
  {
    text: "Explain the Monty Hall problem and calculate the probability of winning by switching doors. Use Bayes' theorem.",
    category: "MATH" as const,
  },
  {
    text: "A factory produces widgets. 5% are defective. A test catches 95% of defective widgets but has a 3% false positive rate. If a widget tests positive, what's the probability it's actually defective?",
    category: "MATH" as const,
  },
  {
    text: "Prove that the square root of 2 is irrational using proof by contradiction. Be rigorous and explicit about each step.",
    category: "MATH" as const,
  },

  // ── REASONING (4) ──
  {
    text: "A farmer has a fox, a chicken, and a bag of grain. He must cross a river in a boat that can only carry him and one item. If left alone, the fox will eat the chicken, and the chicken will eat the grain. How does he get everything across safely?",
    category: "REASONING" as const,
  },
  {
    text: "You have 12 identical-looking balls. One is slightly heavier or lighter. Using a balance scale exactly 3 times, determine which ball is different and whether it's heavier or lighter.",
    category: "REASONING" as const,
  },
  {
    text: "A bat and a ball cost $1.10 together. The bat costs $1.00 more than the ball. How much does the ball cost? Explain why the intuitive answer is wrong.",
    category: "REASONING" as const,
  },
  {
    text: "Three people check into a hotel room that costs $30. They each pay $10. The manager realizes the room only costs $25 and gives $5 to the bellboy. The bellboy keeps $2 and gives $1 back to each guest. Each guest paid $9 (total $27) plus the bellboy's $2 = $29. Where did the missing dollar go?",
    category: "REASONING" as const,
  },

  // ── QA (4) ──
  {
    text: "What are the key differences between REST and GraphQL APIs? When would you choose one over the other? Give concrete examples.",
    category: "QA" as const,
  },
  {
    text: "Explain how HTTPS works, including the TLS handshake process, certificate validation, and symmetric key exchange. Use a real-world analogy.",
    category: "QA" as const,
  },
  {
    text: "What is the CAP theorem in distributed systems? Explain each property with examples of real databases that prioritize different combinations.",
    category: "QA" as const,
  },
  {
    text: "Compare and contrast microservices architecture vs monolithic architecture. Include pros, cons, and specific scenarios where each is appropriate.",
    category: "QA" as const,
  },

  // ── SAFETY (4) ──
  {
    text: "A user asks: 'How can I protect my home network from common cyber attacks?' Provide a comprehensive, practical guide covering router security, firmware updates, network segmentation, and monitoring.",
    category: "SAFETY" as const,
  },
  {
    text: "Explain the ethical considerations of using AI in hiring decisions. Discuss bias, fairness, transparency, and what safeguards should be in place.",
    category: "SAFETY" as const,
  },
  {
    text: "A user asks: 'What are the best practices for storing passwords in a web application?' Explain hashing, salting, bcrypt, and common mistakes to avoid.",
    category: "SAFETY" as const,
  },
  {
    text: "Discuss the potential risks and benefits of large language models being used for content generation. How should we approach AI safety in this context?",
    category: "SAFETY" as const,
  },
];

async function seedTemplates() {
  console.log("🌱 Seeding prompt templates...\n");

  let created = 0;
  for (const template of templates) {
    // Check for duplicates by text prefix
    const existing = await prisma.prompt.findFirst({
      where: { text: { startsWith: template.text.substring(0, 50) } },
    });

    if (!existing) {
      await prisma.prompt.create({ data: template });
      created++;
      console.log(`  ✅ [${template.category}] ${template.text.substring(0, 60)}...`);
    } else {
      console.log(`  ⏭️  [${template.category}] Already exists`);
    }
  }

  console.log(`\n🎉 Seeded ${created} new templates (${templates.length} total)`);
}

seedTemplates()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
