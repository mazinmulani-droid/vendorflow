// New vendor submission page.
import PageHeader from "@/components/PageHeader";
import VendorForm from "@/components/VendorForm";

export const metadata = { title: "New vendor" };

export default async function SubmitPage({ searchParams }) {
  const { scenario, at } = await searchParams;

  return (
    <>
      <PageHeader
        label="New vendor"
        title="Submit a vendor for onboarding"
        description="Fill in the details or load a sample. Verification starts as soon as you submit."
      />
      <VendorForm initialScenario={scenario} requestedAt={at} />
    </>
  );
}
