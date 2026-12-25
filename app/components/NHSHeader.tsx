import Link from "next/link";

export default function NHSHeader() {
  return (
    <header className="bg-nhs-blue" role="banner">
      <div
        className="max-w-[960px] mx-auto px-4 py-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1"
        style={{ paddingTop: "max(16px, env(safe-area-inset-top))" }}
      >
        {/* Plain text title. This is an unofficial tool, so no NHS logo. */}
        <Link
          href="/"
          className="text-white no-underline hover:underline text-[22px] md:text-[26px] font-bold min-h-[44px] inline-flex items-center"
          style={{ WebkitTapHighlightColor: "transparent" }}
        >
          Shift Countdown
        </Link>
        <span className="text-white text-[16px]">
          Unofficial. Not affiliated with the NHS.
        </span>
      </div>
    </header>
  );
}
