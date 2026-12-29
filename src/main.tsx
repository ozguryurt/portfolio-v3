import { StrictMode } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "./index.css";
import Site from "./SiteView";
import { SiteProvider } from "./SiteContext";
import { initializeSite } from "./localeRouting";
import { seedProjects } from "./projects";
import "./languages.css";

const container = document.getElementById("root")!;
const initialRoute = initializeSite();
const embeddedProjects = document.getElementById("projects-data")?.textContent;
if (embeddedProjects) seedProjects(JSON.parse(embeddedProjects));

const app = (
  <StrictMode>
    <SiteProvider initialRoute={initialRoute}>
      <Site />
    </SiteProvider>
  </StrictMode>
);
// The development server and hosts that answer every path with index.html can
// deliver markup of another page. Only matching markup may be hydrated.
if (
  container.dataset.route === `${initialRoute.language}:${initialRoute.page}`
) {
  hydrateRoot(container, app);
} else {
  container.replaceChildren();
  createRoot(container).render(app);
}
