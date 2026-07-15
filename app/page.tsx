import { IntelligenceDashboard } from "@/components/intelligence-dashboard";
import { getCupMarketIntelligence } from "@/lib/cupmarket";

export const revalidate = 300;

export default async function Home() {
  const intelligence = await getCupMarketIntelligence();
  return <IntelligenceDashboard data={intelligence} />;
}
