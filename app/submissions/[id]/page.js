// Page for one submission: /submissions/:id (add ?run=1 to start verifying).
import SubmissionView from "@/components/SubmissionView";

export const metadata = { title: "Submission" };

export default async function SubmissionPage({ params, searchParams }) {
  const { id } = await params;
  const { run } = await searchParams;

  return <SubmissionView key={id} id={id} autoRun={run === "1"} />;
}
