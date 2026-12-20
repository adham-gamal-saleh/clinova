import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import DashboardShell from "@/components/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const clinic = await prisma.clinic.findUnique({
    where: { id: session.clinicId },
    select: { name: true },
  });

  if (!clinic) {
    redirect("/login");
  }

  return (
    <DashboardShell
      clinicName={clinic.name}
      userName={session.name}
      role={session.role}
    >
      {children}
    </DashboardShell>
  );
}
