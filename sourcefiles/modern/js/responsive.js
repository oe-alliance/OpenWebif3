// The main script of the modern interface, without jQuery.
//
// Functions that classic needs too are in sourcefiles/js/shared.js. They are globals here:
// sendRequest(), webapi_execute(), checkVPS(), initTimerBQ(), isRadio(), unEscape(), _locations, _tags, ...

import { Modal } from 'bootstrap';
import Swal from 'sweetalert2';
import TomSelect from 'tom-select';
import autosize from 'autosize';

window.standby_status = -1;
window.timerFormInitiated = -1;

/* ---- small DOM helpers (replace jQuery .load()/.ajax() usage) ------------ */

// Loads a page into an element. "url #selector" takes only a part of it. innerHTML does not run
// the scripts of the page, so they are created again, one after the other.
async function loadInto(target, url, callback) {
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) return;

  const id = (el.loadId ?? 0) + 1;
  el.loadId = id;
  const [path, selector] = url.split(/\s+/, 2);
  let html = '';
  try {
    const response = await fetch(path);
    html = await response.text();
  } catch (ex) {
    console.error(ex);
    return;
  }
  if (el.loadId !== id) return; // Another page was requested in the meantime.

  if (selector) {
    const temp = document.createElement('div');
    temp.innerHTML = html;
    const frag = temp.querySelector(selector);
    el.innerHTML = frag ? frag.innerHTML : '';
  } else {
    el.innerHTML = html;
  }

  for (const oldScript of el.querySelectorAll('script')) {
    if (!oldScript.isConnected) return;
    const newScript = document.createElement('script');
    Array.from(oldScript.attributes).forEach((attr) => newScript.setAttribute(attr.name, attr.value));
    newScript.textContent = oldScript.textContent;
    const loaded = newScript.src && new Promise((resolve) => { newScript.onload = newScript.onerror = resolve; });
    oldScript.replaceWith(newScript);
    if (loaded) await loaded;
  }

  if (typeof callback === 'function') callback();
}

function dateToLocalInputValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function initBouquetSelect() {
  const el = document.getElementById('bouquet_select');
  if (!el || el.tomselect) return;
  new TomSelect(el, { plugins: ['dropdown_input'], maxOptions: null });
}

function updateBouquetSelect(value, optionLabel) {
  const control = tomSelectFor('bouquet_select');
  if (!control) return;
  if (optionLabel !== undefined && !control.options[value]) control.addOption({ value, text: optionLabel });
  if (control.options[value]) control.setValue(value, true);
  else control.clear(true);
}

// Some fields of a running timer cannot be changed.
function lockTimerFields(locked) {
  for (const id of ['timerbegin', 'timername']) {
    const el = document.getElementById(id);
    el?.classList.toggle('ui-state-disabled', locked);
    if (el) el.readOnly = locked;
  }
  for (const id of ['dirname', 'bouquet_select']) {
    if (locked) tomSelectFor(id)?.disable();
    else tomSelectFor(id)?.enable();
  }
}

/* ---- versions of the functions that shared.js and webtv.js need ------------- */

function refreshSelect(select) {
  const control = select.tomselect;
  if (!control) return;
  const values = [...select.options].map((option) => option.value);
  control.sync(); // Moves the selected option to the end.
  values.forEach((value, index) => {
    if (control.options[value]) control.options[value].$order = index + 1;
  });
}

function enhanceSelect(select, width, onChange) {
  if (!select.tomselect) {
    new TomSelect(select, { plugins: ['dropdown_input'], maxOptions: null });
    Object.assign(select.tomselect.wrapper.style, { display: 'inline-block', width: `${width}px`, maxWidth: '80vw', textAlign: 'left' });
  }
  select.addEventListener('change', onChange);
}

function showSelect(select, visible) {
  (select.tomselect?.wrapper ?? select).style.display = visible ? 'inline-block' : 'none';
}

function initSortMenu(select, onChange) {
  select.addEventListener('change', () => onChange(select.value));
}

function askUser(title, text, yes, no, onYes, onNo) {
  Swal.fire({
    title,
    text,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#DD6B55',
    confirmButtonText: yes,
    cancelButtonText: no,
  }).then((result) => {
    if (result.isConfirmed) onYes();
    else onNo?.();
  });
}

// The dialogs of Bootstrap are closed by their buttons.
function closeModalDialog() {}

function load_scontent(url) {
  loadInto('#scontent', url, () => {
    const main = document.querySelector('#scontent #content_main');
    if (main) main.id = 'content_main1';
  });
}

function tomSelectFor(id) {
  return document.getElementById(id)?.tomselect;
}

/* ---- init ------------------------------------------------------------------ */

document.addEventListener('DOMContentLoaded', () => {
  SetSpinner();
  loadLocations();
  loadTags();
  document.getElementById('timereditmodal')?.appendChild(document.getElementById('editTimerForm'));

  if (!window.timeredit_initialized) {
    loadInto('#editTimerForm', 'ajax/edittimer');
  }

  const navbarCollapse = document.getElementById('navbar-collapse');
  navbarCollapse?.addEventListener('show.bs.modal', () => {
    navbarCollapse.removeAttribute('style');
  });
  navbarCollapse?.addEventListener('hide.bs.modal', () => {
    navbarCollapse.setAttribute('style', 'width:100%');
  });

  const timerModalEl = document.getElementById('TimerModal');
  timerModalEl?.addEventListener('show.bs.modal', (e) => {
    if (timerModalEl.classList.contains('show')) return;

    if (window.timerFormInitiated !== 1) {
      initTimerEditForm();
    }

    let epgEvent;
    try {
      const dataAttr = 'metadata';
      const meta = e.relatedTarget?.closest(`[data-${dataAttr}]`);
      epgEvent = {};
      if (meta != null) {
        epgEvent = JSON.parse(meta.dataset[dataAttr]);
      } else {
        epgEvent.sref = e.relatedTarget?.dataset.ref;
        epgEvent.id = e.relatedTarget?.dataset.evid;
      }
    } catch (ex) {
      console.log(ex);
      epgEvent = {};
    }

    if (!!epgEvent.sref && !!epgEvent.id) {
      addTimerEvent(epgEvent.sref, epgEvent.id);
    } else if (!!epgEvent.sref && !!epgEvent.begin && !!epgEvent.end) {
      editTimer(epgEvent.sref, epgEvent.begin, epgEvent.end);
    } else {
      addTimer();
    }
  });

  autosize(document.querySelectorAll('textarea.auto-growth'));

  Tools.epgsearch.activate();
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.keyCode === 70 || e.keyCode === 69)) {
      e.preventDefault();
      Tools.epgsearch.showSearchBar();
    }
  });

  WebConfig();

  initRemoteButtons();
  document.getElementById('PowerModal')?.addEventListener('show.bs.modal', loadMultiBootSlots);

  getStatusInfo();
  setInterval(() => getStatusInfo(), 3000);

  directlink();
});

