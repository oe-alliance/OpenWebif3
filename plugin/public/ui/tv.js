import * as api from './api.js';

const REFRESH = 60_000;
const byId = (id) => document.getElementById(id);

const state = { strings: {}, bouquets: [], bouquet: null, channels: [], selected: null, status: {} };

// Text is always set as text, never as HTML.
function create(tag, className, ...children) {
	const element = document.createElement(tag);
	element.className = className;
	element.append(...children.filter((x) => x !== null));
	return element;
}

function createButton(className, onClick, ...children) {
	const button = create('button', className, ...children);
	button.type = 'button';
	button.addEventListener('click', onClick);
	return button;
}

let messageTimer;
function showMessage(text, isError = false) {
	const message = byId('message');
	message.textContent = text;
	message.classList.toggle('error', isError);
	message.hidden = false;
	clearTimeout(messageTimer);
	messageTimer = setTimeout(() => { message.hidden = true; }, 4000);
}

async function attempt(action) {
	try {
		await action();
	} catch (error) {
		showMessage(`${state.strings.error ?? 'Error'}: ${error.message}`, true);
	}
}

function createLogo(channel) {
	const initials = channel.name.split(/\s+/).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
	const logo = create('span', 'logo');
	logo.setAttribute('aria-hidden', 'true');
	if (channel.picon) {
		const image = create('img', '');
		image.src = channel.picon;
		image.alt = '';
		image.loading = 'lazy';
		image.addEventListener('error', () => logo.replaceChildren(initials));
		logo.append(image);
	} else {
		logo.append(initials);
	}
	return logo;
}

function createProgress(channel) {
	const bar = create('span', 'bar');
	bar.style.width = `${Math.min(100, Math.max(0, channel.progress))}%`;
	return create('span', 'progress', bar);
}

function createChannel(channel) {
	if (channel.type === 'marker') {
		return create('h2', 'marker', channel.name);
	}
	if (channel.type === 'folder') {
		const ref = decodeURIComponent(channel.ref);
		return createButton('channel folder', () => openBouquet(ref), create('span', 'text', create('span', 'name', `▸ ${channel.name}`)));
	}
	const text = create('span', 'text', create('span', 'name', channel.name));
	if (channel.locked) {
		text.append(create('span', 'event', state.strings.locked));
	} else if (channel.now) {
		text.append(create('span', 'event', `${channel.now.begin} ${channel.now.title}`), createProgress(channel));
	}
	const row = createButton('channel', () => selectChannel(channel), createLogo(channel), text);
	row.dataset.ref = channel.ref;
	if (!channel.locked) {
		row.addEventListener('dblclick', () => zap(channel));
	}
	return row;
}

function showBouquets() {
	byId('bouquets').replaceChildren(...state.bouquets.map((bouquet) => {
		const button = createButton('bouquet', () => openBouquet(bouquet.ref), bouquet.name);
		button.dataset.ref = bouquet.ref;
		return button;
	}));
}

function showChannels() {
	const search = byId('search').value.trim().toLowerCase();
	const found = state.channels.filter((x) => !search || (x.type !== 'marker' && [x.name, x.now?.title].some((y) => y?.toLowerCase().includes(search))));
	const list = byId('list');
	const position = list.scrollTop;
	const focused = document.activeElement?.closest('#list')  ? document.activeElement.dataset.ref : null;
	list.replaceChildren(...found.map(createChannel));
	list.scrollTop = position;
	markRows();
	if (focused) {
		[...list.children].find((x) => x.dataset.ref === focused)?.focus({ preventScroll: true });
	}
}

function markRows() {
	for (const row of document.querySelectorAll('.bouquet')) {
		row.setAttribute('aria-current', row.dataset.ref === state.bouquet);
	}
	for (const row of document.querySelectorAll('.channel[data-ref]')) {
		row.setAttribute('aria-current', row.dataset.ref === state.selected?.ref);
		row.classList.toggle('onair', !state.status.standby && api.isSameService(row.dataset.ref, state.status.ref));
	}
}

function createEvent(event, channel) {
	const time = create('p', 'time', `${event.begin} – ${event.end}`);
	return create('article', channel ? 'now' : 'next', time, create('h3', '', event.title), channel ? createProgress(channel) : null, create('p', 'description', event.text));
}

function showDetails() {
	const channel = state.selected;
	const details = byId('details');
	details.hidden = !channel;
	if (!channel) {
		return;
	}
	const head = create('div', 'head', createLogo(channel), create('h2', '', channel.name));
	if (channel.locked) {
		details.replaceChildren(head, create('p', 'empty', state.strings.locked));
		return;
	}
	head.append(createButton('primary', () => zap(channel), state.strings.zap));
	const events = channel.now ? [createEvent(channel.now, channel), channel.next && createEvent(channel.next)].filter(Boolean) : [create('p', 'empty', state.strings.no_epg_data)];
	details.replaceChildren(head, ...events);
}

function showStatus() {
	byId('onair').textContent = state.status.standby ? 'Standby' : state.status.station;
	markRows();
}

function selectChannel(channel) {
	state.selected = channel;
	markRows();
	showDetails();
}

async function loadChannels() {
	const bouquet = state.bouquet;
	const channels = await api.getChannels(bouquet);
	if (bouquet !== state.bouquet) {
		return; // Another bouquet was opened in the meantime.
	}
	state.channels = channels;
	state.selected = channels.find((x) => x.ref === state.selected?.ref) ?? null;
	showChannels();
	showDetails();
}

async function loadStatus() {
	state.status = await api.getStatus();
	showStatus();
}

function openBouquet(ref) {
	state.bouquet = ref;
	state.selected = null;
	byId('search').value = '';
	localStorage.setItem('owif.ui.bouquet', ref);
	markRows();
	return attempt(async () => {
		await loadChannels();
		byId('list').scrollTop = 0;
	});
}

function zap(channel) {
	return attempt(async () => {
		await api.zap(channel);
		showMessage(`${state.strings.zap_to}: ${channel.name}`);
		await loadStatus();
	});
}

function setTheme(theme) {
	document.documentElement.dataset.theme = theme;
	localStorage.setItem('owif.ui.theme', theme);
	for (const button of document.querySelectorAll('[data-theme-choice]')) {
		button.setAttribute('aria-pressed', button.dataset.themeChoice === theme);
	}
}

function translate() {
	const attributes = { text: 'textContent', title: 'title', placeholder: 'placeholder', label: 'ariaLabel' };
	for (const [name, property] of Object.entries(attributes)) {
		for (const element of document.querySelectorAll(`[data-${name}]`)) {
			element[property] = state.strings[element.dataset[name]] ?? '';
		}
	}
}

async function refresh() {
	if (!document.hidden && state.bouquet) {
		await attempt(() => Promise.all([loadChannels(), loadStatus()]));
	}
}

async function start() {
	setTheme(document.documentElement.dataset.theme);
	for (const button of document.querySelectorAll('[data-theme-choice]')) {
		button.addEventListener('click', () => setTheme(button.dataset.themeChoice));
	}
	byId('search').addEventListener('input', showChannels);
	document.addEventListener('visibilitychange', refresh);
	setInterval(refresh, REFRESH);

	[state.strings, state.bouquets] = await Promise.all([api.getStrings(), api.getBouquets()]);
	translate();
	showBouquets();
	const last = localStorage.getItem('owif.ui.bouquet');
	const first = state.bouquets.find((x) => x.ref === last) ?? state.bouquets[0];
	await Promise.all([first && openBouquet(first.ref), loadStatus()]);
}

attempt(start);
