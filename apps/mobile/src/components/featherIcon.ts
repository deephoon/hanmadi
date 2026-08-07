import type { Feather } from "@expo/vector-icons";
import type { ComponentProps } from "react";

/**
 * `@hanmadi/design-tokens` types icon names as `string` so the token schema stays
 * renderer-agnostic. Feather needs its own literal union, so narrowing happens here
 * in one place instead of an `any` cast at each call site.
 */
export type FeatherIconName = ComponentProps<typeof Feather>["name"];

export function toFeatherIconName(name: string): FeatherIconName {
  return name as FeatherIconName;
}
