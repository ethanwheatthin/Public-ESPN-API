const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Minimal JSON → HTML syntax highlighter. Input is escaped before tagging, so output is safe for {@html}. */
export function highlightJson(value: unknown, maxChars = 300_000): { html: string; truncated: boolean } {
	let text = JSON.stringify(value, null, 2) ?? String(value);
	const truncated = text.length > maxChars;
	if (truncated) text = text.slice(0, maxChars);
	const html = esc(text).replace(
		/("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
		(m) => {
			let cls = 'text-amber-300'; // number
			if (m.startsWith('"')) cls = m.endsWith(':') ? 'text-sky-300' : 'text-green-400';
			else if (m === 'true' || m === 'false') cls = 'text-purple-300';
			else if (m === 'null') cls = 'text-gray-500';
			return `<span class="${cls}">${m}</span>`;
		}
	);
	return { html, truncated };
}
