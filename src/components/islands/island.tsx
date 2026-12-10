import { islands, type IslandName } from "./registry";

/** Renders an interactive component and marks it so the mockup can re-mount it. */
export function Island<N extends IslandName>({
  name,
  props,
  className,
}: {
  name: N;
  props: React.ComponentProps<(typeof islands)[N]>;
  className?: string;
}) {
  // Each name maps to its own props; TypeScript can't narrow the union here.
  const C = islands[name] as unknown as React.ComponentType<Record<string, unknown>>;
  return (
    <div data-island={name} data-props={JSON.stringify(props)} className={className ?? "contents"}>
      <C {...(props as Record<string, unknown>)} />
    </div>
  );
}
