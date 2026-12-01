import { RegionLanding, regionLandingMetadata } from "@/components/region/region-landing";

export const metadata = regionLandingMetadata("eu");

export default function Page() {
  return <RegionLanding code="eu" />;
}
