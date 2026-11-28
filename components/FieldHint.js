// A line of instant feedback under a form field. Advice only.
import Icon from "@/components/Icon";

const STYLES = {
  good: ["check", "text-indigo-ink"],
  warn: ["alert", "text-midnight-ink"],
  info: ["info", "text-steel"],
};

export default function FieldHint({ hint }) {
  // The region stays in the page so that screen readers announce changes.
  return (
    <p className="mt-1 min-h-5 text-caption" aria-live="polite">
      {hint && (
        <span className={`appear inline-flex items-start gap-1 ${STYLES[hint.tone][1]}`}>
          <Icon name={STYLES[hint.tone][0]} />
          {hint.text}
        </span>
      )}
    </p>
  );
}
