import { TutorChat } from "@/components/TutorDrawer";
import { PageHeader } from "@/components/ui";
import { useTitle } from "@/components/Layout";

export function TutorPage() {
  useTitle("AI Tutor");
  return (
    <div>
      <PageHeader eyebrow="Il tutor personale" title="Ask your tutor" subtitle="Grammar questions, sentence checks, explanations in Spanish, custom exercises. Only your level and recurring weak areas are shared — never your full history." />
      <div className="h-[65vh] min-h-[420px]">
        <TutorChat module="Tutor" />
      </div>
    </div>
  );
}
