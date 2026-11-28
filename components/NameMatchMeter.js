// A live gauge of how alike the legal name and account holder name are, with the
// two thresholds the rules use marked on it.
import FieldHint from "@/components/FieldHint";
import { CLOSE_NAME_SCORE, SAME_NAME_SCORE } from "@/lib/pipeline/stages/bank-name";

export default function NameMatchMeter({ preview }) {
  if (!preview) return null;

  return (
    <div className="appear rounded-sm border border-frost p-4 sm:col-span-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-body-sm font-normal">Name match preview</p>
        <p className="text-heading-sm">{preview.percent}%</p>
      </div>
      <div
        className="relative mt-3 h-2 rounded-sm bg-frost"
        role="meter"
        aria-label="Similarity of legal name and account holder name"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={preview.percent}
      >
        <div
          className={`h-2 rounded-sm transition-all duration-300 ${
            preview.tone === "warn" ? "bg-midnight-ink" : "bg-indigo-ink"
          }`}
          style={{ width: `${preview.percent}%` }}
        />
        {[CLOSE_NAME_SCORE, SAME_NAME_SCORE].map((mark) => (
          <span
            key={mark}
            className="absolute -top-1 h-4 w-px bg-steel"
            style={{ left: `${mark * 100}%` }}
            aria-hidden="true"
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-caption text-steel">
        <span>
          Marks at {CLOSE_NAME_SCORE * 100}% and {SAME_NAME_SCORE * 100}%
        </span>
      </div>
      <FieldHint hint={{ tone: preview.tone, text: preview.text }} />
    </div>
  );
}
