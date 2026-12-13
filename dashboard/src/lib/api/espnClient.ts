/**
 * Browser fetch wrapper for ESPN's public APIs.
 * ESPN's site/core/web APIs send permissive CORS headers, so the dashboard calls them directly.
 */

export class ESPNError extends Error {
	constructor(
		message: string,
		public kind: 'network' | 'rate-limit' | 'http' | 'empty' | 'parse',
		public status = 0
	) {
		super(message);
		this.name = 'ESPNError';
	}
}

export type FetchResult<T = unknown> =
	| { ok: true; status: number; data: T; url: string }
	| { ok: false; status: number; error: string; kind: ESPNError['kind']; url: string };

export interface FetchOptions {
	params?: Record<string, string | number | undefined | null>;
	signal?: AbortSignal;
}

/** Append non-empty params to a URL, keeping any query string it already has. */
export function buildUrl(base: string, params: FetchOptions['params'] = {}): string {
	const url = new URL(base);
	for (const [k, v] of Object.entries(params)) {
		if (v !== undefined && v !== null && String(v).trim() !== '') url.searchParams.set(k, String(v));
	}
	return url.toString();
}

export async function fetchESPN<T = unknown>(base: string, opts: FetchOptions = {}): Promise<FetchResult<T>> {
	const url = buildUrl(base, opts.params);
	let res: Response;
	try {
		res = await fetch(url, { signal: opts.signal, headers: { Accept: 'application/json' } });
	} catch (err) {
		if (err instanceof DOMException && err.name === 'AbortError') throw err;
		return { ok: false, status: 0, kind: 'network', url, error: 'Network error — ESPN unreachable or blocked by CORS' };
	}
	if (res.status === 429) return { ok: false, status: 429, kind: 'rate-limit', url, error: 'Rate limited by ESPN — slow down' };
	if (!res.ok) return { ok: false, status: res.status, kind: 'http', url, error: res.statusText || 'Request failed' };
	try {
		const data = (await res.json()) as T;
		if (data === null || (typeof data === 'object' && Object.keys(data as object).length === 0)) {
			return { ok: false, status: res.status, kind: 'empty', url, error: 'Empty response' };
		}
		return { ok: true, status: res.status, data, url };
	} catch {
		return { ok: false, status: res.status, kind: 'parse', url, error: 'Response was not JSON' };
	}
}

/** Throwing variant for pages that prefer try/catch. */
export async function getJSON<T = unknown>(base: string, opts: FetchOptions = {}): Promise<T> {
	const r = await fetchESPN<T>(base, opts);
	if (!r.ok) throw new ESPNError(r.error, r.kind, r.status);
	return r.data;
}

export interface Debounced<A extends unknown[]> {
	(...args: A): void;
	cancel(): void;
}

export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms = 300): Debounced<A> {
	let t: ReturnType<typeof setTimeout> | undefined;
	const d = ((...args: A) => {
		clearTimeout(t);
		t = setTimeout(() => fn(...args), ms);
	}) as Debounced<A>;
	d.cancel = () => clearTimeout(t);
	return d;
}

/**
 * Run `task` now and every `ms` while the tab is visible. Returns a stop function.
 * Pauses when the tab is hidden and refreshes immediately on return.
 */
export function poll(task: () => void | Promise<void>, ms = 30_000): () => void {
	let timer: ReturnType<typeof setInterval> | undefined;
	const start = () => {
		clearInterval(timer);
		timer = setInterval(() => void task(), ms);
	};
	const onVis = () => {
		if (document.hidden) clearInterval(timer);
		else {
			void task();
			start();
		}
	};
	void task();
	start();
	document.addEventListener('visibilitychange', onVis);
	return () => {
		clearInterval(timer);
		document.removeEventListener('visibilitychange', onVis);
	};
}

/** YYYYMMDD in local time — ESPN's `dates` param format. */
export function toESPNDate(d: Date = new Date()): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}${m}${day}`;
}

export const getTodayDate = () => toESPNDate();

/** YYYY-MM-DD (for <input type="date">) → YYYYMMDD */
export function inputToESPNDate(v: string): string {
	return v.replaceAll('-', '');
}

export function formatDateTime(iso: string | undefined): string {
	if (!iso) return '';
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function formatTime(iso: string | undefined): string {
	if (!iso) return '';
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
}

export function timeAgo(iso: string | undefined): string {
	if (!iso) return '';
	const diff = Date.now() - new Date(iso).getTime();
	if (Number.isNaN(diff)) return '';
	const m = Math.round(diff / 60_000);
	if (m < 1) return 'just now';
	if (m < 60) return `${m}m ago`;
	const h = Math.round(m / 60);
	if (h < 24) return `${h}h ago`;
	return `${Math.round(h / 24)}d ago`;
}
