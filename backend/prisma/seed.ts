import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.pmAcceleratorInfo.deleteMany();

  await prisma.pmAcceleratorInfo.createMany({
    data: [
      {
        title: 'What is PM Accelerator?',
        body: 'PM Accelerator is a world-class product management training program designed to help aspiring and experienced PMs break into top-tier tech companies. Through hands-on projects, mentorship from industry leaders, and structured curriculum, members build the skills and portfolio needed to land PM roles at companies like Google, Meta, and Amazon.',
        linkUrl: 'https://www.pmaccelerator.io',
        sortOrder: 0,
        isPublished: true,
      },
      {
        title: 'Our Mission',
        body: 'To democratize access to product management education and empower the next generation of product leaders. We provide actionable frameworks, real-world case studies, and a supportive community of 10,000+ PMs worldwide.',
        linkUrl: null,
        sortOrder: 1,
        isPublished: true,
      },
      {
        title: 'Why This Project?',
        body: 'This Weather App was built as a technical assessment demonstrating full-stack engineering skills: RESTful API design, database schema modeling, third-party API integrations, AI-powered summaries, and responsive frontend development — all key competencies for modern product and engineering teams.',
        linkUrl: null,
        sortOrder: 2,
        isPublished: true,
      },
    ],
  });

  console.log('Seeded PM Accelerator info');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