function initJsTranslationAddon(strings) {
  Object.assign(window, {
    tstr_timer: strings.timer,
    tstr_loading: strings.loading,
    tstr_add_timer: strings.add_timer,
    tstr_cancel: strings.cancel,
    tstr_close: strings.close,
    tstr_rename: strings.rename,
    tstr_prompt_save_changes: strings.prompt_save_changes,
    tstr_oops: strings.oops,
    tstr_weekday: strings.at_filter_weekday,
    tstr_weekend: strings.at_filter_weekend,
    tstr_at_del: strings.at_del,
    tstr_at_filter_title: strings.at_filter_title,
    tstr_at_filter_short_desc: strings.at_filter_short_desc,
    tstr_at_filter_desc: strings.at_filter_desc,
    tstr_at_filter_day: strings.at_filter_day,
    tstr_at_filter_include: strings.at_filter_include,
    tstr_at_filter_exclude: strings.at_filter_exclude,
    tstrings_no_cancel: strings.no_cancel,
    tstrings_yes_delete: strings.yes_delete,
    tstrings_yes: strings.yes,
    tstrings_deleted: strings.deleted,
    tstrings_cancelled: strings.cancelled,
    tstrings_need_input: strings.need_input,
    tstrings_install_package: strings.install_package,
    tstrings_remove_package: strings.remove_package,
    tstrings_update_package: strings.update_package,
    tstrings_upload_package: strings.upload_package,
    tstrings_upload_error: strings.upload_error,
    tstr_bqe_add_url: strings.bqe_add_url,
    tstr_bqe_name_url: strings.bqe_name_url,
  });
}

function toggleFullRemote() {
  document.getElementById('symbolRemoteView')?.classList.toggle('d-none');
  document.getElementById('fullRemoteView')?.classList.toggle('d-none');
}

function SetSpinner() {
  window.loadspinner = `
    <div class='page-loader-wrapper'>
      <div class='loader'>
        <div class='preloader'>
          <div class='spinner-layer pl--skinned'>
            <div class='circle-clipper left'>
              <div class='circle'></div>
            </div>
            <div class='circle-clipper right'>
              <div class='circle'></div>
            </div>
          </div>
        </div>
        <p>${window.tstr_loading}...</p>
      </div>
    </div>`;
}

function listTimers() {
  const el = document.getElementById('timerdlgcont');
  if (el) el.innerHTML = window.loadspinner;
  loadInto('#timerdlgcont', 'ajax/timers #timers');
}

function set_epg_modal_content(data) {
  loadInto('#editTimerForm', 'ajax/edittimer');
  const temp = document.createElement('div');
  temp.innerHTML = data;
  const epgcards = temp.querySelector('#epgcards');
  const target = document.getElementById('epgmodalcontent');
  if (target) target.innerHTML = epgcards ? epgcards.innerHTML : '';
}

async function open_epg_dialog(sRef, Name) {
  const el = document.getElementById('epgmodalcontent');
  if (el) el.innerHTML = window.loadspinner;
  const url = 'ajax/epgdialog?sref=' + encodeURIComponent(sRef);
  const response = await fetch(url);
  set_epg_modal_content(await response.text());
}

async function open_epg_similar_dialog(sRef, eventId) {
  const el = document.getElementById('epgmodalcontent');
  if (el) el.innerHTML = window.loadspinner;
  const url = 'ajax/epgdialog?sref=' + encodeURIComponent(sRef) + '&eventid=' + eventId;
  const response = await fetch(url);
  set_epg_modal_content(await response.text());
}

function load_channelsepg(url) {
  loadInto('#channel_epg_container', url);
  return false;
}

function load_subcontent(url) {
  document.querySelectorAll('[id^=sub_content_container]').forEach((el) => loadInto(el, url));
  return false;
}

function loadtvcontent(url) {
  document.querySelectorAll('[id^=tvcontent]').forEach((el) => loadInto(el, url));
  return false;
}

function load_maincontent(url) {
  if (window.lastcontenturl !== url || url.indexOf('screenshot') > -1 || url.indexOf('boxinfo') > -1) {
    loadInto('#content_container', url);
    window.lastcontenturl = url;
  }
  return false;
}

function load_maincontent_spin(url) {
  if (window.lastcontenturl !== url) load_maincontent_spin_force(url);
  return false;
}

function load_tvcontent(url) {
  loadInto('#tvcontent', url);
  return false;
}

function load_tvcontent_spin(url) {
  setHtml('tvcontent', window.loadspinner);
  return load_tvcontent(url);
}

// The buttons of the TV and the radio page.
function InitBouquets(tv) {
  const mode = tv === true ? '' : '?stype=radio';
  ['bouquets', 'providers', 'satellites', 'channels'].forEach((page, index) => {
    document.getElementById(`btn${index + 1}`)?.addEventListener('click', () => load_tvcontent_spin(`ajax/${page}${mode}`));
  });
  load_tvcontent(`ajax/bouquets${mode}`);
}

function load_maincontent_spin_force(url) {
  const container = document.getElementById('content_container');
  if (container) container.innerHTML = `<div id="content_main" style="min-height: 500px;">${window.loadspinner}</div>`;
  loadInto('#content_container', url);
  window.lastcontenturl = url;
  return false;
}

