import { useScrollEffects } from "./useScrollEffects";

export default function ScrollEffects({
  enabled, locked, sceneCount, catalogReady,
}: {
  enabled: boolean;
  locked: boolean;
  sceneCount: number;
  catalogReady: boolean;
}) {
  useScrollEffects(enabled, locked, sceneCount, catalogReady);
  return null;
}
