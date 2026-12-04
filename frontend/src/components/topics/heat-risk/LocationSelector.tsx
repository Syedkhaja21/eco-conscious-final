import { LocationSearch, type PlaceSelection } from "@/components/location/LocationSearch";

/** Location bar of the Heat Risk page (pincode, coordinates, place or GPS). */
export function LocationSelector({ onSelect }: { onSelect: (selection: PlaceSelection) => void }) {
  return (
    <div className="relative z-10 mx-auto -mt-20 max-w-[1180px] px-4 md:px-8">
      <div className="rounded-2xl border border-border bg-panel p-4 shadow-panel md:p-5">
        <p className="mb-3 text-sm font-semibold text-foreground">Check heat risk for any place</p>
        <LocationSearch
          onSelect={onSelect}
          examples={["Delhi", "500032", "Chennai", "28.61, 77.21"]}
        />
      </div>
    </div>
  );
}
