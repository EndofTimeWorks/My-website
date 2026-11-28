import React from "react";
import ReactDOM from "react-dom/client";
import App from "@/App";
import "@/styles/index.css";
import "@/styles/os.css";
import "@/styles/os-a11y.css";
import { applyTheme, getTheme } from "@/os/theme";

// before the first render, so a saved theme doesn't flash the other one
applyTheme(getTheme());

ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
);