const SSHelper = (function () {
  let self;
  let screenshotInterval = false;

  return {
    ssr_i: 30,
    ssr_hd: true,

    setup() {
      self = this;
      clearInterval(screenshotInterval);
      self.ssr_i = parseInt(document.getElementById('ssr_i')?.value, 10);
      self.ssr_hd = document.getElementById('ssr_hd')?.checked ?? true;

      document.getElementById('dropdown')?.addEventListener('click', () => testPipStatus());
      document.getElementById('screenshotbutton0')?.addEventListener('click', () => { testPipStatus(); grabScreenshot('all'); });
      document.getElementById('screenshotbutton1')?.addEventListener('click', () => { testPipStatus(); grabScreenshot('video'); });
      document.getElementById('screenshotbutton2')?.addEventListener('click', () => { testPipStatus(); grabScreenshot('osd'); });
      document.getElementById('screenshotbutton3')?.addEventListener('click', () => { testPipStatus(); grabScreenshot('pip'); });
      document.getElementById('screenshotbutton4')?.addEventListener('click', () => { testPipStatus(); grabScreenshot('lcd'); });
      document.querySelectorAll('button').forEach((btn) => btn.addEventListener('click', () => testPipStatus()));

      const ssrIEl = document.getElementById('ssr_i');
      if (ssrIEl) ssrIEl.value = self.ssr_i;
      document.getElementById('screenshotspinner')?.classList.add(GetLSValue('spinner', 'fa-spinner'));

      document.getElementById('ssr_hd')?.addEventListener('change', function () {
        testPipStatus();
        self.ssr_hd = this.checked;
        webapi_execute('/api/setwebconfig?screenshot_high_resolution=' + (self.ssr_hd ? 'true' : 'false'));
        grabScreenshot('auto');
      });

      document.getElementById('ssr_i')?.addEventListener('change', function () {
        testPipStatus();
        const t = this.value;
        webapi_execute('/api/setwebconfig?screenshot_refresh_time=' + t);
        self.ssr_i = parseInt(t, 10);
        if (document.getElementById('ssr_s')?.checked) {
          clearInterval(screenshotInterval);
          self.setSInterval();
        }
      });

      document.getElementById('ssr_s')?.addEventListener('change', function () {
        testPipStatus();
        const v = this.checked;
        if (v) {
          self.setSInterval();
        } else {
          clearInterval(screenshotInterval);
        }
        webapi_execute('/api/setwebconfig?screenshot_refresh_auto=' + (v ? 'true' : 'false'));
      });

      window.screenshotMode = 'all'; // reset on page reload
      grabScreenshot(window.screenshotMode);

      if (document.getElementById('ssr_s')?.checked) {
        self.setSInterval();
      }
    },

    setSInterval() {
      screenshotInterval = setInterval(() => { testPipStatus(); grabScreenshot('auto'); }, (self.ssr_i + 1) * 1000);
    },
  };
})();

function load_reboot_dialog(data, title) {
  const sp = window.loadspinner.replace(`<p>${window.tstr_loading}...</p>`, `<p>${window.tstr_loading}...</p><p>${title}</p>`);
  const el = document.getElementById('responsivespinner');
  if (el) el.innerHTML = sp;
}

// The slots of a multiboot box in the power dialog.
function loadMultiBootSlots() {
  sendRequest('multiboot/get', { json: true, success: (result) => {
    if (!result?.multiboot || !result.slots?.length) return;
    const container = document.getElementById('multiBoot_list_responsive');
    container.replaceChildren(...result.slots.map((slot) => {
      const column = document.createElement('div');
      column.className = 'col-6 m-t-10';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn waves-effect responsivebtn responsivebtnpower btn--skinned';
      button.style.width = '100%';
      const label = document.createElement('h6');
      Object.assign(label.style, { margin: 0, fontSize: '12px' });
      label.textContent = `${slot.label}:${slot.imagename}`;
      button.appendChild(label);
      if (slot.current) {
        Object.assign(button.style, { opacity: 0.6, fontWeight: 'bold' });
        button.disabled = true;
      } else {
        button.addEventListener('click', () => startMultiBootSlot(slot.slot, slot.bootCode));
      }
      column.appendChild(button);
      return column;
    }));
    document.getElementById('multiBoot_container_responsive').style.display = 'block';
  } });
}

function startMultiBootSlot(slot, bootCode) {
  Modal.getOrCreateInstance(document.getElementById('PowerModal')).hide();
  load_reboot_dialog(window.loadspinner, tstr_reboot_box);
  wait_for_openwebif();
  setTimeout(() => {
    webapi_execute(`multiboot/set?slot=${encodeURIComponent(slot)}&bootcode=${encodeURIComponent(bootCode)}`);
  }, 1000);
}

function initRemoteButtons() {
  document.querySelectorAll('.remote__button').forEach((button) => button.addEventListener('click', (event) => {
    const code = button.dataset.code;
    if (code === undefined) return;
    if (code === '1000') toggleMute();
    else if (code === '1001') toggleStandby(event.shiftKey);
    else pressMenuRemote(code, event.shiftKey);
  }));
}

function toggleLeftSideBar() {
  const body = document.body;
  const height = body.offsetHeight;
  const maincontent = document.getElementById('fullmaincontent');

  if (body.classList.contains('ls-closed-manual')) {
    maincontent?.classList.add('content');
    maincontent?.classList.remove('contentfull');
    body.classList.remove('ls-closed-manual');
    const epgcard = document.getElementById('epgcard');
    const leftsidemenu = document.getElementById('leftsidemenu');
    if (epgcard && leftsidemenu) epgcard.style.height = (leftsidemenu.offsetHeight - 30) + 'px';
    document.getElementById('topmenuheader')?.style.removeProperty('display');
    document.getElementById('mainfooter')?.style.removeProperty('display');
    const toggleBtn = document.getElementById('togglefullscreen');
    if (toggleBtn) toggleBtn.innerHTML = 'fullscreen';
    setTimeout(() => load_tvcontent('ajax/multiepg?epgmode=tv'), 500);
  } else {
    body.classList.add('ls-closed-manual');
    maincontent?.classList.remove('content');
    maincontent?.classList.add('contentfull');
    const epgcard = document.getElementById('epgcard');
    if (epgcard) epgcard.style.height = height + 'px';
    const topmenuheader = document.getElementById('topmenuheader');
    const mainfooter = document.getElementById('mainfooter');
    if (topmenuheader) topmenuheader.style.display = 'none';
    if (mainfooter) mainfooter.style.display = 'none';
    const toggleBtn = document.getElementById('togglefullscreen');
    if (toggleBtn) toggleBtn.innerHTML = 'fullscreen_exit';
    setTimeout(() => load_tvcontent('ajax/multiepg?epgmode=tv'), 500);
  }
}

function grabScreenshot(mode) {
  const img = document.getElementById('screenshotimage');
  img?.addEventListener('load', () => {
    const spinner = document.getElementById('responsivespinnerscreenshot');
    if (spinner) spinner.style.display = 'none';
  }, { once: true });

  if (mode !== 'auto') {
    window.screenshotMode = mode;
  } else {
    mode = window.screenshotMode;
  }
  const timestamp = new Date().getTime();
  if (img) {
    img.src = SSHelper.ssr_hd
      ? `/grab?format=jpg&mode=${mode}&t=${timestamp}`
      : `/grab?format=jpg&r=720&mode=${mode}&t=${timestamp}`;
    img.setAttribute('style', 'max-height:60vh;');
    img.setAttribute('class', mode === 'lcd' ? 'img-fluid d-block mx-auto' : 'img-fluid d-block mx-auto rounded');
  }
}

