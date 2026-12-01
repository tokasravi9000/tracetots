import { RegionLanding, regionLandingMetadata } from "@/components/region/region-landing";

export const metadata = regionLandingMetadata("us");

export default function Page() {
  return <RegionLanding code="us" />;
}
