export default function NHSFooter() {
  return (
    <footer className="border-t-4 border-nhs-blue bg-nhs-grey5 mt-16" role="contentinfo">
      <div
        className="max-w-[960px] mx-auto px-4 pt-10 pb-4"
        style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
      >
        <p className="text-nhs-secondary-text text-[16px] mb-0">
          This site is not affiliated with the NHS. For fun only.
        </p>
      </div>
    </footer>
  );
}
