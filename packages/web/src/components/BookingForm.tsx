/** @format */

import { useState, useEffect, useCallback } from "react";
import { apiFetch, ApiError } from "../lib/api";
import type { Room, Occasion } from "@irba/shared";

interface Props {
	onBack: () => void;
}

const OCCASION_STYLES: Record<
	Occasion,
	{ label: string; chip: string; dot: string }
> = {
	applicant_interrogation: {
		label: "Interrogation",
		chip: "bg-interrogation text-white",
		dot: "bg-white/80",
	},
	discussion: {
		label: "Discussion",
		chip: "bg-discussion text-white",
		dot: "bg-white/80",
	},
	lection: {
		label: "Lection",
		chip: "bg-lection text-white",
		dot: "bg-white/80",
	},
	briefing: {
		label: "Briefing",
		chip: "bg-briefing text-white",
		dot: "bg-white/80",
	},
	other: {
		label: "Other",
		chip: "bg-other text-white",
		dot: "bg-white/80",
	},
};

function toLocalInputValue(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	const hh = String(d.getHours()).padStart(2, "0");
	const mm = String(d.getMinutes()).padStart(2, "0");
	return `${y}-${m}-${day}T${hh}:${mm}`;
}

export default function BookingForm({ onBack }: Props) {
	const [rooms, setRooms] = useState<Room[]>([]);
	const [roomId, setRoomId] = useState<number>(0);
	const [occasion, setOccasion] = useState<Occasion>("discussion");
	const [description, setDescription] = useState("");
	const [startTime, setStartTime] = useState("");
	const [endTime, setEndTime] = useState("");
	const [error, setError] = useState("");

	useEffect(() => {
		apiFetch<Room[]>("/api/rooms").then((data) => {
			setRooms(data);
			if (data.length > 0) setRoomId(data[0].id);
		});

		const start = new Date();
		start.setMinutes(0, 0, 0);
		start.setHours(start.getHours() + 1);

		setStartTime(toLocalInputValue(start));
		setEndTime(
			toLocalInputValue(new Date(start.getTime() + 60 * 60 * 1000))
		);
	}, []);

	const minDateTime = toLocalInputValue(new Date());

	const handleSubmit = useCallback(async () => {
		setError("");

		const start = new Date(startTime);
		const end = new Date(endTime);

		if (
			!startTime ||
			!endTime ||
			Number.isNaN(start.getTime()) ||
			Number.isNaN(end.getTime())
		) {
			setError("Please choose a start and end time.");
			return;
		}
		if (start.getTime() < Date.now()) {
			setError("Start time cannot be in the past.");
			return;
		}
		if (end.getTime() <= start.getTime()) {
			setError("End time must be after the start time.");
			return;
		}

		const tg = window.Telegram?.WebApp;
		tg?.MainButton.showProgress();

		try {
			await apiFetch("/api/bookings", {
				method: "POST",
				body: JSON.stringify({
					roomId,
					occasion,
					description: description || undefined,
					startTime: start.toISOString(),
					endTime: end.toISOString(),
				}),
			});

			tg?.MainButton.hideProgress();
			tg?.HapticFeedback.notificationOccurred("success");
			onBack();
		} catch (err) {
			tg?.MainButton.hideProgress();
			tg?.HapticFeedback.notificationOccurred("error");
			setError(
				err instanceof ApiError
					? err.message
					: "Failed to create booking"
			);
		}
	}, [roomId, occasion, description, startTime, endTime, onBack]);

	useEffect(() => {
		const tg = window.Telegram?.WebApp;
		if (tg) {
			tg.BackButton.show();
			tg.BackButton.onClick(onBack);

			tg.MainButton.setText("Confirm Booking");
			tg.MainButton.show();
			tg.MainButton.onClick(handleSubmit);
		}
		return () => {
			tg?.BackButton.hide();
			tg?.BackButton.offClick(onBack);
			tg?.MainButton.hide();
			tg?.MainButton.offClick(handleSubmit);
		};
	}, [handleSubmit, onBack]);

	const occasions: { value: Occasion; label: string }[] = [
		{ value: "applicant_interrogation", label: "Interrogation" },
		{ value: "discussion", label: "Discussion" },
		{ value: "lection", label: "Lection" },
		{ value: "briefing", label: "Briefing" },
		{ value: "other", label: "Other" },
	];

	const selectedRoom = rooms.find((r) => r.id === roomId);

	const inputClass =
		"flex h-10 w-full rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

	return (
		<div className="min-h-screen pb-32">
			<header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur-xl">
				<div className="px-4 py-4">
					<h1 className="text-lg font-semibold tracking-tight text-foreground">
						Book a Room
					</h1>
					<p className="mt-0.5 text-xs text-muted-foreground">
						Reserve a slot for your next meeting
					</p>
				</div>
			</header>

			<div className="space-y-7 p-4">
				{error && (
					<div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-sm font-medium text-destructive">
						<svg
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
							strokeLinecap="round"
							strokeLinejoin="round"
							className="mt-0.5 shrink-0">
							<circle cx="12" cy="12" r="10" />
							<path d="M12 8v4M12 16h.01" />
						</svg>
						<span>{error}</span>
					</div>
				)}

				{/* Room Selector */}
				<div>
					<label className="mb-2 block text-sm font-medium text-foreground">
						Select Room
					</label>
					<div className="grid grid-cols-3 gap-2.5">
						{rooms.map((r) => {
							const isSelected = roomId === r.id;
							return (
								<button
									key={r.id}
									onClick={() => setRoomId(r.id)}
									className={`relative overflow-hidden rounded-xl border-2 text-left transition active:scale-95 ${
										isSelected
											? "border-primary shadow-sm"
											: "border-border opacity-70"
									}`}>
									{isSelected && (
										<span className="absolute right-1.5 top-1.5 z-10 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow-sm">
											<svg
												width="12"
												height="12"
												viewBox="0 0 24 24"
												fill="none"
												stroke="currentColor"
												strokeWidth="3"
												strokeLinecap="round"
												strokeLinejoin="round">
												<path d="M20 6 9 17l-5-5" />
											</svg>
										</span>
									)}
									<div className="aspect-4/3 bg-muted">
										<img
											src={r.pictureUrl || "/images/room1.jpg"}
											className="h-full w-full object-cover"
											alt={r.name}
										/>
									</div>
									<div className="truncate px-1.5 py-1.5 text-center text-[10px] font-medium text-foreground">
										{r.name}
									</div>
								</button>
							);
						})}
					</div>
				</div>

				{/* Selected Room Info */}
				{selectedRoom && (
					<div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3.5 shadow-sm">
						<div className="size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
							<img
								src={selectedRoom.pictureUrl || ""}
								className="h-full w-full object-cover"
								alt=""
							/>
						</div>
						<div className="min-w-0 flex-1">
							<div className="truncate text-sm font-semibold text-foreground">
								{selectedRoom.name}
							</div>
							<div className="text-xs text-muted-foreground">
								Floor {selectedRoom.floor} · #{" "}
								{selectedRoom.roomNumber} · Max{" "}
								{selectedRoom.capacity} ppl
							</div>
						</div>
					</div>
				)}

				{/* Occasion */}
				<div>
					<label className="mb-2 block text-sm font-medium text-foreground">
						Occasion
					</label>
					<div className="flex flex-wrap gap-2">
						{occasions.map((o) => {
							const isSelected = occasion === o.value;
							const style = OCCASION_STYLES[o.value];
							return (
								<button
									key={o.value}
									onClick={() => setOccasion(o.value)}
									className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-sm font-medium transition active:scale-95 ${
										isSelected
											? `${style.chip} shadow-sm`
											: "border border-input bg-card text-muted-foreground hover:bg-accent"
									}`}>
									{isSelected && (
										<span
											className={`size-1.5 rounded-full ${style.dot}`}
										/>
									)}
									{o.label}
								</button>
							);
						})}
					</div>
				</div>

				{/* Time */}
				<div>
					<label className="mb-2 block text-sm font-medium text-foreground">
						Time
					</label>
					<div className="grid grid-cols-2 gap-3">
						<div>
							<span className="mb-1.5 block text-sm text-muted-foreground">
								Start
							</span>
							<input
								type="datetime-local"
								value={startTime}
								min={minDateTime}
								onChange={(e) => setStartTime(e.target.value)}
								className={inputClass}
							/>
						</div>
						<div>
							<span className="mb-1.5 block text-sm text-muted-foreground">
								End
							</span>
							<input
								type="datetime-local"
								value={endTime}
								min={startTime}
								onChange={(e) => setEndTime(e.target.value)}
								className={inputClass}
							/>
						</div>
					</div>
					<p className="mt-1.5 text-xs text-muted-foreground">
						Only future time slots can be booked.
					</p>
				</div>

				{/* Notes */}
				<div>
					<label className="mb-2 block text-sm font-medium text-foreground">
						Notes <span className="text-muted-foreground">(optional)</span>
					</label>
					<textarea
						value={description}
						onChange={(e) => setDescription(e.target.value)}
						className="w-full resize-none rounded-lg border border-input bg-card px-3 py-2 text-sm text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
						rows={3}
						placeholder="Any specific requirements or details..."
					/>
				</div>
			</div>
		</div>
	);
}
