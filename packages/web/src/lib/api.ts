/** @format */

export class ApiError extends Error {
	constructor(
		public status: number,
		message: string
	) {
		super(message);
	}
}

export async function apiFetch<T>(
	url: string,
	options: RequestInit = {}
): Promise<T> {
	const tg = window.Telegram?.WebApp;
	const initData = tg?.initData || "";

	const res = await fetch(url, {
		...options,
		headers: {
			"Content-Type": "application/json",
			Authorization: `tma ${initData}`,
			...options.headers,
		},
	});

	if (!res.ok) {
		const errData = await res
			.json()
			.catch(() => ({ error: "Unknown error" }));
		throw new ApiError(res.status, errData.error || "API request failed");
	}

	return res.json();
}
