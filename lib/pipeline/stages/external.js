// Stage 7: checks that need outside services. None are connected, so every one
// is reported as skipped. They must never be shown as passed. (R-EXT rules)
import { skipped } from "../checks.js";

export function runExternal() {
  return [
    skipped("R-EXT-01", "PAN verification", "Not performed: no PAN verification service is integrated."),
    skipped("R-EXT-02", "GSTIN status lookup", "Not performed: the GST network is not integrated."),
    skipped("R-EXT-03", "Bank account verification", "Not performed: no bank (penny-drop) service is integrated."),
  ];
}
