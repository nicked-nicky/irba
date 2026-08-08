/** @format */

import { useCallback, useEffect, useState } from "react";
import Timetable from "./components/Timetable";
import BookingForm from "./components/BookingForm";
import { apiFetch } from "./lib/api";
import type { User } from "@irba/shared";

declare global {
	interface Window {
		Telegram?: {
			WebApp: {
				ready: () => void;
				expand: () => void;
				initData: string;
				[key: string]: any;
			};
		};
	}
}

type Page = "timetable" | "book";

export default function App() {
	const [page, setPage] = useState<Page>("timetable");
	const [user, setUser] = useState<User | null>(null);
	const [error, setError] = useState<string>("");

	// ✅ Stable callbacks for Telegram UI bindings
	const handleBook = useCallback(() => setPage("book"), []);
	const handleBack = useCallback(() => setPage("timetable"), []);

	useEffect(() => {
		const tg = window.Telegram?.WebApp;
		if (tg) {
			tg.ready();
			tg.expand();
			// Hide back button on the root screen
			tg.BackButton.hide();
		}

		apiFetch<User>("/api/auth/me")
			.then(setUser)
			.catch((err) => setError(err.message));
	}, []);

	if (error)
		return (
			<div className="flex min-h-screen flex-col items-center justify-center gap-3 p-8 text-center">
				<div className="grid size-14 place-items-center rounded-xl bg-destructive/10 text-destructive">
					<svg
						width="24"
						height="24"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round">
						<circle cx="12" cy="12" r="10" />
						<path d="M12 8v4M12 16h.01" />
					</svg>
				</div>
				<p className="text-sm font-medium text-destructive">{error}</p>
			</div>
		);
	if (!user)
		return (
			<div className="flex min-h-screen flex-col items-center justify-center gap-4 p-8">
				<div className="size-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
				<p className="text-sm text-muted-foreground">
					Verifying Telegram session...
				</p>
			</div>
		);

	return (
		<main className="min-h-screen bg-background text-foreground">
			{page === "timetable" ? (
				<Timetable onBook={handleBook} />
			) : (
				<BookingForm onBack={handleBack} />
			)}
		</main>
	);
}
