const DEFAULT_MAX_WIDTH = 36;

function textWidth(value) {
  return [...value].length;
}

function fitRow(label, value, maxWidth = DEFAULT_MAX_WIDTH) {
  const gap = Math.max(1, maxWidth - textWidth(label) - textWidth(value));
  return `${label}${" ".repeat(gap)}${value}`;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function localizeCountdown(value) {
  return value
    .replace(/^(\d+(?:\.\d+)?)d(?: (\d+)h)?$/, (_, d, h) => (h ? `${d}n:${h}g` : `${d}n`))
    .replace(/^(\d+(?:\.\d+)?)h$/, "$1g")
    .replace(/^(\d{1,2})h:(\d{2})m$/, "$1g:$2p")
    .replace(/^reset$/i, "đặt lại");
}

function localizeInline(line) {
  return line
    .replace(/(\d+(?:\.\d+)?%)\s+left\b/gi, "còn $1")
    .replace(/(\d+(?:\.\d+)?%)\s+used\b/gi, "đã dùng $1")
    .replace(/\b(\d{1,2})h:(\d{2})m\b/g, "$1g:$2p")
    .replace(/\b(\d+(?:\.\d+)?)d (\d+)h\b/g, "$1n:$2g")
    .replace(/\bFive-hour\b/g, "Hạn mức 5 giờ")
    .replace(/\bQuota unavailable\b/g, "Hạn mức không khả dụng")
    .replace(/\bLoading…\b/g, "Đang tải…");
}

/**
 * Split a two-column row on its last run of 2+ spaces so the value can be
 * re-padded after localization. Returns null when the row has no such gap.
 */
function splitColumns(line) {
  const match = line.match(/^(.*?\S)( {2,})(\S.*)$/);
  if (!match) return null;
  return { left: match[1], right: match[3] };
}

/**
 * Keep a localized line only when it still fits the sidebar width. Vietnamese
 * labels are wider than the English source, so falling back to the original
 * line prevents the renderer from truncating the reset countdown.
 */
function fitOrOriginal(localized, original, maxWidth) {
  return textWidth(localized) <= maxWidth ? localized : original;
}

const ROW_LABELS = new Map([
  ["Five-hour", ["Hạn mức 5 giờ", "5 giờ"]],
  ["Weekly", ["Hạn mức tuần", "Tuần"]],
  ["Daily allowance", ["Hạn mức/ngày", "/ngày"]],
  ["Reset", ["Đặt lại hạn mức", "Đặt lại"]],
]);

/** Pick the widest localized variant that still fits the row. */
function fitVariants(variants, build, maxWidth) {
  for (const label of variants) {
    const candidate = build(label);
    if (textWidth(candidate) <= maxWidth) return candidate;
  }
  return null;
}

export function localizeQuotaDisplayLine(line, maxWidth = DEFAULT_MAX_WIDTH) {
  if (!line) return line;
  const exact = {
    "Loading…": "Đang tải…",
    Unavailable: "Không khả dụng",
    "Quota loading…": "Đang tải hạn mức…",
    "Quota unavailable": "Hạn mức không khả dụng",
  }[line];
  if (exact) return exact;

  const bar = line.match(/^([█░]+)\s+(\d+(?:\.\d+)?%)\s+(left|used)$/i);
  if (bar) {
    const value = bar[3].toLowerCase() === "used" ? `đã dùng ${bar[2]}` : `còn ${bar[2]}`;
    return fitOrOriginal(fitRow(bar[1], value, maxWidth), line, maxWidth);
  }

  for (const [source, variants] of ROW_LABELS) {
    const match = line.match(new RegExp(`^${escapeRegExp(source)}(\\s+)(.+)$`, "i"));
    if (!match) continue;
    const rest = match[2];
    // Compact layouts keep the percent on the same row, so translate inline.
    if (/\d+(?:\.\d+)?%\s+(?:left|used)\b/i.test(rest)) {
      const inline = fitVariants(
        variants,
        (label) => `${label}${match[1]}${localizeInline(rest)}`,
        maxWidth,
      );
      return inline ?? line;
    }
    const value = localizeCountdown(rest.trim());
    return fitVariants(variants, (label) => fitRow(label, value, maxWidth), maxWidth) ?? line;
  }

  const columns = splitColumns(line);
  if (columns) {
    const localizedRight = localizeInline(columns.right);
    const localized = fitRow(columns.left, localizedRight, maxWidth);
    return fitOrOriginal(localized, line, maxWidth);
  }

  return fitOrOriginal(localizeInline(line), line, maxWidth);
}

export function localizeQuotaDisplayText(text, maxWidth = DEFAULT_MAX_WIDTH) {
  return text
    .split("\n")
    .map((line) => localizeQuotaDisplayLine(line, maxWidth))
    .join("\n");
}

export function getQuotaLineColor(line, theme) {
  if (/\[ĐANG DÙNG\]/i.test(line)) return theme.success;
  if (/còn\s+\d+(?:\.\d+)?%/i.test(line)) {
    const match = line.match(/(\d+(?:\.\d+)?)%/);
    const percent = match ? Number(match[1]) : 100;
    if (percent <= 18) return theme.error;
    if (percent <= 30) return theme.warning;
    return theme.success;
  }
  if (/Hạn mức 5 giờ|Hạn mức tuần|Weekly|Five-hour/i.test(line)) return theme.text;
  return theme.textMuted;
}
