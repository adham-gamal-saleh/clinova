import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim().slice(0, 80);

  const clinics = await prisma.clinic.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q } },
            { specialty: { contains: q } },
            { city: { contains: q } },
            { address: { contains: q } },
            {
              doctors: {
                some: {
                  active: true,
                  OR: [{ name: { contains: q } }, { specialty: { contains: q } }],
                },
              },
            },
            { services: { some: { active: true, name: { contains: q } } } },
          ],
        }
      : undefined,
    select: {
      id: true,
      name: true,
      slug: true,
      specialty: true,
      city: true,
      address: true,
      phone: true,
      doctors: {
        where: { active: true },
        select: { specialty: true },
      },
      services: {
        where: { active: true },
        select: { id: true },
      },
    },
    orderBy: { createdAt: "asc" },
    take: 24,
  });

  return NextResponse.json({
    clinics: clinics.map((clinic) => ({
      id: clinic.id,
      name: clinic.name,
      slug: clinic.slug,
      specialty: clinic.specialty,
      city: clinic.city,
      address: clinic.address,
      phone: clinic.phone,
      doctorsCount: clinic.doctors.length,
      servicesCount: clinic.services.length,
      specialties: Array.from(new Set(clinic.doctors.map((d) => d.specialty))),
    })),
  });
}
