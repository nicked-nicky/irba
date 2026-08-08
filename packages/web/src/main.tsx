/** @format */

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css"; // Added this back
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
	<StrictMode>
		<App />
	</StrictMode>
);
