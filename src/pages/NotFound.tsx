import { Link } from "react-router-dom";
import { ArrowRight, Mail, Target, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";

const NotFound = () => {
  return (
    <main className="min-h-screen bg-background text-foreground flex items-center">
      <section className="container py-16 md:py-24" aria-labelledby="not-found-heading">
        <div className="max-w-3xl border-l border-primary/50 pl-6 sm:pl-10">
          <p className="mono text-xs text-primary">NEXUS · 404</p>
          <div className="font-display text-8xl sm:text-9xl text-primary/30 mt-6 leading-none" aria-hidden="true">404</div>
          <h1 id="not-found-heading" className="font-display text-4xl sm:text-5xl mt-4">Page not found</h1>
          <div className="mt-10 pt-6 border-t border-border flex flex-col sm:flex-row flex-wrap gap-3">
            <Button asChild size="lg"><a href="/#mission"><Target aria-hidden="true" />Mission Brief<ArrowRight aria-hidden="true" /></a></Button>
            <Button asChild size="lg" variant="outline"><Link to="/founder"><UserRound aria-hidden="true" />The Founder</Link></Button>
            <Button asChild size="lg" variant="outline"><a href="/#contact"><Mail aria-hidden="true" />Contact</a></Button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default NotFound;
