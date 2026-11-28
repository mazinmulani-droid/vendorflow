// New vendor submission page.
import VendorForm from "@/components/VendorForm";

export const metadata = { title: "New vendor" };

export default function SubmitPage() {
  return (
    <>
      <section className="page-column py-12">
        <p className="section-label">New vendor</p>
        <h1 className="mt-2 text-heading md:text-heading-lg">Submit a vendor for onboarding</h1>
        <p className="mt-4 max-w-2xl text-body-lg">
          Fill in the details or load a sample. Verification starts as soon as you submit.
        </p>
      </section>
      <VendorForm />
    </>
  );
}
