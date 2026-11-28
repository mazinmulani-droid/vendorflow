// All submissions with their current status and next action. Tax identifiers
// arrive from the server already masked. A table on wide screens, a list on phones.
import Link from "next/link";
import { StatusBadge } from "@/components/Badge";
import { formatDateTime } from "@/lib/client/format";

const name = (item) => item.legalName || "Unnamed vendor";

function Table({ items }) {
  return (
    <div className="hidden overflow-x-auto lg:block">
      <table className="w-full text-left text-body-sm">
        <thead>
          <tr className="border-b border-frost text-caption text-steel">
            {["Reference", "Vendor", "PAN", "GSTIN", "Status", "Next action", "Submitted"].map((heading) => (
              <th key={heading} scope="col" className="py-2 pr-4">
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-frost align-top hover:bg-mist">
              <td className="whitespace-nowrap py-3 pr-4">
                <Link href={`/submissions/${item.id}`} className="text-indigo-ink underline">
                  {item.referenceCode}
                </Link>
              </td>
              <td className="py-3 pr-4">{name(item)}</td>
              <td className="whitespace-nowrap py-3 pr-4">{item.pan || "—"}</td>
              <td className="whitespace-nowrap py-3 pr-4">{item.gstin || "—"}</td>
              <td className="py-3 pr-4">
                <StatusBadge status={item.status} />
              </td>
              <td className="py-3 pr-4">{item.nextAction ?? "Run verification"}</td>
              <td className="whitespace-nowrap py-3">{formatDateTime(item.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Cards({ items }) {
  return (
    <ul className="lg:hidden">
      {items.map((item) => (
        <li key={item.id} className="border-b border-frost py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link href={`/submissions/${item.id}`} className="text-body-sm text-indigo-ink underline">
              {item.referenceCode}
            </Link>
            <StatusBadge status={item.status} />
          </div>
          <p className="mt-2 break-words text-body">{name(item)}</p>
          <p className="mt-1 text-body-sm">{item.nextAction ?? "Run verification"}</p>
          <p className="mt-1 text-caption text-steel">
            PAN {item.pan || "—"} · {formatDateTime(item.createdAt)}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function SubmissionsTable({ items }) {
  return (
    <>
      <Table items={items} />
      <Cards items={items} />
    </>
  );
}
