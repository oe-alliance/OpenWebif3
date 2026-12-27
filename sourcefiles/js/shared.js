//******************************************************************************
//* shared.js: functions for the classic and the modern interface
//******************************************************************************
//* Copyright (C) 2011-2026 E2OpenPlugins
//*
//* No jQuery in this file, the modern interface does not load it.
//*
//* Each interface has its own version of these functions, they are used here:
//*   load_maincontent(url), load_scontent(url), load_reboot_dialog(html, title),
//*   closeModalDialog(), refreshSelect(select), getStatusInfo(), grabScreenshot(mode)
//* Classic also has initMovieSort() and showMovieSort(). webtv.js also needs askUser(),
//* enhanceSelect(), initSortMenu() and showSelect().
//*
//* Authors: jbleyel
//*			 skaman <sandro # skanetwork.com>
//* 		 meo
//* 		 Homey-GER
//* 		 Cimarast
//* 		 Schimmelreiter
//* 		 plnick
//*
//* License GPL V2
//* https://github.com/oe-alliance/OpenWebif/blob/main/LICENSE.txt
//*******************************************************************************

var theme='original',loadspinner = "<div id='spinner'><div class='fa fa-spinner fa-spin'></div></div>",mutestatus = 0,lastcontenturl = null,screenshotMode = 'all',MessageAnswerCounter=0,grabTimer = 0,at2add = null,_locations = [],_tags = [],current_ref=null,current_name=null,selectedfolder="",pipstatus=false,hasMargins=false;

function initJsTranslation(strings) {
	tstr_add_timer = strings.add_timer;
	tstr_cancel = strings.cancel;
	tstr_close = strings.close;
	tstr_del_timer = strings.delete_timer_question;
	tstr_del_autotimer = strings.at_delete_autotimer_question;
	tstr_del_recording = strings.delete_recording_question;
	tstr_ren_recording = strings.rename_recording_question;
	tstr_edit_recording = strings.edit_recording;
	tstr_done = strings.done;
	tstr_edit_timer = strings.edit_timer;
	tstr_hour = strings.hour;
	tstr_save = strings.save;
	tstr_minute = strings.minute;
	tstr_nothing_play = strings.nothing_play;
	tstr_now = strings.now;
	tstr_on = strings.on;
	tstr_reboot_box = strings.reboot_box;
	tstr_rec_status = strings.rec_status;
	tstr_restart_gui = strings.restart_gui;
	tstr_standby = strings.standby;
	tstr_start_after_end = strings.start_after_end;
	tstr_time = strings.time;
	tstr_zap_to = strings.zap_to;
	
	tstr_january = strings.month_01;
	tstr_february = strings.month_02;
	tstr_march = strings.month_03;
	tstr_april = strings.month_04;
	tstr_may = strings.month_05;
	tstr_june = strings.month_06;
	tstr_july = strings.month_07;
	tstr_august = strings.month_08;
	tstr_september = strings.month_09;
	tstr_october = strings.month_10;
	tstr_november = strings.month_11;
	tstr_december = strings.month_12;
	
	tstr_monday = strings.monday;
	tstr_tuesday = strings.tuesday;
	tstr_wednesday = strings.wednesday;
	tstr_thursday = strings.thursday;
	tstr_friday = strings.friday;
	tstr_saturday = strings.saturday;
	tstr_sunday = strings.sunday;
	
	tstr_mo = strings.mo;
	tstr_tu = strings.tu;
	tstr_we = strings.we;
	tstr_th = strings.th;
	tstr_fr = strings.fr;
	tstr_sa = strings.sa;
	tstr_su = strings.su;
	
	tstr_loading = strings.loading;
	tstr_stream = strings.stream;
	tstr_transcoded = strings.transcoded;
	
	tstr_send_message = strings.send_message;
	tstr_sent_wait = strings.sent_wait;
	tstr_epgsearch = strings.epgsearch;
	
	tstr_bqe_del_channel_question = strings.bqe_del_channel_question;
	tstr_bqe_del_bouquet_question = strings.bqe_del_bouquet_question;
	tstr_bqe_name_bouquet = strings.bqe_name_bouquet;
	tstr_bqe_name_marker = strings.bqe_name_marker;
	tstr_bqe_rename_bouquet = strings.bqe_rename_bouquet;
	tstr_bqe_rename_marker = strings.bqe_rename_marker;
	tstr_bqe_filename = strings.bqe_filename;
	tstr_bqe_restore_question = strings.bqe_restore_question;
	
	tstr_timer = strings.timer;
	tstr_timerlist = strings.timer_list;
	tstr_timerpreview = strings.timer_preview;
	tstr_timernewname = strings.timer_newname;
	
	tstr_open_in_new_window = strings.open_in_new_window;
	tstr_error_load_page = strings.tstr_error_load_page;
	tstr_timer_added = strings.tstr_timer_added;
	tstr_event_not_found = strings.tstr_event_not_found;
	
	tstr_channel = strings.channel;
	tstr_end = strings.begin;
	tstr_begin = strings.end;
	tstr_rename_recording = strings.rename_recording;

	tstr_save = strings.save;
	tstr_saving = strings.saving;

}

