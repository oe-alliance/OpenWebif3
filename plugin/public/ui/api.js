// Everything the pages need from the box. No HTML in here, so every interface can use it.

const decoder = document.createElement('textarea');

// The box sends names and titles with HTML entities.
function decode(text) {
	decoder.innerHTML = text ?? '';
	return decoder.value;
}

async function get(name, args = {}) {
	const response = await fetch(`/api/${name}?${new URLSearchParams(args)}`);
	if (!response.ok) {
		throw new Error(`${name}: ${response.status}`);
	}
	return response.json();
}

function getEvent(channel, which) {
	const title = channel[`${which}_title`];
	if (!title || title === '<<absent>>') {
		return null;
	}
	return {
		title: decode(title),
		begin: channel[`${which}_begin`],
		end: channel[`${which}_end`],
		text: [channel[`${which}_shortdesc`], channel[`${which}_extdesc`]].filter(Boolean).join('\n\n'),
	};
}

function getType(ref) {
	const flags = Number(ref.split(':')[1]);
	return flags & 64 ? 'marker' : (flags & 7) === 7 ? 'folder' : 'channel';
}

// The same service can have a name or different upper and lower case at the end.
export function isSameService(first, second) {
	const key = (ref) => ref.split(':').slice(0, 11).join(':').replace(/:$/, '').toLowerCase();
	return Boolean(first && second) && key(first) === key(second);
}

export const getStrings = () => get('strings');

export async function getBouquets(stype = 'tv') {
	const { bouquets } = await get('bouquets', { stype });
	return bouquets.map(([ref, name]) => ({ ref, name: decode(name) }));
}

export async function getChannels(bouquet, stype = 'tv') {
	const { channels } = await get('channels', { id: bouquet, stype });
	return channels.map((x) => ({
		ref: x.ref,
		type: getType(x.ref),
		name: decode(x.name),
		picon: x.picon && !x.picon.endsWith('default_picon.png') ? x.picon : null,
		locked: (x.protection ?? '0') !== '0',
		progress: x.progress ?? 0,
		now: getEvent(x, 'now'),
		next: getEvent(x, 'next'),
	}));
}

export async function getStatus() {
	const status = await get('statusinfo');
	return {
		standby: status.inStandby === 'true',
		ref: status.currservice_serviceref,
		station: decode(status.currservice_station),
	};
}

export async function zap(channel) {
	const { result, message } = await get('zap', { sRef: channel.ref, title: channel.name });
	if (!result) {
		throw new Error(message);
	}
}
