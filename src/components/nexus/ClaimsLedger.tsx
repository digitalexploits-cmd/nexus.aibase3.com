import { useEffect, useMemo, useState } from "react";
import { ExternalLink, RotateCcw, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CLAIMS_LEDGER, CLAIM_SOURCES, CLAIM_STATUSES, filterClaims, type ClaimSource } from "@/data/claimsLedger";
import type { EvidenceStatus } from "@/data/content";
import { REPORTED_VALIDATION } from "@/data/validation";
import { NSF_PITCH_STATUS } from "@/data/nsf";
import { useDialogFocusReturn } from "@/hooks/use-dialog-focus-return";

export function ClaimsLedger({ open, onOpenChange, onReturnToVault }: { open: boolean; onOpenChange: (open: boolean) => void; onReturnToVault?: () => void }) {
  const focusReturn = useDialogFocusReturn(onReturnToVault);
  const [status, setStatus] = useState<EvidenceStatus | "All">("All");
  const [source, setSource] = useState<ClaimSource | "All">("All");
  const [query, setQuery] = useState("");
  const rows = useMemo(() => filterClaims(status, source, query), [status, source, query]);
  const reset = () => { setStatus("All"); setSource("All"); setQuery(""); };
  useEffect(() => {
    if (!open) { setStatus("All"); setSource("All"); setQuery(""); }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent {...focusReturn} className="claims-print-view max-w-7xl w-[96vw] max-h-[92dvh] flex flex-col gap-0 overflow-hidden p-0 border-primary/40 bg-background">
        <DialogHeader className="p-5 md:p-7 border-b border-border text-left shrink-0">
          <p className="mono text-xs text-primary">EVIDENCE ROOM / CLAIM REGISTER</p>
          <DialogTitle className="text-2xl md:text-3xl">Claims Ledger</DialogTitle>
          <p className="mono text-xs text-muted-foreground">Last verified: December 6, 2026</p>
          <DialogDescription className="text-muted-foreground leading-relaxed text-xs sm:text-sm">
            Figures labelled reported/experimental stay labelled that way. {NSF_PITCH_STATUS} NASA IMS is accelerometer-domain only, never current-domain proof.
          </DialogDescription>
          <p className="mono text-xs text-primary pt-2 leading-relaxed">
            BAY 02 · REPORTED PROGRESS: Overall {REPORTED_VALIDATION.overall}% · Active {REPORTED_VALIDATION.active}/{REPORTED_VALIDATION.total} · Active Avg {REPORTED_VALIDATION.activeAverage}%
          </p>
        </DialogHeader>
        <div className="claims-print-controls p-4 md:px-7 border-b border-border grid grid-cols-2 md:grid-cols-[1fr_1fr_2fr_auto] gap-3 shrink-0">
          <div className="space-y-1">
            <label className="mono text-xs text-muted-foreground" htmlFor="ledger-status">Status</label>
            <Select value={status} onValueChange={(value) => setStatus(value as EvidenceStatus | "All")}>
              <SelectTrigger id="ledger-status" className="text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>{["All", ...CLAIM_STATUSES].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="mono text-xs text-muted-foreground" htmlFor="ledger-source">Source</label>
            <Select value={source} onValueChange={(value) => setSource(value as ClaimSource | "All")}>
              <SelectTrigger id="ledger-source" className="text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>{["All", ...CLAIM_SOURCES].map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1 col-span-2 md:col-span-1">
            <label className="mono text-xs text-muted-foreground" htmlFor="ledger-search">Search</label>
            <div className="relative">
              <Search aria-hidden className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input id="ledger-search" value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Search claims and evidence…" />
            </div>
          </div>
          <Button variant="outline" size="icon" className="self-end" onClick={reset} aria-label="Reset ledger filters" title="Reset filters"><RotateCcw className="w-4 h-4" /></Button>
        </div>
        <div className="claims-print-table overflow-auto min-h-0 flex-1" tabIndex={0} role="region" aria-label="Claims table">
          <table className="w-full min-w-[1050px] text-sm text-left border-collapse">
            <caption className="sr-only">Claims, evidence boundaries, and conditions for status changes</caption>
            <thead className="sticky top-0 z-10 bg-secondary text-primary mono text-xs">
              <tr>{["Claim", "Status", "Evidence basis", "What would change this status", "Source"].map((column) => <th key={column} scope="col" className="px-5 py-3 border-b border-border font-medium">{column}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border/70 hover:bg-muted/40">
                  <th scope="row" className="px-5 py-4 align-top font-medium w-[22%]">{row.title}</th>
                  <td className="px-5 py-4 align-top w-[13%]"><span className="text-primary mono text-xs">{row.status}</span></td>
                  <td className="px-5 py-4 align-top w-[28%] leading-relaxed"><p>{row.description}</p><p className="mt-2 text-muted-foreground">{row.evidenceBasis}</p></td>
                  <td className="px-5 py-4 align-top w-[25%] leading-relaxed text-muted-foreground">{row.changeCondition}</td>
                  <td className="px-5 py-4 align-top text-xs w-[12%]">
                    <p className="text-primary">{row.source}</p>
                    {row.href && <Button asChild variant="link" className="h-auto px-0 py-2 text-xs"><a href={row.href} target="_blank" rel="noopener noreferrer">{row.source === "Evidence Vault" ? "Dossier" : "Evidence Register"}<ExternalLink className="w-3 h-3 ml-1" /></a></Button>}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">No matching claims.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="claims-print-controls px-5 py-3 border-t border-border flex items-center justify-between gap-3 shrink-0">
          <p className="mono text-xs text-muted-foreground" role="status">{rows.length} of {CLAIMS_LEDGER.length} claims</p>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close ledger</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}