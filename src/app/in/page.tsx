import { RegionLanding, regionLandingMetadata } from "@/components/region/region-landing";

export const metadata = regionLandingMetadata("in");

export default function Page() {
  return <RegionLanding code="in" />;
}
