export default function NHSFooter() {
  return (
    <footer className="border-t-4 border-nhs-blue bg-nhs-grey5 mt-16" role="contentinfo">
      <div
        className="max-w-[960px] mx-auto px-4 pt-10 pb-4"
        style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom))" }}
      >
        <div className="border-b border-nhs-grey4 pb-8 mb-6">
          <ul className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-3 list-none m-0 p-0">
            {[
              "Home",
              "Accessibility statement",
              "Contact us",
              "Cookies",
              "Privacy policy",
              "Terms and conditions",
            ].map((item) => (
              <li key={item}>
                <a
                  href={item === "Home" ? "/" : "#"}
                  className="text-[16px] min-h-[44px] inline-flex items-center"
                  style={{ WebkitTapHighlightColor: "transparent" }}
                >
                  {item}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-nhs-secondary-text text-[16px] mb-0">
          This site is not affiliated with the NHS. For fun only.
        </p>
      </div>
    </footer>
  );
}
