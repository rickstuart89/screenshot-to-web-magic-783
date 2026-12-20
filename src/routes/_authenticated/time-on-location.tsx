import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { locationMonth, locationTimeSearchSchema } from "@/lib/ritora/location-time";
import { Shell } from "@/features/ritora/shell";
import { LocationTimePage } from "@/features/ritora/location-stays";
import { monthStaysQuery } from "@/features/ritora/queries";

export const Route = createFileRoute("/_authenticated/time-on-location")({
  validateSearch: locationTimeSearchSchema,
  search: {
    middlewares: [({ search, next }) => locationTimeSearchSchema.parse(next(search))],
  },
  head: () => ({
    meta: [
      { title: "Time on location · MilesToBooks" },
      {
        name: "description",
        content: "Time at work locations for business trips only, separate from driving time.",
      },
      { property: "og:title", content: "Time on location · MilesToBooks" },
      {
        property: "og:description",
        content: "Time at work locations for business trips only, separate from driving time.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loaderDeps: ({ search }) => locationMonth(search),
  loader: ({ context, deps }) =>
    context.queryClient.ensureQueryData(monthStaysQuery(deps.year, deps.month)),
  component: Page,
  errorComponent: ({ error }) => (
    <div className="workspace">
      <h1>Time on location could not be loaded</h1>
      <p className="subtitle">{error instanceof Error ? error.message : "Try again."}</p>
    </div>
  ),
  notFoundComponent: () => <div className="workspace">Not found</div>,
});

function Page() {
  const search = Route.useSearch();
  const { year, month } = locationMonth(search);
  const { data } = useSuspenseQuery(monthStaysQuery(year, month));
  return (
    <Shell title="Time on location">
      <LocationTimePage month={data} state={{ ...search, year, month }} />
    </Shell>
  );
}
