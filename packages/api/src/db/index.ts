/** @format */

import pg from "pg";

const { Pool } = pg;

function buildConnectionString(): string {
	if (process.env.DATABASE_URL) return process.env.DATABASE_URL;

	const host = process.env.DB_HOST ?? "localhost";
	const port = Number(process.env.DB_PORT ?? 5432);
	const user = process.env.DB_USER ?? "irba";
	const password = process.env.DB_PASSWORD ?? "irba_dev_password"; // ✅ Matches dev compose
	const database = process.env.DB_NAME ?? "irba";

	return `postgres://${user}:${password}@${host}:${port}/${database}`;
}

export const pool = new Pool({
	connectionString: buildConnectionString(),
	max: 10,
	idleTimeoutMillis: 30_000,
	connectionTimeoutMillis: 10_000, // ✅ Increased from 5s to 10s
});

// ✅ Resilient connection check with retry
export async function waitForDb(
	maxRetries = 10,
	delayMs = 2000
): Promise<void> {
	for (let i = 1; i <= maxRetries; i++) {
		try {
			await pool.query("SELECT 1");
			console.log("[db] connected to postgres");
			return;
		} catch (err) {
			console.warn(
				`[db] attempt ${i}/${maxRetries} failed: ${(err as Error).message}`
			);
			if (i === maxRetries) {
				throw err;
			}
			await new Promise((resolve) => setTimeout(resolve, delayMs));
		}
	}
}

export async function query<T extends pg.QueryResultRow>(
	text: string,
	params?: unknown[]
) {
	return pool.query<T>(text, params);
}