window.getStatusInfo = function () {
  // redefine classic version of same function
  const osdConn = document.getElementById('osd__connection');
  if (osdConn) osdConn.style.display = navigator.onLine ? 'none' : '';

  navigator.onLine && owif.api.getStatusInfo().then(function (statusinfo) {
    let responsive_mute_status = '';
    if (statusinfo['muted'] == true) {
      window.mutestatus = 1;
      responsive_mute_status = "<a href='#' onclick='toggleMute(); return false;'><i class='material-icons'>volume_off</i></a>";
    } else {
      window.mutestatus = 0;
      responsive_mute_status = "<a href='#' onclick='toggleMute(); return false;'><i class='material-icons'>volume_up</i></a>";
    }
    const muteEl = document.getElementById('responsive_mute_status');
    if (muteEl) muteEl.innerHTML = responsive_mute_status;

    setOSD(statusinfo);

    const activeRecordings = document.getElementById('osd__active-recordings');
    if (statusinfo['isRecording'] == 'true') {
      const rec_array = statusinfo['Recording_list'].split('\n');
      let recordingCount = 0;
      let tmp = '';
      rec_array.forEach((rec) => {
        if (rec !== '') {
          recordingCount += 1;
          tmp += `<li> <a href='/#timers' onclick='load_maincontent("ajax/timers");' data-bs-dismiss='modal'>${rec}</a></li><hr />`;
        }
      });
      const recModal = document.getElementById('recmodalcontent');
      if (recModal) recModal.innerHTML = tmp;
      const countEl = activeRecordings?.querySelector('.label-count');
      if (countEl) {
        countEl.textContent = recordingCount;
        countEl.parentElement.style.display = '';
      }
    } else if (activeRecordings) {
      activeRecordings.style.display = 'none';
    }

    const activeStreams = document.getElementById('osd__active-streams');
    if (statusinfo['isStreaming'] == 'true') {
      const stream_array = statusinfo['Streaming_list'].split('\n');
      let streamCount = 0;
      let tmp = '';
      stream_array.forEach((stream) => {
        if (stream !== '') {
          streamCount += 1;
          tmp += `<li>${stream}</li><hr/>`;
        }
      });
      const streamModal = document.getElementById('streammodalcontent');
      if (streamModal) streamModal.innerHTML = tmp;
      const countEl = activeStreams?.querySelector('.label-count');
      if (countEl) {
        countEl.textContent = streamCount;
        countEl.parentElement.style.display = '';
      }
    } else if (activeStreams) {
      activeStreams.style.display = 'none';
    }

    document.body.classList.toggle('standby-mode', statusinfo['inStandby'] === 'true');
  });
};

function setOSD(statusinfo) {
  const sref = (window.current_ref = statusinfo['currservice_serviceref']);
  const station = (window.current_name = statusinfo['currservice_station']);
  let streamtitle = `${tstr_stream}: ${station}'><i class='material-icons'>ondemand_video</i></a>`;
  const streamtitletrans = `${tstr_stream} (${tstr_transcoded}): ${station}'><i class='material-icons'>phone_android</i></a>`;
  let responsive_osd_transcoding = '';
  let responsive_osd_stream = '';
  let responsive_osd_current = '';
  const responsive_osd_cur_event = '';

  if (station) {
    if (sref.startsWith('1:0:') || sref.startsWith('1:134:') || sref.startsWith('4097:0:') || sref.startsWith('5002:0:')) {
      setHtml('osd__current-event__name', statusinfo['currservice_name']);
      if (!sref.startsWith('1:0:0')) {
        setHtml('osd__current-event__time__start', statusinfo['currservice_begin'] || '');
        setHtml('osd__current-event__time__end', statusinfo['currservice_end'] || '');
        setHtml('osd__current-service', station);
        const epgEl = document.getElementById('osd__current-event__epg');
        if (epgEl) epgEl.onclick = () => open_epg_dialog(sref, station);
        const eventEl = document.getElementById('osd__current-event');
        if (eventEl) eventEl.onclick = () => loadeventepg(statusinfo['currservice_id'], sref, '/images/default_picon.png');
      } else {
        setHtml('osd__current-service', '[ Movies ]');
      }
      if (statusinfo['transcoding'] && (sref.startsWith('1:0:1') || sref.startsWith('1:134:1'))) {
        responsive_osd_transcoding = `<a href='#' onclick="jumper8002('${sref}', '${station}')"; title='${streamtitletrans}`;
      }
    }
    if (sref.startsWith('1:0:0') || sref.startsWith('4097:0:')) {
      if (statusinfo['currservice_filename'] === '') {
        streamtitle = `${tstr_stream}: ${station}'>${station}</a>`;
        responsive_osd_stream = `<a href='#' title='${streamtitle}`;
      } else {
        const fn = statusinfo['currservice_filename'].replaceAll("'", '%27').replaceAll('"', '%22');
        streamtitle = `${tstr_stream}: ${station}'><i class='material-icons'>movie</i></a>`;
        responsive_osd_stream = `<a href='/web/ts.m3u?file=${fn}' target='_blank' title='${streamtitle}`;
        responsive_osd_current = `<a href='/#movies' onclick='load_maincontent("ajax/movies");'><b>${station}&nbsp;&nbsp;</b></a>`;
        if (statusinfo['transcoding']) {
          responsive_osd_transcoding = `<a href='#' onclick="jumper8003('${fn}')"; title='${streamtitletrans}`;
        }
      }
    }
  }

  document.getElementById('osd__current-event__stream')?.setAttribute('href', `/web/stream.m3u?ref=${sref}&name=${encodeURIComponent(station)}`);
  const volume = statusinfo['volume'];
  const volSlider = document.getElementById('volume-slider');
  if (volSlider) volSlider.value = volume;
  const volOsd = document.getElementById('osd__current-volume');
  if (volOsd) volOsd.value = volume;
  setHtml('responsive_osd_transcoding', responsive_osd_transcoding);
  setHtml('responsive_osd_stream', responsive_osd_stream);
  setHtml('responsive_osd_current', responsive_osd_current);
  setHtml('responsive_osd_cur_event', responsive_osd_cur_event);
  // highlight current channel in now/next view
  try {
    document.querySelectorAll('.channel-list__channel').forEach((el) => el.classList.remove('channel--active'));
    document.getElementById('sref-' + sref.replace(/:/g, '_'))?.classList.add('channel--active');
  } catch (e) { /* ignore */ }
}

function setHtml(id, html) {
  const el = document.getElementById(id);
  if (el) el.innerHTML = html;
}

