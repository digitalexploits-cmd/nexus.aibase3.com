import { useEffect } from "react";
import { Award, BriefcaseBusiness, Clock3, ExternalLink, FileText, Linkedin, Mail, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RESUME_URL } from "@/data/content";

const DOSSIER_URL = "https://drive.google.com/file/d/1ZrOK0iEDrS6mYOs-L0ziua8SmTCGuC9I/view";
const LINKEDIN_URL = "https://www.linkedin.com/in/anthony-mcgee-42879865";
const PAGE_TITLE = "The Founder";
const NAME_ROLE = "Anthony McGee — AI Solutions Architect";

const Founder = () => {
  useEffect(() => {
    const previousTitle = document.title;
    document.title = PAGE_TITLE;
    return () => { document.title = previousTitle; };
  }, []);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="container py-10 md:py-16 lg:py-20">
        <section className="panel relative overflow-hidden mx-auto max-w-6xl" aria-labelledby="profile-heading">
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary to-transparent" aria-hidden />
          <div className="relative p-6 sm:p-10 lg:p-14">
            <div className="grid gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:gap-16">
              <div>
                <p className="mono text-xs tracking-[0.22em] text-primary uppercase">Founder · AI Base³ Solutions LLC</p>
                <h1 id="profile-heading" className="font-display text-4xl sm:text-5xl lg:text-6xl leading-[1.05] mt-5 text-balance">
                  {PAGE_TITLE}
                </h1>
                <p className="mono text-sm sm:text-base tracking-[0.08em] text-foreground/85 mt-3">
                  {NAME_ROLE}
                </p>
                <div className="h-px w-28 bg-gradient-to-r from-primary to-transparent my-7" />
                <p className="text-lg leading-relaxed text-muted-foreground max-w-2xl">
                  Built SINE~WaiV (deterministic electrical signature analysis) and the Nexus platform from scratch.
                </p>
                <div className="flex items-center gap-2 mt-6 text-sm text-muted-foreground">
                  <MapPin className="w-4 h-4 text-primary" aria-hidden />
                  <span>St. Louis, MO</span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-3">
                <div className="border border-border/70 bg-background/55 p-5">
                  <Clock3 className="w-5 h-5 text-primary mb-4" aria-hidden />
                  <p className="font-display text-4xl text-primary">27,000+</p>
                  <p className="mono text-xs tracking-[0.12em] uppercase text-muted-foreground mt-2">Verified industrial field hours</p>
                </div>
                <div className="border border-border/70 bg-background/55 p-5">
                  <Award className="w-5 h-5 text-primary mb-4" aria-hidden />
                  <p className="font-display text-4xl text-primary">50</p>
                  <p className="mono text-xs tracking-[0.12em] uppercase text-muted-foreground mt-2">Professional certifications</p>
                </div>
              </div>
            </div>

            <div className="border border-border/70 bg-background/45 p-5 sm:p-6 mt-10 flex items-start gap-4">
              <BriefcaseBusiness className="w-5 h-5 text-primary shrink-0 mt-1" aria-hidden />
              <div>
                <p className="mono text-xs tracking-[0.16em] uppercase text-primary">Certification record</p>
                <p className="mt-2 leading-relaxed">50 professional certifications including MIT Sloan “AI: Implications for Business Strategy”.</p>
              </div>
            </div>

            <div className="mt-10 pt-8 border-t border-border">
              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg" className="mono text-xs tracking-[0.12em]">
                  <a href={RESUME_URL} target="_blank" rel="noopener noreferrer">
                    <FileText aria-hidden /> RÉSUMÉ (PDF) <ExternalLink aria-hidden />
                  </a>
                </Button>
                <Button asChild size="lg" variant="outline" className="mono text-xs tracking-[0.12em]">
                  <a href={DOSSIER_URL} target="_blank" rel="noopener noreferrer">
                    <FileText aria-hidden /> DOSSIER <ExternalLink aria-hidden />
                  </a>
                </Button>
                <Button asChild size="lg" variant="outline" className="mono text-xs tracking-[0.12em]">
                  <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                    <Linkedin aria-hidden /> LINKEDIN <ExternalLink aria-hidden />
                  </a>
                </Button>
                <Button asChild size="lg" variant="outline" className="mono text-xs tracking-[0.12em]">
                  <a href="mailto:anthony@aibase3.com">
                    <Mail aria-hidden /> anthony@aibase3.com
                  </a>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
};

export default Founder;
