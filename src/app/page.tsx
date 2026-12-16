import { Newsroom } from "@/components/Newsroom";
import { getDashboardData } from "@/lib/queries";
import { overnightStart } from "@/lib/time";

export const dynamic = "force-dynamic";

export default async function Home() {
  const data = await getDashboardData();
  return <Newsroom data={data} overnightFrom={overnightStart().toISOString()} />;
}
