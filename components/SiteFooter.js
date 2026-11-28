// Footer band: states plainly what this build does and does not verify.
export default function SiteFooter() {
  return (
    <footer className="border-t border-frost bg-mist">
      <div className="page-column py-8">
        <p className="text-body-sm text-midnight-ink">
          VendorFlow is a case-study demonstration that uses synthetic data. It
          does not perform external PAN, GST or bank account verification.
        </p>
      </div>
    </footer>
  );
}
