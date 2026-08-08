/** @format */

import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "../lib/api";
import type { Booking, Occasion, Room } from "@irba/shared";

interface Props {
	onBook: () => void;
}

interface BookingWithRoom extends Booking {
	room: Room;
}

const BOOKING_WINDOW_DAYS = 90;

const OCCASION_STYLES: Record<
	Occasion,
	{ label: string; chip: string; dot: string; bar: string }
> = {
	applicant_interrogation: {
		label: "Interrogation",
		chip: "bg-interrogation/10 text-interrogation",
		dot: "bg-interrogation",
		bar: "bg-interrogation",
	},
	discussion: {
		label: "Discussion",
		chip: "bg-discussion/10 text-discussion",
		dot: "bg-discussion",
		bar: "bg-discussion",
	},
	lection: {
		label: "Lection",
		chip: "bg-lection/10 text-lection",
		dot: "bg-lection",
		bar: "bg-lection",
	},
	briefing: {
		label: "Briefing",
		chip: "bg-briefing/10 text-briefing",
		dot: "bg-briefing",
		bar: "bg-briefing",
	},
	other: {
		label: "Other",
		chip: "bg-other/10 text-other",
		dot: "bg-other",
		bar: "bg-other",
	},
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
	"Jan", "Feb", "Mar", "Apr", "May", "Jun",
	"Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function toDateKey(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, "0");
	const day = String(d.getDate()).padStart(2, "0");
	return `${y}-${m}-${day}`;
}

function parseDateKey(key: string): Date {
	const [y, m, d] = key.split("-").map(Number);
	return new Date(y, m - 1, d);
}

function formatTime(iso: string): string {
	return new Date(iso).toLocaleTimeString([], {
		hour: "2-digit",
		minute: "2-digit",
	});
}

function formatDuration(start: string, end: string): string {
	const mins = Math.round(
		(new Date(end).getTime() - new Date(start).getTime()) / 60_000
	);
	if (mins < 60) return `${mins}m`;
	const h = Math.floor(mins / 60);
	const m = mins % 60;
	return m ? `${h}h ${m}m` : `${h}h`;
}

