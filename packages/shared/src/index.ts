import { date, z } from "zod";

export const UserSchema = z.object({
	id: z.uuid(),
	telegramId: z.string(),
	username: z.string().nullable(),
	createdAt: z.string(),
});

export type User = z.infer<typeof UserSchema>;

export const HealthSchema = z.object({
	status: z.literal("ok"),
	uptime: z.number(),
	timestamp: z.string(),
});

export type Health = z.infer<typeof HealthSchema>;

export const RoomSchema = z.object({
	id: z.number(),
	name: z.string(),
	floor: z.number(),
	roomNumber: z.string(),
	capacity: z.number(),
	purpose: z.string(),
	pictureUrl: z.string().nullable(),
});

export type Room = z.infer<typeof RoomSchema>;

export const OccasionEnum = z.enum([
	"applicant_interrogation",
	"discussion",
	"lection",
	"briefing",
	"other",
]);

export type Occasion = z.infer<typeof OccasionEnum>;

export const OCCASION_LABELS: Record<Occasion, string> = {
	applicant_interrogation: "Допрос",
	discussion: "Обсуждение",
	lection: "Лекция",
	briefing: "Брифинг",
	other: "Другое",
};

export const OCCASION_OPTIONS: { value: Occasion; label: string }[] = (
	Object.keys(OCCASION_LABELS) as Occasion[]
).map((value) => ({ value, label: OCCASION_LABELS[value] }));

export const BookingSchema = z.object({
	id: z.uuid(),
	userId: z.uuid(),
	roomId: z.number(),
	occasion: OccasionEnum,
	description: z.string().nullable(),
	startTime: z.string(),
	endTime: z.string(),
	isActive: z.boolean(),
	createdAt: z.string(),
	room: RoomSchema.optional(),
	user: UserSchema.optional(),
});

export type Booking = z.infer<typeof BookingSchema>;

export const MAX_BOOKING_DURATION_MS = 24 * 60 * 60 * 1000;
export const MAX_BOOKING_AHEAD_MS = 365 * 24 * 60 * 60 * 1000;

export const CreateBookingSchema = z
	.object({
		roomId: z.number().int().positive(),
		occasion: OccasionEnum,
		description: z.string().max(500).optional(),
		startTime: z.string(),
		endTime: z.string(),
	})
	.refine((data) => new Date(data.endTime) > new Date(data.startTime), {
		message: "Время окончания должно быть позже времени начала",
		path: ["endTime"],
	})
	.refine((data) => new Date(data.startTime).getTime() >= Date.now(), {
		message: "Время начала не может быть в прошлом",
		path: ["startTime"],
	})
	.refine(
		(data) =>
			new Date(data.endTime).getTime() - new Date(data.startTime).getTime() <=
			MAX_BOOKING_DURATION_MS,
		{
			message: "Максимальная длительность бронирования — 24 часа",
			path: ["endTime"],
		}
	)
	.refine(
		(data) =>
			new Date(data.startTime).getTime() - Date.now() <=
			MAX_BOOKING_AHEAD_MS,
		{
			message: "Время начала не может быть более чем через год",
			path: ["startTime"],
		}
	);

export type CreateBookingInput = z.infer<typeof CreateBookingSchema>;
