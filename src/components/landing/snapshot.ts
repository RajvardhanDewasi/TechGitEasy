import data from "./architecture.json";
export const components = data.nodes;
export type Id = keyof typeof components;
export const ids = Object.keys(components) as Id[];
export type LinkEvidence = {
  from: Id;
  to: Id;
  line: number;
  type: string;
  reason: string;
  inferred?: boolean;
};
export const edges = data.edges as LinkEvidence[];
export function filename(id: Id) {
  return components[id].name;
}
