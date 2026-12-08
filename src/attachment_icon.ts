/** Row icons for files other than notes, chosen by file extension. */
import { getIcon } from 'obsidian';

/** Icon candidates per file type, newest name first (names differ between Obsidian versions). */
const ICONS: Record<string, readonly string[]> = {
	image: ['file-image', 'image'],
	audio: ['file-audio', 'file-music', 'music'],
	video: ['file-video', 'file-video-2', 'film'],
	pdf: ['file-text'],
	other: ['file'],
};

/** File type per extension (lower case); everything else is `other`. */
const TYPES: Record<string, string> = {
	png: 'image', jpg: 'image', jpeg: 'image', gif: 'image', webp: 'image', svg: 'image', bmp: 'image', avif: 'image',
	mp3: 'audio', m4a: 'audio', wav: 'audio', ogg: 'audio', flac: 'audio', '3gp': 'audio', webm: 'audio',
	mp4: 'video', mov: 'video', mkv: 'video', ogv: 'video',
	pdf: 'pdf',
};

/** First available icon for the type of the file at `path`. */
export function attachment_icon(path: string): string {
	const extension = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
	const candidates = ICONS[TYPES[extension] ?? 'other'] ?? [];
	return candidates.find((name) => getIcon(name) !== null) ?? 'file';
}
