import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

export function AppReturnNav() {
  return (
    <nav aria-label="Nexus return navigation" className="app-return-nav border-t border-border bg-background px-5 py-4 mt-6 flex flex-wrap justify-center gap-x-5 gap-y-2 mono text-xs">
      <Button asChild variant="link" className="min-h-11 text-xs"><Link to="/">Home</Link></Button>
      <Button asChild variant="link" className="min-h-11 text-xs"><Link to="/founder">The Founder</Link></Button>
      <Button asChild variant="link" className="min-h-11 text-xs"><Link to="/#contact">Request a Briefing</Link></Button>
    </nav>
  );
}