import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './app/AppContext';
import { Layout } from './app/Layout';
import { FeedbackProvider } from './components/ui';
import { AboutPage } from './features/about/AboutPage';
import { CataloguePage } from './features/catalogue/CataloguePage';
import { DemoPage } from './features/demo/DemoPage';
import { HomePage } from './features/home/HomePage';
import { MyScenarioPage } from './features/myScenario/MyScenarioPage';
import { AttemptReportPage } from './features/results/AttemptReportPage';
import { ResultsPage } from './features/results/ResultsPage';
import { TeacherPage } from './features/teacher/TeacherPage';
import { LabEntry, LabPage } from './features/workflow/LabPage';

export function App() {
  return (
    <FeedbackProvider>
      <AppProvider>
        <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
          <Routes>
            <Route path="/demo" element={<DemoPage />} />
            <Route element={<Layout />}>
              <Route index element={<HomePage />} />
              <Route path="experiments" element={<CataloguePage />} />
              <Route path="lab/:expId" element={<LabEntry />} />
              <Route path="lab/:expId/:attemptId" element={<LabPage />} />
              <Route path="results" element={<ResultsPage />} />
              <Route path="results/:attemptId" element={<AttemptReportPage />} />
              <Route path="teacher" element={<TeacherPage />} />
              <Route path="my-scenario" element={<MyScenarioPage />} />
              <Route path="about" element={<AboutPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
      </AppProvider>
    </FeedbackProvider>
  );
}
