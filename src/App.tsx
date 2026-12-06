import { Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { VocabularyPage } from "./pages/vocabulary/VocabularyPage";
import { StudyPage } from "./pages/vocabulary/StudyPage";
import { ReadingLibrary } from "./pages/reading/ReadingLibrary";
import { ReadingView } from "./pages/reading/ReadingView";
import { GrammarPage } from "./pages/grammar/GrammarPage";
import { LessonPage } from "./pages/grammar/LessonPage";
import { ListeningPage } from "./pages/listening/ListeningPage";
import { ListeningActivityPage } from "./pages/listening/ListeningActivityPage";
import { WritingPage } from "./pages/writing/WritingPage";
import { WritingWorkspace } from "./pages/writing/WritingWorkspace";
import { SpeakingPage } from "./pages/speaking/SpeakingPage";
import { ConversationPage } from "./pages/speaking/ConversationPage";
import { DrillPage } from "./pages/speaking/DrillPage";
import { TutorPage } from "./pages/TutorPage";
import { ProgressPage } from "./pages/ProgressPage";
import { SettingsPage } from "./pages/SettingsPage";
import { PlacementPage } from "./pages/PlacementPage";
import { NotFound } from "./pages/NotFound";

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="vocabulary" element={<VocabularyPage />} />
        <Route path="vocabulary/study" element={<StudyPage />} />
        <Route path="reading" element={<ReadingLibrary />} />
        <Route path="reading/:id" element={<ReadingView />} />
        <Route path="grammar" element={<GrammarPage />} />
        <Route path="grammar/:id" element={<LessonPage />} />
        <Route path="listening" element={<ListeningPage />} />
        <Route path="listening/:id" element={<ListeningActivityPage />} />
        <Route path="writing" element={<WritingPage />} />
        <Route path="writing/:promptId" element={<WritingWorkspace />} />
        <Route path="speaking" element={<SpeakingPage />} />
        <Route path="speaking/drill/:id" element={<DrillPage />} />
        <Route path="speaking/:id" element={<ConversationPage />} />
        <Route path="tutor" element={<TutorPage />} />
        <Route path="progress" element={<ProgressPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="placement" element={<PlacementPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