function loadeventepg(id, ref, picon) {
  window.channelpicon = typeof picon !== 'undefined' ? picon : null;
  const url = 'ajax/event?idev=' + id + '&sref=' + encodeURIComponent(ref);
  loadInto('#eventdescriptionII', url);
}

function loadtimeredit(id, ref) {
  const url = 'ajax/event?idev=' + id + '&sref=' + encodeURIComponent(ref);
  loadInto('#eventdescriptionII', url);
}

function initTimerEdit(radio, callback) {
  const bottomhalf = function () {
    const dirname = document.getElementById('dirname');
    const dirnameTs = tomSelectFor('dirname');
    if (dirnameTs) {
      dirnameTs.clearOptions();
      dirnameTs.addOption({ value: 'None', text: 'Default' });
      Object.values(_locations || {}).forEach((loc) => dirnameTs.addOption({ value: loc, text: loc }));
      dirnameTs.refreshOptions(false);
    } else if (dirname) {
      dirname.innerHTML = '';
      dirname.appendChild(new Option('Default', 'None'));
      Object.values(_locations || {}).forEach((loc) => dirname.appendChild(new Option(loc, loc)));
    }

    const tagsContainer = document.getElementById('tagsnew');
    if (tagsContainer) {
      tagsContainer.innerHTML = '';
      Object.values(_tags || {}).forEach((tag) => {
        tagsContainer.insertAdjacentHTML('beforeend', `<input type='checkbox' name='${tag}' value='${tag}' id='tag_${tag}'/><label for='tag_${tag}'>${tag}</label>`);
      });
    }

    window.timeredit_initialized = true;
    callback();
  };

  initTimerBQ(radio, bottomhalf);
}

function initTimerEditBegin() {
  const beginEl = document.getElementById('timerbegin');
  const endEl = document.getElementById('timerend');

  beginEl?.addEventListener('change', () => {
    if (endEl.value && new Date(beginEl.value) > new Date(endEl.value)) {
      showErrorMain(tstr_start_after_end);
    }
  });
}

function TimerConflict(conflicts, sRef, eventId, justplay) {
  let SplitText = '';
  conflicts.sort((a, b) => a.begin - b.begin);
  conflicts.forEach((entry) => {
    SplitText += `<div class='row clearfix conflicting-timer'><div class='col-12'>
      <div class='card'>
        <div class='header' style='padding: 10px 20px;'>
          <div class='row clearfix'>
            <div class='col-12'>
              <h2>
                <span role='button'>
                  <a href='javascript:void(0);' onclick='toggleTimerStatus("${entry.serviceref}", "${entry.begin}", "${entry.end}"); this.closest(".conflicting-timer").classList.add("fade");' class="link--skinned" title='Disable Timer'>
                    <i class='material-icons material-icons-centered material-icons-mg-right'>alarm_off</i>
                  </a>
                </span>
                ${entry.name}
                <span style='opacity: 0.4;'> - ${entry.servicename}</span>
              </h2>
            </div>
          </div>
        </div>
        <div class='body'>
          <div class='row clearfix'>
            <div class='col-12' style='margin: 10px 0 0;'>
              <p>${entry.realbegin} - ${entry.realend}</p>
            </div>
          </div>
        </div>
      </div>
    </div></div>`;
  });

  document.querySelectorAll('.modal.show').forEach((el) => Modal.getOrCreateInstance(el).hide());
  const conflictContent = document.getElementById('timerconflictmodal');
  if (conflictContent) conflictContent.innerHTML = SplitText;
  const conflictModalEl = document.getElementById('TimerConflictModal');
  if (conflictModalEl) Modal.getOrCreateInstance(conflictModalEl).show();
}

function cbAddTimerEvent(state) {
  if (state.state) {
    document.querySelectorAll(`.event[data-id="${state.eventId}"][data-ref="${state.sRef}"] .timer`).forEach((el) => el.remove());
    document.querySelectorAll(`.event[data-id="${state.eventId}"][data-ref="${state.sRef}"] div:first-child`).forEach((el) => {
      el.insertAdjacentHTML('beforeend', `<div class="timer">${tstr_timer}</div>`);
    });
    showErrorMain(tstr_timer_added, true);
  }
}

function addTimerEvent(sRef, eventId, justplay, callback) {
  let url = '/api/timeraddbyeventid?sRef=' + sRef + '&eventid=' + eventId;
  if (justplay) url += '&eit=0&disabled=0&justplay=1&afterevent=3';

  webapi_execute_result(url, function (state, txt, conflicts) {
    if (!state && conflicts) {
      TimerConflict(conflicts, sRef, eventId, justplay);
    } else if (typeof callback !== 'undefined') {
      callback({ sRef, eventId, justplay, state, txt });
    } else {
      showErrorMain(state ? tstr_timer_added : txt, true);
    }
  });
}

function addTimer(evt, chsref, chname, top) {
  window.current_serviceref = '';
  window.current_begin = -1;
  window.current_end = -1;
  window.servicename = '';

  let begin = -1;
  let end = -1;
  let serviceref = '';
  let title = '';
  let desc = '';
  let margin_before = 0;
  let margin_after = 0;

  let radio = isRadio(chsref);

  if (typeof evt !== 'undefined' && evt != '') {
    begin = evt.begin;
    end = evt.begin + evt.duration;
    serviceref = evt.sref;
    window.servicename = evt.channel;
    title = unEscape(evt.title);
    desc = unEscape(evt.shortdesc);
    margin_before = evt.recording_margin_before;
    margin_after = evt.recording_margin_after;
    radio = isRadio(serviceref);
  }

  const lch = document.querySelectorAll('#bouquet_select > optgroup').length;

  const cbtv = document.getElementById('cbtv');
  const cbradio = document.getElementById('cbradio');
  if (cbtv) cbtv.checked = !radio;
  if (cbradio) cbradio.checked = radio;

  const bottomhalf = function () {
    if (typeof chsref !== 'undefined' && typeof chname !== 'undefined') {
      serviceref = chsref;
      title = chname;
      updateBouquetSelect(chsref, chname);
    }

    setValue('timername', title);
    setValue('description', desc);
    setValue('dirname', 'None');
    setChecked('enabled', true);
    setChecked('allow_duplicate', true);
    setChecked('justplay', false);
    setValue('afterevent', 3);

    for (let i = 0; i < 7; i++) {
      setChecked('day' + i, false);
    }

    document.querySelectorAll('#tagsnew > input').forEach((el) => { el.checked = false; });

    const begindate = begin !== -1 ? new Date((Math.round(begin) - margin_before * 60) * 1000) : new Date();
    const beginEl = document.getElementById('timerbegin');
    if (beginEl) beginEl.value = dateToLocalInputValue(begindate);
    const enddate = end !== -1 ? new Date((Math.round(end) + margin_after * 60) * 1000) : new Date(begindate.getTime() + 60 * 60 * 1000);
    const endEl = document.getElementById('timerend');
    if (endEl) endEl.value = dateToLocalInputValue(enddate);

    updateBouquetSelect(serviceref);

    window.timeredit_begindestroy = false;
    lockTimerFields(false);
    setTimerEditFormTitle(tstr_add_timer);
  };

  if (!window.timeredit_initialized || lch < 2) {
    initTimerEdit(radio, bottomhalf);
  } else {
    const _chsref = document.querySelector('#bouquet_select option:last-child')?.value;
    if (radio != isRadio(_chsref)) {
      initTimerEdit(radio, bottomhalf);
    } else {
      bottomhalf();
    }
  }
}

