// A search box for the whole app, opened with Cmd+K (Ctrl+K on Windows) or the
// header button. Jump to a page, load a demo, or find a submission.
"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { StatusBadge } from "@/components/Badge";
import Icon from "@/components/Icon";
import { buildCommands, filterCommands, moveSelection } from "@/lib/client/commands";

export default function CommandMenu() {
  const router = useRouter();
  const dialog = useRef(null);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const [submissions, setSubmissions] = useState([]);

  const results = filterCommands(buildCommands(submissions), query);

  const open = useCallback(async () => {
    if (dialog.current.open) return;
    setQuery("");
    setSelected(0);
    dialog.current.showModal(); // the browser traps focus and handles Escape
    try {
      const response = await fetch("/api/submissions", { cache: "no-store" });
      if (response.ok) setSubmissions((await response.json()).submissions);
    } catch {
      // Pages and demos still work without the list.
    }
  }, []);

  useEffect(() => {
    function onKey(event) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current.open) dialog.current.close();
        else open();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  function choose(command) {
    if (!command) return;
    dialog.current.close();
    // The extra number makes choosing the same demo twice load it again.
    const again = command.href.includes("?") ? `&at=${Date.now()}` : "";
    router.push(command.href + again);
  }

  function onKeyDown(event) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const next = moveSelection(selected, event.key === "ArrowDown" ? 1 : -1, results.length);
      setSelected(next);
      document.getElementById(`command-${next}`)?.scrollIntoView({ block: "nearest" });
    }
    if (event.key === "Enter") {
      event.preventDefault();
      choose(results[selected]);
    }
  }

  return (
    <>
      <button type="button" className="btn-small" onClick={open} aria-keyshortcuts="Meta+K Control+K">
        <Icon name="search" />
        {/* On phones only the icon shows; screen readers still hear the word. */}
        <span className="sr-only sm:not-sr-only">Search</span>
        <kbd className="hidden rounded-sm border border-frost px-1.5 py-0.5 font-sans text-caption text-steel sm:inline">
          ⌘K
        </kbd>
      </button>

      <dialog
        ref={dialog}
        aria-label="Search the app"
        // A click on the dimmed area outside the box closes it.
        onClick={(event) => event.target === dialog.current && dialog.current.close()}
        className="command-menu"
      >
        <div className="border-b border-frost p-3">
          <input
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="command-results"
            aria-activedescendant={results.length ? `command-${selected}` : undefined}
            aria-label="Type a page, demo or vendor name"
            placeholder="Type a page, demo or vendor name…"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={onKeyDown}
            className="field"
          />
        </div>
        <ul id="command-results" role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {results.map((command, index) => (
            <li key={command.id} role="presentation">
              {command.group !== results[index - 1]?.group && (
                <p className="section-label px-3 pb-1 pt-3">{command.group}</p>
              )}
              <div
                id={`command-${index}`}
                role="option"
                aria-selected={index === selected}
                onMouseMove={() => setSelected(index)}
                onClick={() => choose(command)}
                className={`flex cursor-pointer items-center gap-3 rounded-sm px-3 py-2 ${
                  index === selected ? "bg-periwinkle-wash" : ""
                }`}
              >
                {/* The reference sits below the name, so it is never cut off. */}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body-sm">{command.label}</span>
                  {command.detail && <span className="block text-caption text-steel">{command.detail}</span>}
                </span>
                {command.status && <StatusBadge status={command.status} />}
                {index === selected && <Icon name="chevron" className="text-indigo-ink" />}
              </div>
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-6 text-body-sm">Nothing matches.</li>}
        </ul>
        <p className="border-t border-frost px-4 py-2 text-caption text-steel">
          Arrow keys to move · Enter to open · Esc to close
        </p>
      </dialog>
    </>
  );
}
