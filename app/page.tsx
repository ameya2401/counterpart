import { VoiceSession } from "@/components/voice-session";
import { RENEWAL_SCENARIO } from "@/lib/scenario";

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
      <main className="mx-auto grid max-w-5xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:grid-cols-12">
        {/* Left Column: Scenario Brief & Fictional Product Reference */}
        <aside className="space-y-4 lg:col-span-5">
          <section className="rounded-[12px] border border-[#ebebeb] bg-[#ffffff] p-5">
            <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#8f8f8f]">
              Scenario Brief
            </p>
            <h1 className="mt-1.5 text-[20px] font-semibold leading-7 tracking-[-0.4px] text-[#171717]">
              {RENEWAL_SCENARIO.title}
            </h1>
            <p className="mt-2 text-[14px] leading-6 text-[#4d4d4d]">
              {RENEWAL_SCENARIO.summary}
            </p>

            <div className="mt-4 border-t border-[#ebebeb] pt-4">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#8f8f8f]">
                Your Goals
              </p>
              <ul className="mt-2 space-y-1.5 text-[13px] leading-5 text-[#4d4d4d]">
                {RENEWAL_SCENARIO.repObjectives.map((goal) => (
                  <li key={goal} className="flex gap-2">
                    <span className="font-mono text-[#8f8f8f]">—</span>
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="rounded-[12px] border border-[#ebebeb] bg-[#ffffff] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="font-mono text-[12px] font-medium uppercase tracking-wider text-[#8f8f8f]">
                Product Reference Card
              </p>
              <span className="rounded-[6px] bg-[#f2f2f2] px-2 py-0.5 font-mono text-[11px] text-[#4d4d4d]">
                Fictional Data
              </span>
            </div>

            <dl className="mt-4 divide-y divide-[#ebebeb]">
              {RENEWAL_SCENARIO.policyReference.map((item) => (
                <div key={item.label} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="text-[13px] text-[#4d4d4d]">{item.label}</dt>
                    <dd className="font-mono text-[13px] font-medium text-[#171717]">
                      {item.value}
                    </dd>
                  </div>
                  {item.note && (
                    <p className="mt-1 text-[12px] leading-4 text-[#8f8f8f]">
                      {item.note}
                    </p>
                  )}
                </div>
              ))}
            </dl>

            <div className="mt-4 rounded-[8px] border border-[#ebebeb] bg-[#fafafa] p-3">
              <p className="text-[12px] leading-5 text-[#4d4d4d]">
                <span className="font-semibold text-[#171717]">Important: </span>
                {RENEWAL_SCENARIO.competitorCaveat}
              </p>
            </div>
          </section>
        </aside>

        {/* Right Column: Live Voice Session, Transcript & Report Placeholder */}
        <div className="lg:col-span-7">
          <VoiceSession />
        </div>
      </main>
    </div>
  );
}