export default function Timetable({ onBook }: Props) {
	const [rooms, setRooms] = useState<Room[]>([]);
	const [bookings, setBookings] = useState<Booking[]>([]);
	const [loading, setLoading] = useState(true);
	const [selectedDate, setSelectedDate] = useState(() =>
		toDateKey(new Date())
	);
	const stripRef = useRef<HTMLDivElement>(null);

	const todayKey = useMemo(() => toDateKey(new Date()), []);

	useEffect(() => {
		apiFetch<Room[]>("/api/rooms").then(setRooms).catch(console.error);
	}, []);

	useEffect(() => {
		const start = parseDateKey(todayKey);
		const end = new Date(start);
		end.setDate(end.getDate() + BOOKING_WINDOW_DAYS);

		setLoading(true);
		apiFetch<Booking[]>(
			`/api/bookings?start=${start.toISOString()}&end=${end.toISOString()}`
		)
			.then(setBookings)
			.catch(console.error)
			.finally(() => setLoading(false));
	}, [todayKey]);

	useEffect(() => {
		const tg = window.Telegram?.WebApp;
		if (tg) {
			tg.MainButton.setText("Book a Room");
			tg.MainButton.show();
			tg.MainButton.onClick(onBook);
		}
		return () => {
			tg?.MainButton.hide();
			tg?.MainButton.offClick(onBook);
		};
	}, [onBook]);

	const roomById = useMemo(
		() => new Map(rooms.map((r) => [r.id, r])),
		[rooms]
	);

	// Only dates that actually contain bookings.
	const bookedDates = useMemo(() => {
		const keys = new Set(bookings.map((b) => toDateKey(new Date(b.startTime))));
		return Array.from(keys).sort();
	}, [bookings]);

	// If the current selection has no bookings, jump to today or the next
	// booked date.
	useEffect(() => {
		if (bookedDates.length === 0) return;
		if (!bookedDates.includes(selectedDate)) {
			setSelectedDate(
				bookedDates.includes(todayKey) ? todayKey : bookedDates[0]
			);
		}
	}, [bookedDates, selectedDate, todayKey]);

	const dayBookings = useMemo(
		() =>
			bookings
				.filter((b) => toDateKey(new Date(b.startTime)) === selectedDate)
				.map((b) => ({ ...b, room: roomById.get(b.roomId) }))
				.filter((b): b is BookingWithRoom => Boolean(b.room))
				.sort(
					(a, b) =>
						new Date(a.startTime).getTime() -
						new Date(b.startTime).getTime()
				),
		[bookings, selectedDate, roomById]
	);

	const sections = [
		{ key: "morning", label: "Morning", max: 12 },
		{ key: "afternoon", label: "Afternoon", max: 18 },
		{ key: "evening", label: "Evening", max: 24 },
	] as const;

	const grouped = useMemo(() => {
		const g: Record<(typeof sections)[number]["key"], BookingWithRoom[]> = {
			morning: [],
			afternoon: [],
			evening: [],
		};
		for (const b of dayBookings) {
			const hour = new Date(b.startTime).getHours();
			const section =
				hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
			g[section].push(b);
		}
		return g;
	}, [dayBookings]);

	useEffect(() => {
		const el = stripRef.current?.querySelector(
			'[data-selected="true"]'
		) as HTMLElement | null;
		el?.scrollIntoView({
			behavior: "smooth",
			inline: "center",
			block: "nearest",
		});
	}, [selectedDate]);

	const selected = parseDateKey(selectedDate);
	const formattedSelectedDate = selected.toLocaleDateString([], {
		weekday: "long",
		month: "long",
		day: "numeric",
	});

	return (
		<div className="min-h-screen pb-32">
			{/* Sticky Header */}
			<header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur-xl">
				<div className="flex items-center justify-between gap-3 px-4 pt-4">
					<div className="min-w-0">
						<h1 className="text-lg font-semibold tracking-tight text-foreground">
							Interrogation Rooms
						</h1>
						<p className="mt-0.5 text-xs text-muted-foreground">
							Book a room or check upcoming slots
						</p>
					</div>
					{!loading && bookings.length > 0 && (
						<span className="shrink-0 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-accent-foreground">
							{bookings.length} upcoming
						</span>
					)}
				</div>

				{/* Only booked dates */}
				{!loading && bookedDates.length > 0 && (
					<div className="px-4 pb-3 pt-3">
						<div className="mb-1.5 px-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
							Dates with bookings
						</div>
						<div
							ref={stripRef}
							className="no-scrollbar flex gap-1.5 overflow-x-auto">
							{bookedDates.map((key) => {
								const day = parseDateKey(key);
								const isSelected = key === selectedDate;
								const isToday = key === todayKey;
								return (
									<button
										key={key}
										data-selected={isSelected ? "true" : "false"}
										onClick={() => setSelectedDate(key)}
										className={`flex min-w-13 shrink-0 flex-col items-center gap-0.5 rounded-lg border px-2.5 py-1.5 transition active:scale-95 ${
											isSelected
												? "border-primary bg-primary text-primary-foreground shadow-sm"
												: isToday
													? "border-border bg-secondary text-foreground"
													: "border-border bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
										}`}>
										<span className="text-[10px] font-medium uppercase tracking-wide opacity-75">
											{WEEKDAYS[day.getDay()]}
										</span>
										<span className="text-sm font-semibold leading-tight">
											{day.getDate()}
										</span>
										<span className="text-[10px] font-medium uppercase tracking-wide opacity-75">
											{MONTHS[day.getMonth()]}
										</span>
									</button>
								);
							})}
						</div>
					</div>
				)}
			</header>

			{/* Content */}
			{loading ? (
				<div className="space-y-3 p-4">
					{[0, 1, 2].map((i) => (
						<div
							key={i}
							className="h-24 animate-pulse rounded-xl bg-muted"
						/>
					))}
				</div>
			) : bookings.length === 0 ? (
				<div className="flex flex-col items-center px-8 pt-20 pb-10 text-center">
					<div className="grid size-16 place-items-center rounded-xl bg-accent text-accent-foreground">
						<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
							<rect x="3" y="4" width="18" height="18" rx="2" />
							<path d="M16 2v4M8 2v4M3 10h18" />
						</svg>
					</div>
					<h2 className="mt-5 text-base font-semibold text-foreground">
						No upcoming bookings
					</h2>
					<p className="mt-1.5 max-w-64 text-sm leading-relaxed text-muted-foreground">
						Nothing is booked in the next{" "}
						{BOOKING_WINDOW_DAYS} days. Grab a room before
						someone else does.
					</p>
					<button
						onClick={onBook}
						className="mt-7 inline-flex h-10 items-center rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition active:scale-95">
						Book a room
					</button>
				</div>
			) : (
				<div className="space-y-6 p-4">
					<p className="text-sm font-medium text-foreground">
						{formattedSelectedDate}
					</p>
					{sections.map((section) => {
						const list = grouped[section.key];
						if (list.length === 0) return null;
						return (
							<section key={section.key}>
								<div className="mb-2.5 flex items-baseline gap-2 px-1">
									<h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
										{section.label}
									</h2>
									<span className="text-xs text-muted-foreground/70">
										{list.length}
									</span>
								</div>
								<div className="space-y-3">
									{list.map((booking) => (
										<BookingCard key={booking.id} booking={booking} />
									))}
								</div>
							</section>
						);
					})}
				</div>
			)}
		</div>
	);
}

function BookingCard({ booking }: { booking: BookingWithRoom }) {
	const style = OCCASION_STYLES[booking.occasion];

	return (
		<div className="relative overflow-hidden rounded-xl border border-border bg-card p-4 pl-5 shadow-sm">
			<span className={`absolute inset-y-0 left-0 w-1 ${style.bar}`} />
			<div className="flex gap-4">
				<div className="w-14 shrink-0">
					<div className="font-mono text-base font-semibold leading-tight text-foreground">
						{formatTime(booking.startTime)}
					</div>
					<div className="mt-1 font-mono text-[11px] leading-tight text-muted-foreground">
						{formatTime(booking.endTime)}
					</div>
				</div>
				<div className="min-w-0 flex-1">
					<div className="flex items-center justify-between gap-2">
						<span
							className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ${style.chip}`}>
							<span className={`size-1.5 rounded-full ${style.dot}`} />
							{style.label}
						</span>
						<span className="shrink-0 text-xs text-muted-foreground">
							{formatDuration(booking.startTime, booking.endTime)}
						</span>
					</div>
					<h3 className="mt-2 truncate text-sm font-semibold text-foreground">
						{booking.room.name}
					</h3>
					<p className="text-xs text-muted-foreground">
						Floor {booking.room.floor} · Room{" "}
						{booking.room.roomNumber}
					</p>
					{booking.user?.username && (
						<p className="mt-1.5 flex items-center gap-1 text-xs text-muted-foreground">
							<svg
								width="12"
								height="12"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2"
								strokeLinecap="round"
								strokeLinejoin="round"
								className="shrink-0">
								<circle cx="12" cy="8" r="4" />
								<path d="M4 21c0-4 3.6-6 8-6s8 2 8 6" />
							</svg>
							<span className="truncate">{booking.user.username}</span>
						</p>
					)}
					{booking.description && (
						<p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
							{booking.description}
						</p>
					)}
				</div>
			</div>
		</div>
	);
}
