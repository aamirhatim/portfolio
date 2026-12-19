import "./root.css";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { initFirebaseApp } from "./lib/firebaseApp";

const rootElement = document.getElementById("root");

async function bootstrap() {
  if (!rootElement || rootElement.innerHTML) return;

  // Ensure local emulators connect before any component mounts in dev builds.
  if (import.meta.env.DEV) {
    await initFirebaseApp();
  }

  ReactDOM.createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
}

bootstrap();
