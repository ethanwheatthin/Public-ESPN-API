const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Minimal JSON → HTML syntax highlighter. Input is escaped before tagging, so output is safe for {@html}. */
export function highlightJson(value: unknown, maxChars = 300_000): { html: string; truncated: boolean } {
	let text = JSON.stringify(value, null, 2) ?? String(value);
	const truncated = text.length > maxChars;
	if (truncated) text = text.slice(0, maxChars);
	const html = esc(text).replace(
		/("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
		(m) => {
			let cls = 'text-[#A35A12]'; // number
			if (m.startsWith('"')) cls = m.endsWith(':') ? 'text-[#6B4FA0]' : 'text-accent';
			else if (m === 'true' || m === 'false') cls = 'text-[#A35A12]';
			else if (m === 'null') cls = 'text-muted';
			return `<span class="${cls}">${m}</span>`;
		}
	);
	return { html, truncated };
}
