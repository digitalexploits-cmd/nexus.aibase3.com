import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ClaimsLedger } from "./ClaimsLedger";
import { EvidenceVault } from "./EvidenceVault";

afterEach(cleanup);

function DialogHarness({ vault = false }: { vault?: boolean }) {
  const [open, setOpen] = useState(false);
  return <>
    <button onClick={() => setOpen(true)}>First entry</button>
    <button onClick={() => setOpen(true)}>Second entry</button>
    {vault
      ? <EvidenceVault open={open} onOpenChange={setOpen} onOpenClaimsLedger={() => {}} />
      : <ClaimsLedger open={open} onOpenChange={setOpen} />}
  </>;
}

describe("controlled dialog keyboard access", () => {
  it.each([false, true])("moves focus inside, closes with Escape, and returns to the actual opener (vault=%s)", async vault => {
    render(<DialogHarness vault={vault} />);
    const opener = screen.getByRole("button", { name: "Second entry" });
    opener.focus();
    fireEvent.click(opener);
    const dialog = await screen.findByRole("dialog");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(document.activeElement ?? dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(opener).toHaveFocus());
  });
  it("returns focus to the first entry when that entry opens the ledger", async () => {
    render(<DialogHarness />);
    const opener = screen.getByRole("button", { name: "First entry" });
    opener.focus(); fireEvent.click(opener);
    fireEvent.click(await screen.findByRole("button", { name: "Close ledger" }));
    await waitFor(() => expect(opener).toHaveFocus());
  });
});