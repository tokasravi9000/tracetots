import { RegionLanding, regionLandingMetadata } from "@/components/region/region-landing";

export const metadata = regionLandingMetadata("uk");

export default function Page() {
  return <RegionLanding code="uk" />;
}
