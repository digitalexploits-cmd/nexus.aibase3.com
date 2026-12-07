import { ArrowRight, ListChecks } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/nexus/Chrome";
import { CLAIM_SOURCES, CLAIMS_LEDGER } from "@/data/claimsLedger";

interface Props {
  onOpenClaimsLedger: () => void;
}

export const ClaimsLedgerPromotion = ({ onOpenClaimsLedger }: Props) => (
  <section id="claims-ledger" className="border-y border-primary/25 bg-surface/45" aria-label="Claims Ledger">
    <div className="container py-14 md:py-20">
      <div className="panel relative overflow-hidden p-6 md:p-10 lg:p-12">
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/80 to-transparent" aria-hidden />
        <div className="relative grid gap-10 lg:grid-cols-[1.35fr_1fr] lg:items-end">
          <div className="space-y-7">
            <SectionHeader
              eyebrow="EVIDENCE ROOM / CLAIM REGISTER"
              title="Every claim on this site, graded against evidence"
              note={`Review ${CLAIMS_LEDGER.length} evidence-labelled entries, their current status, their basis, and what would change that status.`}
            />
            <Button size="lg" onClick={onOpenClaimsLedger} className="mono h-auto min-h-11 w-full sm:w-auto whitespace-normal px-4 py-3 text-center text-[0.65rem] tracking-[0.08em] sm:text-xs sm:tracking-[0.14em]">
              <ListChecks aria-hidden />
              OPEN FULL CLAIMS LEDGER
              <ArrowRight aria-hidden />
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1" aria-label="Claims Ledger sources">
            {CLAIM_SOURCES.map((source) => {
              const count = CLAIMS_LEDGER.filter((claim) => claim.source === source).length;
              return (
                <div key={source} className="border border-border/70 bg-background/55 px-4 py-4 flex items-center justify-between gap-4">
                  <span className="mono text-[0.65rem] tracking-[0.12em] uppercase text-muted-foreground">{source}</span>
                  <span className="font-display text-3xl text-primary" aria-label={`${count} claims`}>{String(count).padStart(2, "0")}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  </section>
);
