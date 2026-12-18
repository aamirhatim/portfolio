import { ProjectsPage } from "./ProjectsPage";

/**
 * Right-column spotlight project highlights panel rendered on `/`,
 * reusing ProjectsPage's exact list rail layout and positioning.
 */
export function HomePage() {
  return <ProjectsPage highlightsOnly />;
}
