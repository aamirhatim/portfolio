import "katex/dist/katex.min.css";
import "../styles/base.css";
import { StrictMode } from "react";
import ReactDOM from "react-dom/client";
import { StorybookApp } from "./StorybookApp";

const rootElement = document.getElementById("storybook-root");
if (rootElement && !rootElement.innerHTML) {
  ReactDOM.createRoot(rootElement).render(
    <StrictMode>
      <StorybookApp />
    </StrictMode>
  );
}