/* Helpers */

function byId(id) {
	return document.getElementById(id);
}

function setHtml(id, html) {
	let element = byId(id);
	if (element)
		element.innerHTML = html;
}

function isChecked(id) {
	let element = byId(id);
	return element !== null && element.checked;
}

function setVisible(id, visible) {
	let element = byId(id);
	if (!element)
		return;
	element.style.display = visible ? '' : 'none';
	if (visible && getComputedStyle(element).display === 'none') // Hidden by a CSS file.
		element.style.display = 'block';
}

function onReady(callback) {
	if (document.readyState === 'loading')
		document.addEventListener('DOMContentLoaded', callback);
	else
		callback();
}

// options: method, data, json, cache, sync, success(result), error(status text)
function sendRequest(url, options) {
	options = options || {};
	let method = options.method || 'GET';
	let data = options.data ? new URLSearchParams(options.data).toString() : '';
	if (method === 'GET') {
		if (options.cache === false)
			data += (data ? '&' : '') + '_=' + Date.now();
		if (data)
			url += (url.indexOf('?') === -1 ? '?' : '&') + data;
		data = null;
	}
	let request = new XMLHttpRequest();
	let done = false;
	let finish = function() {
		if (done)
			return;
		done = true;
		let result = request.responseText;
		let error = request.status >= 200 && request.status < 300 ? null : request.statusText || 'error';
		if (error === null && options.json) {
			try {
				result = JSON.parse(result);
			} catch (ex) {
				error = 'parsererror';
			}
		}
		if (error !== null) {
			if (options.error)
				options.error(error);
		} else if (options.success) {
			options.success(result);
		}
	};
	request.open(method, url, !options.sync);
	if (method !== 'GET')
		request.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded; charset=UTF-8');
	if (!options.sync)
		request.onloadend = finish;
	try {
		request.send(data);
	} catch (ex) { // The box is not reachable.
	}
	if (options.sync)
		finish();
	return request;
}

function webapi_execute(url, callback) {
	sendRequest(url, { cache: false, sync: true, success: function() {
		if (typeof callback !== 'undefined')
			callback();
	} });
	return false;
}

function webapi_execute_result(url, callback) {
	sendRequest(url, { cache: false, sync: true, json: true, success: function(result) {
		if (typeof callback !== 'undefined') {
			if (result)
				callback(result.result, result.message, result.conflicts);
			else
				callback(false, 'error');
		}
	} });
}

function webapi_execute_movie(url, callback) {
	sendRequest(url, { cache: false, sync: true, json: true, success: function(result) {
		if (result) {
			if (!result.result)
				alert(result.message);
			if (typeof callback !== 'undefined')
				callback(result.result);
		}
	} });
}

