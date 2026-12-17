import { PracticeWorkspace } from "@/components/practice-workspace";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#fafafa] text-[#171717]">
      {/* Top Bar */}
      <header className="border-b border-[#ebebeb] bg-[#fafafa]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="text-[16px] font-semibold tracking-[-0.3px] text-[#171717]">
              Counterpart
            </span>
            <span className="hidden text-[#ebebeb] sm:inline">/</span>
            <span className="text-[14px] text-[#4d4d4d]">
              Practice the difficult conversation before it happens.
            </span>
          </div>
          <span className="rounded-[6px] border border-[#ebebeb] bg-[#ffffff] px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[#4d4d4d]">
            Chrome Desktop · Turn-Based Voice
          </span>
        </div>
      </header>

      {/* Main Workspace */}
      <PracticeWorkspace />
    </div>
  );
}