function setValue(id, value) {
  const el = document.getElementById(id);
  if (!el) return;
  if (el.tomselect) el.tomselect.setValue(String(value), true);
  else el.value = value;
}

function setChecked(id, checked) {
  const el = document.getElementById(id);
  if (el) el.checked = checked;
}

async function editTimer(serviceref, begin, end, evtid) {
  serviceref = decodeURIComponent(serviceref);
  window.current_serviceref = serviceref;
  window.current_begin = begin;
  window.current_end = end;
  evtid = evtid || -1;

  const radio = isRadio(serviceref);
  setChecked('cbtv', !radio);
  setChecked('cbradio', radio);

  const bottomhalf = async function () {
    if (window.timeredit_begindestroy) {
      initTimerEditBegin();
      window.timeredit_begindestroy = false;
    }

    const response = await fetch('/api/timerlist');
    const timers = await response.json();
    if (!timers.result) return;

    for (const id in timers.timers) {
      const timer = timers.timers[id];
      if (timer.serviceref == serviceref &&
        ((Math.round(timer.begin) == Math.round(begin) && Math.round(timer.end) == Math.round(end)) || timer.eit == evtid)
      ) {
        setValue('timername', timer.name);
        setValue('description', timer.description);
        updateBouquetSelect(timer.serviceref, timer.servicename);

        const dirnameTs = tomSelectFor('dirname');
        if (dirnameTs) {
          if (!dirnameTs.options[timer.dirname]) dirnameTs.addOption({ value: timer.dirname, text: timer.dirname });
          dirnameTs.setValue(timer.dirname);
        } else {
          setValue('dirname', timer.dirname);
        }

        setChecked('enabled', timer.disabled == 0);
        setChecked('allow_duplicate', timer.allow_duplicate);
        setChecked('justplay', timer.justplay);
        setValue('afterevent', timer.afterevent);

        let flags = timer.repeated;
        for (let i = 0; i < 7; i++) {
          setChecked('day' + i, (flags & 1) == 1);
          flags >>= 1;
        }

        document.querySelectorAll('#tagsnew > input').forEach((el) => { el.checked = false; });

        const tags = timer.tags.split(' ');
        tags.forEach((rawTag) => {
          const tag = rawTag.replace(/\(/g, '_').replace(/\)/g, '_').replace(/'/g, '_');
          if (tag.length === 0) return;
          const existing = document.getElementById('tag_' + tag);
          if (existing) {
            existing.checked = true;
          } else {
            document.getElementById('tagsnew')?.insertAdjacentHTML('beforeend', `<input type='checkbox' checked='checked' name='${tag}' value='${tag}' id='tag_${tag}'/><label for='tag_${tag}'>${tag}</label>`);
          }
        });

        const beginEl = document.getElementById('timerbegin');
        const endEl = document.getElementById('timerend');
        if (beginEl) beginEl.value = dateToLocalInputValue(new Date(Math.round(timer.begin) * 1000));
        if (endEl) endEl.value = dateToLocalInputValue(new Date(Math.round(timer.end) * 1000));

        const r = timer.state === 2;
        // don't allow edit some fields if running
        if (r) window.timeredit_begindestroy = true;
        lockTimerFields(r);

        if (typeof timer.vpsplugin_enabled !== 'undefined') {
          setChecked('vpsplugin_enabled', timer.vpsplugin_enabled);
          setChecked('vpsplugin_safemode', !timer.vpsplugin_overwrite);
          document.getElementById('has_vpsplugin1')?.style.removeProperty('display');
          checkVPS();
        } else {
          const el = document.getElementById('has_vpsplugin1');
          if (el) el.style.display = 'none';
        }

        if (typeof timer.always_zap !== 'undefined') {
          document.getElementById('always_zap1')?.style.removeProperty('display');
          setChecked('always_zap', timer.always_zap == 1);
          const justplayEl = document.getElementById('justplay');
          if (justplayEl) justplayEl.disabled = timer.always_zap == 1;
        } else {
          const el = document.getElementById('always_zap1');
          if (el) el.style.display = 'none';
        }

        setTimerEditFormTitle(tstr_edit_timer + ' - ' + timer.name);
        break;
      }
    }
  };

  if (!window.timeredit_initialized) {
    initTimerEdit(radio, bottomhalf);
  } else {
    const _chsref = document.querySelector('#bouquet_select option:last-child')?.value;
    if (radio != isRadio(_chsref)) {
      initTimerEdit(radio, bottomhalf);
    } else {
      bottomhalf();
    }
  }
}

// The box sorts the recordings, the page is loaded again when it knows the new order.
function changeMoviesort(sort) {
  sendRequest(`api/setmoviesort?nsort=${sort}`, { success: () => load_maincontent_spin_force('ajax/movies') });
}

function changeMoviesortSearch(sort) {
  sendRequest(`api/setmoviesort?nsort=${sort}`, { success: () => load_maincontent_spin_force(window.lastcontenturl) });
}

function initTimerEditForm() {
  if (window.timerFormInitiated !== 1) {
    window.timerFormInitiated = 1;
    addTimer();
  }
}

function setTimerEditFormTitle(title) {
  setHtml('timerEditTitle', title);
}

function setVolume(value) {
  fetch('web/vol?set=set' + value);
  getStatusInfo();
}

function toggleMute() {
  fetch('web/vol?set=mute');
  getStatusInfo();
}

function CallEPGResponsive(url) {
  load_tvcontent_spin(url);
}

function CallEPG() {
  document.getElementById('myepgbtn2')?.addEventListener('click', () => loadInto('#tvcontent', 'ajax/multiepg?epgmode=radio'));
  document.getElementById('myepgbtn3')?.addEventListener('click', () => loadInto('#tvcontent', 'ajax/multiepg?epgmode=tv'));
  loadInto('#tvcontent', 'ajax/multiepg?epgmode=tv');
  if (typeof theme !== 'undefined' && theme == 'pepper-grinder') {
    document.getElementById('tvcontent')?.classList.add('ui-state-active');
  }
}

const $searchBar = document.querySelector('.search-bar-epg');

const Tools = {};
Tools.epgsearch = {
  activate() {
    const self = this;

    document.querySelectorAll('.js-search-epg').forEach((el) => el.addEventListener('click', () => self.showSearchBar()));
    $searchBar?.querySelector('.close-search')?.addEventListener('click', () => self.hideSearchBar());
    $searchBar?.querySelector('.start-search')?.addEventListener('click', () => self.startSearch());
    $searchBar?.querySelector('input[type="text"]')?.addEventListener('keyup', (e) => {
      if (e.keyCode == 27) {
        self.hideSearchBar();
      } else if (e.keyCode == 13) {
        self.startSearch();
      }
    });
  },
  showSearchBar() {
    $searchBar?.classList.add('open');
    $searchBar?.querySelector('input[type="text"]')?.focus();
  },
  hideSearchBar() {
    $searchBar?.classList.remove('open');
    const input = $searchBar?.querySelector('input[type="text"]');
    if (input) input.value = '';
  },
  startSearch() {
    if (document.body.classList.contains('ls-closed-manual')) {
      toggleLeftSideBar();
    }
    gotEPGSearch();
    this.hideSearchBar();
  },
};

function gotEPGSearch() {
  const searchstr = document.getElementById('epgsearchtext')?.value ?? '';
  const full = document.getElementById('myepgbtn0')?.checked ? '&full=1' : '';
  const bouquetsonly = document.getElementById('myepgbtn1')?.checked ? '&bouquetsonly=1' : '';
  const url = 'ajax/epgdialog?sstr=' + encodeURIComponent(searchstr) + full + bouquetsonly;
  setValue('epgSearch', '');
  load_maincontent(url);
  window.lastcontenturl = '';
}

function closeMessageModal() {
  setHtml('messageSentResponse', '');
}

async function sendModalMessage() {
  const text = document.getElementById('messageText')?.value ?? '';
  const type = document.getElementById('messageType')?.value ?? '';
  const timeout = document.getElementById('messageTimeout')?.value ?? '';

  const response = await fetch(`/api/message?text=${encodeURIComponent(text)}&type=${type}&timeout=${timeout}`);
  const result = await response.json();
  setHtml('messageSentResponse', `<div class="alert alert-info">${result['message']}</div>`);
  if (type == 0) {
    window.MessageAnswerCounter = timeout;
    setTimeout(countdowngetMessage, 1000);
  }

  setValue('messageText', '');
  const messageTypeTs = tomSelectFor('messageType');
  if (messageTypeTs) messageTypeTs.setValue(1); else setValue('messageType', 1);
  setValue('messageTimeout', '30');
  document.getElementById('messageTimeout')?.classList.remove('active');
  document.getElementById('messageText')?.classList.add('active');
}

function btn_saveTimer() {
  const endEl = document.getElementById('timerend');
  const enddate = Math.floor(new Date(endEl.value).getTime() / 1000);

  let repeated = 0;
  document.querySelectorAll('[name="repeated"]:checked').forEach((el) => { repeated += parseInt(el.value, 10); });

  let tags = '';
  document.querySelectorAll('#tagsnew > input:checked').forEach((el) => {
    if (tags != '') tags += ' ';
    tags += el.value;
  });

  const urldata = {
    sRef: document.getElementById('bouquet_select')?.value,
    end: enddate,
    name: document.getElementById('timername')?.value,
    description: document.getElementById('description')?.value,
    disabled: document.getElementById('enabled')?.checked ? '0' : '1',
    allow_duplicate: document.getElementById('allow_duplicate')?.checked ? '1' : '0',
    afterevent: document.getElementById('afterevent')?.value,
    tags,
    repeated,
  };

  if (document.getElementById('always_zap')?.checked) {
    urldata['always_zap'] = '1';
    urldata['justplay'] = '0';
  } else {
    urldata['justplay'] = document.getElementById('justplay')?.checked ? '1' : '0';
  }

  if (document.getElementById('dirname')?.value != 'None') {
    urldata['dirname'] = document.getElementById('dirname')?.value;
  }
  if (document.getElementById('has_vpsplugin1')?.style.display !== 'none') {
    urldata['vpsplugin_enabled'] = document.getElementById('vpsplugin_enabled')?.checked ? '1' : '0';
    urldata['vpsplugin_overwrite'] = document.getElementById('vpsplugin_safemode')?.checked ? '0' : '1';
  }
  if (!window.timeredit_begindestroy) {
    const beginEl = document.getElementById('timerbegin');
    urldata['begin'] = Math.floor(new Date(beginEl.value).getTime() / 1000);
  } else {
    urldata['begin'] = Math.round(window.current_begin);
  }

  let canclose = false;
  const query = new URLSearchParams(urldata).toString();

  const handleResult = (result, isError) => {
    if (result.result) {
      canclose = true;
    } else if (result.conflicts) {
      let conftext = 'Timer Conflicts:<br>';
      result.conflicts.forEach((entry) => {
        conftext += `${entry.name} / ${entry.servicename} / ${entry.realbegin} - ${entry.realend}<br>`;
      });
      isError ? setHtml('error', conftext) : showErrorMain(conftext);
    } else {
      isError ? setHtml('error', result.message) : showErrorMain(result.message);
    }
    if (canclose && typeof reloadTimers !== 'undefined' && reloadTimers) {
      if (window.lastcontenturl.startsWith('ajax/timers')) {
        window.lastcontenturl = '';
        setTimeout(() => load_maincontent('ajax/timers'), 500);
      }
    }
  };

  if (window.current_serviceref == '') {
    fetch('/api/timeradd?' + query).then((r) => r.json()).then((result) => handleResult(result, false));
  } else {
    const extra = new URLSearchParams({
      ...urldata,
      channelOld: window.current_serviceref,
      beginOld: Math.round(window.current_begin),
      endOld: Math.round(window.current_end),
    }).toString();
    fetch('api/timerchange?' + extra).then((r) => r.json()).then((result) => handleResult(result, true));
  }
}

function WebConfig() {
  const onChangeSetConfig = (id, key, transform) => {
    document.getElementById(id)?.addEventListener('change', function () {
      const val = transform ? transform(this) : (this.checked ? '1' : '0');
      fetch(`api/setwebconfig?${key}=${val}`);
    });
  };

  onChangeSetConfig('myepgbtn0', 'epgsearch_full');
  onChangeSetConfig('myepgbtn1', 'epgsearch_only_bq');
  onChangeSetConfig('remotegrabscreen1', 'rcu_screenshot');

  document.getElementById('remotecontrolview')?.addEventListener('change', function () {
    fetch(`api/setwebconfig?rcu_full_view=${this.checked ? '1' : '0'}`);
    toggleFullRemote();
  });

  document.getElementById('minmovielist')?.addEventListener('change', function () {
    fetch(`api/setwebconfig?minmovielist=${this.checked ? '1' : '0'}`);
    if (window.lastcontenturl.startsWith('ajax/movies')) {
      load_maincontent_spin_force(window.lastcontenturl);
    }
  });

  document.getElementById('mintimerlist')?.addEventListener('change', function () {
    fetch(`api/setwebconfig?mintimerlist=${this.checked ? '1' : '0'}`);
    if (window.lastcontenturl === 'ajax/timers') {
      window.lastcontenturl = '';
      load_maincontent('ajax/timers');
    }
  });

  onChangeSetConfig('minepglist', 'minepglist');
  onChangeSetConfig('zapstream', 'zapstream');

  document.getElementById('showpicons')?.addEventListener('change', function () {
    fetch(`api/setwebconfig?showpicons=${this.checked ? '1' : '0'}`);
    const bg = document.getElementById('showpiconbackground');
    if (bg) bg.disabled = !this.checked;
  });

  onChangeSetConfig('showpiconbackground', 'showpiconbackground');
  onChangeSetConfig('showiptvchannelsinselection', 'showiptvchannelsinselection');
  onChangeSetConfig('screenshotchannelname', 'screenshotchannelname');

  document.getElementById('thememodebtn')?.addEventListener('change', function () {
    const themeMode = this.checked ? this.value : 'supabright';
    document.body.className = document.body.className.replace(/(^|\s)theme--\S+/g, '');
    document.body.classList.add('theme--' + (this.checked ? themeMode : 'supabright'));
    fetch(`api/setthememode?themeMode=${themeMode}`);
  });

  onChangeSetConfig('nownext_columns', 'nownext_columns');

  document.getElementById('noresposive')?.addEventListener('change', async () => {
    await fetch('api/setwebconfig?responsive_enabled=false');
    window.location.hash = '';
    window.location.reload();
  });

  const plformat = document.getElementById('plformat');
  if (plformat) {
    plformat.checked = GetLSValue('pl', 'm3u') !== 'm3u';
    plformat.addEventListener('change', () => SetLSValue('pl', plformat.checked ? 'xspf' : 'm3u'));
  }
}

function showErrorMain(txt, st) {
  st = typeof st !== 'undefined' ? st : 'False';
  let infotype = 'error';
  if (st === true || st === 'True' || st === 'true') infotype = 'success';

  if (txt !== '') {
    Swal.fire('', txt, infotype);
  } else {
    const el = document.getElementById('statuscont');
    if (el) el.style.display = 'none';
  }
}

function deleteTimer(sRef, begin, end, title) {
  const t = decodeURIComponent(title);
  Swal.fire({
    title: tstr_del_timer,
    text: t,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#DD6B55',
    confirmButtonText: tstrings_yes_delete,
    cancelButtonText: tstrings_no_cancel,
  }).then((result) => {
    if (result.isConfirmed) {
      webapi_execute(`/api/timerdelete?sRef=${sRef}&begin=${begin}&end=${end}`, () => {
        document.getElementById(`${begin}-${end}`)?.remove();
      });
    }
  });
}

function deleteMovie(sRef, divid, title) {
  Swal.fire({
    title: tstr_del_recording,
    text: title,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonColor: '#DD6B55',
    confirmButtonText: tstrings_yes_delete,
    cancelButtonText: tstrings_no_cancel,
  }).then((result) => {
    if (result.isConfirmed) {
      webapi_execute_movie(`/api/moviedelete?sRef=${sRef}`, (state) => {
        if (state) {
          Swal.fire(tstrings_deleted, title, 'success');
          document.getElementById(divid)?.remove();
        }
      });
    }
  });
}

function renameMovie(sRef, title) {
  Swal.fire({
    title: tstr_ren_recording,
    text: title,
    input: 'text',
    inputValue: title,
    inputPlaceholder: title,
    showCancelButton: true,
    inputValidator: (value) => (!value ? tstrings_need_input : undefined),
  }).then((result) => {
    if (!result.isConfirmed || result.value === title) return;
    webapi_execute_movie(`/api/movierename?sRef=${sRef}&newname=${result.value}`);
    showErrorMain(result.value, true);
  });
}

function closeSideBar() {
  const body = document.body;
  const width = body.offsetWidth;
  if (width < AdminBSB.options.leftSideBar.breakpointWidth) {
    body.classList.add('ls-closed');
    document.getElementById('leftsidebarin')?.style.removeProperty('display');
  } else {
    body.classList.remove('ls-closed');
  }
}

/* The inline handlers and scripts of the templates, shared.js and webtv.js use these as globals. */
Object.assign(window, {
  autosize,
  initJsTranslationAddon,
  toggleFullRemote,
  SetSpinner,
  listTimers,
  open_epg_dialog,
  loadInto,
  refreshSelect,
  enhanceSelect,
  showSelect,
  initSortMenu,
  askUser,
  closeModalDialog,
  load_scontent,
  load_tvcontent,
  load_tvcontent_spin,
  load_maincontent_spin,
  InitBouquets,
  open_epg_similar_dialog,
  load_channelsepg,
  load_subcontent,
  loadtvcontent,
  load_maincontent,
  load_maincontent_spin_force,
  load_reboot_dialog,
  toggleLeftSideBar,
  grabScreenshot,
  loadeventepg,
  loadtimeredit,
  initTimerEdit,
  initTimerEditBegin,
  initBouquetSelect,
  TimerConflict,
  cbAddTimerEvent,
  addTimerEvent,
  addTimer,
  editTimer,
  changeMoviesort,
  changeMoviesortSearch,
  initTimerEditForm,
  setTimerEditFormTitle,
  setVolume,
  toggleMute,
  CallEPGResponsive,
  CallEPG,
  gotEPGSearch,
  closeMessageModal,
  sendModalMessage,
  btn_saveTimer,
  WebConfig,
  showErrorMain,
  deleteTimer,
  deleteMovie,
  renameMovie,
  closeSideBar,
  Tools,
  SSHelper,
});