/* Power */

function wait_for_openwebif() {
	let restartCheck = window.setInterval(function() {
		webapi_execute('/api/statusinfo', function() {
			window.clearInterval(restartCheck);
			location.reload();
		});
	}, 2000);
}

function handle_power_state_dialog(new_power_state) {
	let timeout = 0;
	let sp = loadspinner.replace("'spinner'", "'spinner1'");
	closeModalDialog();
	if (new_power_state === 2 || new_power_state === 3) {
		load_reboot_dialog(sp, new_power_state === 2 ? tstr_reboot_box : tstr_restart_gui);
		wait_for_openwebif();
		timeout = 1000;
	}
	setTimeout(function() {
		webapi_execute('api/powerstate?newstate=' + new_power_state);
	}, timeout);
}

function toggleStandby(shift) {
	let sh = (shift) ? '&shift=1':'';
	webapi_execute('api/powerstate?newstate=0'+sh);
	setTimeout(getStatusInfo, 1500);
}

/* EPG in a new window */

function _epg_pop(url) {
	let width = window.innerWidth;
	let height = window.innerHeight;
	let left = (screen.width - width) / 2;
	let top = (screen.height - height) / 2 - 50;
	let win = window.open(url, 'popup_window_' + Date.now(), 'location=no,menubar=no,toolbar=no,scrollbars=yes,status=no,resizable=no,height=' + height + ',width=' + width + ',left=' + left + ',top=' + top);
	if (win)
		win.focus();
}

function open_epg_search_pop(spar,full) {
	_epg_pop("ajax/epgpop?sstr=" + encodeURIComponent(spar) + full);
}

function open_epg_pop(sRef) {
	_epg_pop('ajax/epgpop?sref=' + escape(sRef));
}

/* Zap and recordings */

