import { View } from "react-native";

import { LocationProblemNotice } from "@/components/location-problem";
import { DistanceSlider } from "@/components/sathi/distance-slider";
import { NearbyVisitCard } from "@/components/sathi/nearby-visit-card";
import { EmptyState, ListState, PageIntro } from "@/components/ui/display";
import { BackHeader, Screen } from "@/components/ui/screen";
import { useNearbyVisits } from "@/hooks/use-nearby-visits";
import { useT } from "@/i18n";

export default function NearbyVisits() {
  const t = useT();
  const { data, km, problem, isLoading, error, here, choose, locate, reload } = useNearbyVisits();

  return (
    <Screen header={<BackHeader />}>
      <PageIntro title={t.sathiVisit.nearbyTitle} subtitle={t.sathiVisit.whyLocation} />
      {data && km ? <DistanceSlider value={km} min={data.rules.minKm} max={data.rules.maxKm} onChosen={choose} /> : null}
      {problem ? (
        <LocationProblemNotice problem={problem} onRetry={() => void locate()} />
      ) : (
        <ListState isLoading={isLoading} error={error} onRetry={reload}>
          {data?.visits.length ? (
            <View className="gap-3">
              {data.visits.map((visit) => (
                <NearbyVisitCard key={visit.id} visit={visit} here={here} onChanged={reload} />
              ))}
            </View>
          ) : (
            <EmptyState icon="map-pin" title={t.sathiVisit.emptyTitle} message={t.sathiVisit.empty} />
          )}
        </ListState>
      )}
    </Screen>
  );
}
