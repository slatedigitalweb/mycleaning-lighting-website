// The app's routes call createFileRoute(path)(options). For the static build we only
// need the page component, so this returns the options unchanged.
type RouteOptions = { component: () => unknown; [k: string]: unknown };
export function createFileRoute(_path: string) {
  return (options: RouteOptions) => ({ options });
}