function playRecording(sRef) {
	let sr = sRef.replace(/-/g,'%2D').replace(/_/g,'%5F').replace(/\//g,'%2F');
	// for debugging 
	console.debug(sr);
	webapi_execute('/api/zap?sRef=' + sr, function() {
		setHtml('osd', ' ');
		setHtml('osd_bottom', ' ');
	});
}

function zapChannel(sRef, sname) {
	webapi_execute('/api/zap?sRef=' + escape(sRef), function() {
		setHtml('osd', tstr_zap_to + ': ' + sname);
		setHtml('osd_bottom', ' ');
	});
}

// Sorts the list of recordings.
var MLHelper = {
	_movies: [],

	Load: function() {
		if (typeof initMovieSort === 'function')
			initMovieSort();
		this.ReadMovies();
	},

	SortMovies: function(idx) {
		let byTitle = function(a, b) {
			let x = a.title.toLowerCase();
			let y = b.title.toLowerCase();
			return x < y ? -1 : x > y ? 1 : 0;
		};
		let compare = {
			name: byTitle,
			named: function(a, b) { return byTitle(b, a); },
			date: function(a, b) { return a.start - b.start; },
			dated: function(a, b) { return b.start - a.start; }
		}[idx];
		let sorted = this._movies.slice();
		if (compare)
			sorted.sort(compare);

		let list = byId('movies');
		if (list) {
			list.innerHTML = '';
			sorted.forEach(function(movie) {
				list.appendChild(movie.html);
			});
		}
		if (typeof showMovieSort === 'function')
			showMovieSort();
		return sorted;
	},

	ChangeSort: function(nsort) {
		sendRequest('api/setmoviesort?nsort=' + nsort);
	},

	ReadMovies: function() {
		this._movies = Array.from(document.querySelectorAll('#movies > .tm_row')).map(function(row) {
			return { id: row.id, title: row.dataset.title || '', start: Number(row.dataset.start), html: row };
		});
	},

	SetMovies: function(mv) {
		this._movies = mv.slice();
	}
};

/* Messages */

function getMessageAnswer() {
	sendRequest('/api/messageanswer', { cache: false, json: true, success: function(result) {
		setHtml('messageSentResponse', result.message);
	} });
}

function countdowngetMessage() {
	MessageAnswerCounter--;
// TODO: the default answer is yes and for this case we stop the timeout two seconds before
// Bad Workaround but it works
	if(MessageAnswerCounter<3) { 
		getMessageAnswer();
		return;
	}
	setHtml('messageSentResponse', tstr_sent_wait + ' ' + MessageAnswerCounter);
	setTimeout(countdowngetMessage, 1000);
}

/* Remote control and screenshots */

function callScreenShot(){
	testPipStatus();
	if(GetLSValue('remotegrabscreen',true))
	{
		if (lastcontenturl == 'ajax/screenshot') {
			grabScreenshot(screenshotMode);
		} else {
			load_maincontent('ajax/screenshot');
		}
	}
}

function pressMenuRemote(code, shift) {
	
	let url = "/api/remotecontrol?" + ((shift) ? "type=long&" : "") + "command=" + code;
	webapi_execute(url);
	
	if (grabTimer > 0) {
		clearTimeout(grabTimer);
	}
	grabTimer = setTimeout(function() { callScreenShot(); }, (code > 1 && code < 12) ? 1500:1000);
}

function testPipStatus() {
	sendRequest('api/pipinfo', { cache: false, json: true, success: function(pipinfo) {
		if (pipinfo.pip != pipstatus) {
			pipstatus = pipinfo.pip;
			buttonsSwitcher(pipinfo.pip);
		}
	} });
}

// keyboard -> remote control while the screenshot screen is shown
var keyboardRemoteCodes = {
	'1': 2, '2': 3, '3': 4, '4': 5, '5': 6, '6': 7, '7': 8, '8': 9, '9': 10, '0': 11,
	'ArrowUp': 103, 'ArrowLeft': 105, 'ArrowRight': 106, 'ArrowDown': 108,
	'Escape': 174, 'Enter': 352, ' ': 139,
	'r': 398, 'g': 399, 'y': 400, 'b': 401
};

document.addEventListener('keydown', function(e) {
	if (e.ctrlKey || e.altKey || e.metaKey || !e.key || !byId('screenshotimage')) {
		return;
	}
	let code = keyboardRemoteCodes[e.key.length === 1 ? e.key.toLowerCase() : e.key];
	let el = document.activeElement;
	if (code === undefined || (el && (/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(el.tagName) || el.isContentEditable))) {
		return;
	}
	e.preventDefault();
	showKeyOverlay(code, keyboardRemoteLabels[code] || e.key, e.shiftKey);
	pressMenuRemote(code, e.shiftKey);
});

var keyboardRemoteLabels = {
	103: '\u25B2', 105: '\u25C0', 106: '\u25B6', 108: '\u25BC',
	174: 'Exit', 352: 'OK', 139: 'Menu',
	398: 'Red', 399: 'Green', 400: 'Yellow', 401: 'Blue'
};

var keyboardRemoteColors = {398: '#d9261c', 399: '#2e9e3a', 400: '#e0c200', 401: '#1a2cbd'};
var keyOverlayTimer = null;
function showKeyOverlay(code, label, long) {
	let overlay = byId('keyoverlay');
	if (!overlay) {
		overlay = document.createElement('div');
		overlay.id = 'keyoverlay';
		Object.assign(overlay.style, {
			position: 'fixed', left: '50%', bottom: '15%', transform: 'translateX(-50%)',
			padding: '12px 28px', borderRadius: '10px', fontSize: '32px', fontWeight: 'bold',
			color: '#fff', zIndex: 99999, pointerEvents: 'none'
		});
		document.body.appendChild(overlay);
	}
	overlay.style.background = keyboardRemoteColors[code] || 'rgba(0,0,0,0.75)';
	overlay.textContent = label + (long ? ' (long)' : '');
	overlay.style.transition = 'none';
	overlay.style.opacity = 1;
	clearTimeout(keyOverlayTimer);
	keyOverlayTimer = setTimeout(function() {
		overlay.style.transition = 'opacity 0.3s';
		overlay.style.opacity = 0;
	}, 600);
}

/* Settings */

function reloadConfigSection(section) {
	load_scontent('ajax/config?section=' + section);
}

function updateConfig(key, value, section) {
	sendRequest('/api/updateconfig?key=' + encodeURIComponent(key) + '&value=' + encodeURIComponent(value), { method: 'POST', success: function() {
		if (key == 'config.usage.setup_level') {
			let url = lastcontenturl;
			lastcontenturl = null; // Load it again.
			load_maincontent(url);
		} else {
			reloadConfigSection(section);
		}
	} });
}

function batchConfig(section, save) {
	let keys = Array.from(document.querySelectorAll('#configuration [id][data-config-type]')).map(function(element) {
		return element.id;
	});
	keys = Array.from(new Set(keys)).filter(Boolean);
	if (!keys.length) {
		return;
	}

	let button = byId(save ? 'btn_save' : 'btn_cancel');
	let setBusy = function(busy) {
		if (button) {
			button.disabled = busy;
			button.textContent = busy ? tstr_saving : save ? tstr_save : tstr_cancel;
		}
	};
	setBusy(true);

	sendRequest(save ? '/api/saveconfigbatch' : '/api/cancelconfigbatch', {
		method: 'POST',
		data: { keys: JSON.stringify(keys), section: section },
		json: true,
		success: function(response) {
			setBusy(false);
			if (response.result) {
				reloadConfigSection(section);
			} else {
				alert(response.message || 'Error saving configuration');
			}
		},
		error: function(textStatus) {
			setBusy(false);
			alert('Error communicating with server: ' + textStatus);
		}
	});
}

function cancelAllConfig(section) { batchConfig(section, false); }
function saveAllConfig(section) { batchConfig(section, true); }
function numberTextboxKeydownFilter(event) {
	if (event.keyCode == 46 || event.keyCode == 8 || event.keyCode == 9) {
		return;
	}
	if ((event.keyCode < 48 || event.keyCode > 57) && (event.keyCode < 96 || event.keyCode > 105)) {
		event.preventDefault();
	}
}

// Several checkboxes for the same setting, it is saved in the browser.
function syncCheckboxes(selector, key, defaultValue) {
	let boxes = document.querySelectorAll(selector);
	let setAll = function(checked) {
		boxes.forEach(function(box) {
			box.checked = checked;
		});
	};
	boxes.forEach(function(box) {
		box.addEventListener('click', function() {
			setAll(box.checked);
			SetLSValue(key, box.checked);
		});
	});
	setAll(GetLSValue(key, defaultValue));
}

onReady(function() {
	syncCheckboxes('.remotegrabscreen', 'remotegrabscreen', true);
	syncCheckboxes('input[name=epgsearchtype]', 'epgsearchtype', false);
	syncCheckboxes('input[name=epgsearchbouquetsonly]', 'epgsearchbouquetsonly', false);
	syncCheckboxes('input[name=themeMode]', 'themeMode', false);
});

/* Timer */

var current_serviceref;
var current_begin;
var current_end;
var timeredit_initialized = false;
var timeredit_begindestroy = false;
function isRadio(serviceref) {
	let ret = false;
	if (typeof serviceref !== 'undefined') {
		if (serviceref.length > 6) {
			ret = (serviceref.substring(0,6) == '1:0:2:') || (serviceref.substring(0,6) == '1:0:A:');
		}
	}
	return ret;
}

function unEscape(htmlStr) {
    htmlStr = htmlStr.replace(/&lt;/g , "<");	 
    htmlStr = htmlStr.replace(/&gt;/g , ">");     
    htmlStr = htmlStr.replace(/&quot;/g , "\"");  
    htmlStr = htmlStr.replace(/&#39;/g , "\'");   
    htmlStr = htmlStr.replace(/&amp;/g , "&");
    return htmlStr;
}

function htmlEscape(str) {
	return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function cleanupTimer() {
	webapi_execute("/api/timercleanup", function() { load_maincontent('/ajax/timers'); });
}

function loadLocations() {
	_locations = [];
	sendRequest('/api/getlocations', { json: true, success: function(loc) {
		if (loc.result)
			_locations = loc.locations;
	} });
}

function loadTags() {
	_tags = [];
	sendRequest('/api/gettags', { json: true, success: function(tag) {
		if (tag.result)
			_tags = tag.tags;
	} });
}

function checkVPS() {
	let enabled = isChecked('vpsplugin_enabled');
	setVisible('vpsplugin_safemode', enabled);
	setVisible('has_vpsplugin2', enabled);
}

function initTimerBQ(radio, callback) {
	GetAllServices(function(options) {
		let select = byId('bouquet_select');
		if (select) {
			select.innerHTML = options;
			if (current_ref)
				select.value = current_ref;
			refreshSelect(select);
		}
		if (typeof callback !== 'undefined')
			callback();
	}, radio);
}

function delTimerEvent(sRef, eventId) {
	sendRequest('/api/event?sRef=' + sRef + '&idev=' + eventId, { json: true, success: function(result) {
		if (typeof result !== 'undefined' && typeof result.event !== 'undefined') {
			// FIXME : this will not work if the timer is modified
			let begin = result.event.begin - 60 * result.event.recording_margin_before;
			let end = result.event.begin + result.event.duration + 60 * result.event.recording_margin_after;
			let t = decodeURIComponent(result.event.title);
			if (confirm(tstr_del_timer + ": " + t) === true) {
				webapi_execute("/api/timerdelete?sRef=" + sRef + "&begin=" + begin + "&end=" + end + "&eit=" + eventId, function() {
					document.querySelectorAll('.event[data-id="' + eventId + '"] .timer').forEach(function(element) {
						element.remove();
					});
				});
			}
		}
		else
			alert(tstr_event_not_found);
	} });
}

function toggleTimerStatus(sRef, begin, end) {
	sendRequest('/api/timertogglestatus', { json: true, data: { sRef: sRef, begin: begin, end: end }, success: function(result) {
		document.querySelectorAll('[id="img-' + begin + '-' + end + '"] > i').forEach(function(icon) {
			if (icon.dataset.ref == sRef) {
				icon.classList.remove('fa-square-o', 'fa-check-square-o');
				icon.classList.add(result.disabled ? 'fa-square-o' : 'fa-check-square-o');
			}
		});
	} });
}

// Marks the events of the EPG list that already have a timer.
function ShowTimers(timers) {
	if (!timers.length)
		return;
	document.querySelectorAll('.ETV tbody').forEach(function(element) {
		let parts = (element.dataset.id || '').split(';');
		if (parts.length != 3)
			return;
		let sref = parts[0];
		let begin = parseInt(parts[1]);
		let end = begin + ( parseInt(parts[2]) * 60 );
		timers.forEach(function(entry) {
			let b = parseInt(entry.begin);
			let e = parseInt(entry.end);
			// event end > timerbegin & event begin < timer end
			if (sref.indexOf(entry.sref) !== 0 || end <= b || begin >= e)
				return;
			let complete = begin >= b && end <= e;
			let addt = element.querySelector('.addtimer');
			let delt = element.querySelector('.deltimer');
			let pan = element.querySelector('.timerpanel');
			if (complete && addt)
				addt.style.display = 'none';
			if (complete && delt)
				delt.style.display = 'inline';
			if (pan)
				pan.style.backgroundColor = complete ? 'red' : 'yellow';
		});
	});
}

/* Streaming of a transcoding box */

function submitPortForm(form, values) {
	Object.keys(values).forEach(function(name) {
		form[name].value = values[name];
	});
	form.submit();
}

function jumper80(file) {
	submitPortForm(document.portFormTs, { file: file, device: 'etc' });
}

function jumper8003(file) {
	submitPortForm(document.portFormTs, { file: file, device: 'phone' });
}

function jumper8002(sref, sname) {
	submitPortForm(document.portForm, { ref: sref, name: sname, fname: sname, device: 'phone' });
}

function jumper8001(sref, sname) {
	submitPortForm(document.portForm, { ref: sref, name: sname, fname: sname, device: 'etc' });
}

/* Pages */

function directlink()
{
	// #myepg?epgmode=tv
	let hashParts = window.location.hash.match(/^#((.*?[^\?]*)(\?.*)*)/) || [null, '', ''];
	let page = hashParts[2]; // myepg
	let hash = hashParts[1]; // myepg?epgmode=tv
	let lnk = 'ajax/tv';
	
	switch (page)
	{
		case 'radio':
		case 'movies':
		case 'timer':
		case 'settings':
		case 'at':
		case 'bqe':
		case 'epgr':
		case 'myepg':
		case 'epgdialog':
		case 'timers':
		case 'satfinder':
		case 'boxinfo':
		case 'webtv':
		case 'about':
		case 'screenshot':
		case 'current':
			lnk = 'ajax/' + hash;
			break;
	}
	
	load_maincontent(lnk);
}

/* Localstorage */

function SetLSValue(t,val)
{
	if(typeof(Storage) !== "undefined") {
		localStorage.setItem(t,val);
	}
}

function GetLSValue(t,def)
{
	let ret = def;
	if(typeof(Storage) !== "undefined") {
		let value = localStorage.getItem(t);
		if (value !== undefined && value !== null)
		{
			if(value === "true")
				return true;
			else if(value === "false")
				return false;
			else
				ret = value;
		}
	}
	return ret;
}

/* All services */

// Calls callback(services of all bouquets as option tags, bouquets as option tags).
function FillAllServices(bqs, cuttitle, callback) {
	let options = "";
	let boptions = "";
	let refs = new Set();
	bqs.forEach(function(bouquet) {
		boptions += "<option value='" + encodeURIComponent(bouquet.servicereference) + "'>" + bouquet.servicename + "</option>";
		let items = "";
		(bouquet.subservices || []).forEach(function(service) {
			let ref = service.servicereference;
			if (refs.has(ref))
				return;
			refs.add(ref);
			let value = null;
			if (ref.startsWith("1:0:")) {
				let li = cuttitle ? ref.lastIndexOf("::") : 0;
				value = li > 0 ? ref.substring(0, li - 1) : ref;
			} else if (ref.startsWith("4097:")) {
				value = ref;
			} else if (ref.startsWith("1:134:1")) {
				value = encodeURIComponent(ref);
			}
			if (value !== null)
				items += "<option value='" + value + "'>" + service.servicename + "</option>";
		});
		if (items)
			options += "<optgroup label='" + bouquet.servicename + "'>" + items + "</optgroup>";
	});
	callback(options, boptions);
}

function GetAllServices(callback, radio) {
	if (typeof callback === 'undefined')
		return;

	let v = radio ? "gas-dater" : "gas-date";
	let vd = radio ? "gas-datar" : "gas-data";
	let date = new Date();
	date = date.getFullYear()+"-"+(date.getMonth()+1)+"-"+date.getDate();

	// load allservices only once a day
	if (GetLSValue(vd, '') === date) {
		let cache = GetLSValue(v, null);
		if (cache != null) {
			FillAllServices(JSON.parse(cache).services, false, callback);
			return;
		}
	}
	sendRequest('/api/getallservices?renameserviceforxmbc=1&exclude=lastscanned,vod,program' + (radio ? "&type=radio" : ""), { json: true, success: function(data) {
		SetLSValue(v, JSON.stringify(data));
		SetLSValue(vd, date);
		FillAllServices(data.services, false, callback);
	} });
}
