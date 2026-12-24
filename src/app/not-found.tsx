import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[50vh] w-full max-w-lg flex-col justify-center gap-3 px-4 py-16">
      <p className="text-[11px] font-semibold tracking-[0.18em] text-slate-500">TECTIVE</p>
      <h2 className="text-xl font-semibold tracking-tight">That page is not in this hub</h2>
      <p className="text-sm text-slate-600">
        The Field Test Operations Dashboard only has Today, Plan, Tests, Fleet, Issues, Deploy, GNSS
        denied logs, Networking, and Reports. Open Today to continue.
      </p>
      <Link href="/" className="text-sm font-medium text-[#364052] underline">
        Back to Today
      </Link>
    </div>
  );
}
