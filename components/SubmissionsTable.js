// Submissions with their status and next action. Tax identifiers arrive from the
// server already masked. A table on wide screens, a list on phones.
"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBadge } from "@/components/Badge";
import Icon from "@/components/Icon";
import { formatDateTime } from "@/lib/client/format";

const name = (item) => item.legalName || "Unnamed vendor";
const nextAction = (item) => item.nextAction ?? "Run verification";

const HEADINGS = ["Vendor", "Tax identifiers", "Status", "Next action", "Submitted"];

function Table({ items, fresh }) {
  const router = useRouter();
  // Clicking anywhere on a row opens it; the vendor name is the link for keyboard
  // users and for opening in a new tab.
  const openRow = (event, id) => {
    if (!event.target.closest("a")) router.push(`/submissions/${id}`);
  };

  return (
    <div className="hidden overflow-x-auto lg:block">
      <table className="w-full text-left text-body-sm">
        <thead>
          <tr className="border-b border-frost">
            {HEADINGS.map((heading) => (
              <th key={heading} scope="col" className="section-label px-3 py-3 first:pl-0">
                {heading}
              </th>
            ))}
            <th scope="col" className="w-8">
              <span className="sr-only">Open</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr
              key={item.id}
              onClick={(event) => openRow(event, item.id)}
              className={`group cursor-pointer border-b border-frost hover:bg-mist ${
                fresh.includes(item.id) ? "row-new" : ""
              }`}
            >
              <td className="py-4 pr-3">
                <Link
                  href={`/submissions/${item.id}`}
                  className="block text-body font-normal group-hover:text-indigo-ink"
                >
                  {name(item)}
                </Link>
                <span className="text-caption text-steel">{item.referenceCode}</span>
              </td>
              <td className="whitespace-nowrap px-3 py-4">
                <span className="block">{item.pan || "No PAN"}</span>
                <span className="block text-caption text-steel">{item.gstin || "No GSTIN"}</span>
              </td>
              <td className="px-3 py-4">
                <StatusBadge status={item.status} />
              </td>
              <td className="px-3 py-4">{nextAction(item)}</td>
              <td className="whitespace-nowrap px-3 py-4 text-steel">
                {formatDateTime(item.createdAt)}
              </td>
              <td className="py-4 text-indigo-ink">
                <Icon name="chevron" className="transition-transform group-hover:translate-x-1" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Cards({ items, fresh }) {
  return (
    <ul className="border-t border-frost lg:hidden">
      {items.map((item) => (
        <li
          key={item.id}
          className={`relative border-b border-frost py-4 ${fresh.includes(item.id) ? "row-new" : ""}`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                href={`/submissions/${item.id}`}
                className="block break-words text-body font-normal after:absolute after:inset-0"
              >
                {name(item)}
              </Link>
              <span className="text-caption text-steel">
                {item.referenceCode} · {formatDateTime(item.createdAt)}
              </span>
            </div>
            <StatusBadge status={item.status} />
          </div>
          <p className="mt-2 flex items-center gap-1 text-body-sm">
            {nextAction(item)}
            <Icon name="chevron" className="text-indigo-ink" />
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function SubmissionsTable({ items, fresh = [] }) {
  return (
    <>
      <Table items={items} fresh={fresh} />
      <Cards items={items} fresh={fresh} />
    </>
  );
}
