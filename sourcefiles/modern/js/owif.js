'use strict';

import screenfull from 'screenfull';
import strftime from 'strftime';
import TomSelect from 'tom-select';

const debugTagStyle = 'color: #fff; font-weight: bold; background-color: #333; padding: 2px 4px 1px; border-radius: 2px;';

const debugMsg = (msg) => {
  console.info('%cOWIF', debugTagStyle, msg);
}

// Best-effort replacement for the old xml2json package (dropped: unmaintained since ~2015,
// pulls in a hoek/joi dependency chain with a known prototype-pollution CVE). Only hit as a
// fallback when an API endpoint doesn't answer with application/json.
function xmlToJson(xmlText) {
  const xmlDoc = new DOMParser().parseFromString(xmlText, 'text/xml');
  if (xmlDoc.querySelector('parsererror')) {
    throw new Error('Failed to parse XML response');
  }
  const root = xmlDoc.documentElement;
  return { [root.tagName]: elementToJson(root) };
}

function elementToJson(el) {
  const obj = {};
  Array.from(el.attributes || []).forEach((attr) => {
    if (attr.value) obj[attr.name] = attr.value;
  });

  const children = Array.from(el.children);
  if (children.length === 0) {
    const text = el.textContent.trim();
    if (Object.keys(obj).length === 0) {
      return text;
    }
    if (text) {
      obj['_@ttribute'] = text; // Same name as in xml2json, the AutoTimer filters use it.
    }
    return obj;
  }

  children.forEach((child) => {
    const childValue = elementToJson(child);
    if (obj[child.tagName] !== undefined) {
      if (!Array.isArray(obj[child.tagName])) {
        obj[child.tagName] = [obj[child.tagName]];
      }
      obj[child.tagName].push(childValue);
    } else {
      obj[child.tagName] = childValue;
    }
  });

  return obj;
}

class Utils {

  // TODO: honour owif log setting
	debugLog = (...args) => console.debug(...args);

	regexDateFormat = new RegExp(/\d{4}-\d{2}-\d{2}/);

  // convert html date input format (yyyy-mm-dd) to serial
	toUnixDate = (date) => (Date.parse(`${date}Z`)) / 1000; // `Z` is UTC designator

  // 1:134:1 is bouquetroot
  isBouquet = (sref) => (!sref.startsWith('1:134:1') && sref.includes('FROM BOUQUET'));

  fetchData = async (url, options = { method: 'get', ...{} }) => {
    try {
      const response = await fetch(url, options);

      if (response.ok) {
        const contentType = response.headers.get('content-type');
        this.debugLog(contentType);
        if (!!contentType && contentType.includes('application/json')) {
          const responseJson = await response.json();
          return responseJson;
        } else {
          // eg. application/xhtml+xml
          const responseText = await response.text();
          return xmlToJson(responseText);
        }

      } else {
        throw new Error(response.statusText || response.status);
      }
    } catch (ex) {
      throw new Error(ex);
    };
  }

  getStrftime(epoch = new Date()) {
    const theDate = new Date(Math.round(epoch) * 1000);
    let theTime = strftime('%X', theDate);
    // strip seconds without affecting localised am/pm
    theTime = theTime.match(/\d{2}:\d{2}|[^:\d]+/g).join(' ');
    return strftime('%a %x', theDate) + ' ' + theTime;
  }

  getToTimeText(beginTime, endTime) {
    const oneDayInMs = 86400000;
    const msDifference = (endTime - beginTime);
    const fullDaysDifference = Math.floor(msDifference / oneDayInMs);

    const beginDay = new Date(Math.round(beginTime) * 1000).getDay();
    const endDay = new Date(Math.round(endTime) * 1000).getDay();

    let diffString = '';
    if (msDifference === 0) {
      diffString = '-'; // eg. zap timer
    } else {
      let endTimeOnly = strftime('%X', new Date(Math.round(endTime) * 1000));
      endTimeOnly = endTimeOnly.match(/\d{2}:\d{2}|[^:\d]+/g).join(' ');
      if (fullDaysDifference < 1 && (endDay - beginDay === 0)) {
        diffString = 'same day - ' + endTimeOnly;
      } else if (fullDaysDifference < 2 && (endDay - beginDay === 1)) {
        diffString = 'next day - ' + endTimeOnly;
      } else {
        diffString = this.getStrftime(endTime);
      }
    }

    return diffString;
  }
}

class STB {
  constructor() {}

  async instantRecord() {
    let response = await fetch('/api/recordnow?infinite=true'); // falls back to `infinite` if there's no event found
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    } else {
      const jsonResponse = await response.json();
      return await jsonResponse;
    }
  }
}

class API {
  constructor() {}

  async getStatusInfo() {
    let response = await fetch('/api/statusinfo');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    } else {
      const jsonResponse = await response.json();
      return await jsonResponse;
    }
  }

  async getTags() {
    let response = await fetch('/api/gettags');
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    } else {
      const jsonResponse = await response.json();
      return await jsonResponse['tags'];
    }
  }

  async getAllServices(noiptv,cuttitle,radio) {
    let niptv = (noiptv==true) ? "&noiptv=1" : "";
    let type = (radio==true) ? "&type=radio" : "";
    let response = await fetch('/api/getallservices?nolastscanned=1' + niptv + type);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    } else {
      const jsonResponse = await response.json();
      let allChannels = [];
      const bouquets = jsonResponse['services'].map((bouquet) => {
        const bouquetChannels = bouquet['subservices'].map((channel) => {
          const name = channel['servicename'];
          let sRef = channel['servicereference'];
          const isMarker = (sRef.indexOf('1:64:') > -1);
					if(cuttitle) {
						const li = sRef.lastIndexOf("::");
						if(li>0) {
							sRef = sRef.substring(0,li-1);
						}
					}
          /*
            1:0: - tv?
            4097: - url?
            1:134:1 - (encodeURIComponent)
          */
          return {
            name: name,
            sRef: sRef,
            bouquetName: bouquet['servicename'],
            disabled: isMarker,
          }
        });

        allChannels = allChannels.concat(bouquetChannels);

        return {
          name: bouquet['servicename'],
          sRef: bouquet['servicereference'],
          channels: bouquetChannels,
        }
      });

      return await {
        channels: allChannels,
        bouquets: bouquets,
      };
    }
  }

  async sendKeyboardText(text) {
    const response = (typeof text == 'undefined') ? {'ok': false, 'status': 'Empty request'} : await fetch(`/api/remotecontrol?text=${encodeURIComponent(text)}`);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    } else {
      const jsonResponse = await response.json();
      callScreenShot(); // TODO: modernise
      return jsonResponse;
    }
  }

}

class GUI {
  constructor() {
    this.initEventHandlers();
  }

  /* TODO: i10n */
  tomSelectConfig = {
    plugins: ['remove_button'],
    create: false,
    maxOptions: null,
    render: {
      option: (data, escape) => `<div>${escape(data.text)}${data.note ? ` <small>${escape(data.note)}</small>` : ''}</div>`,
    },
  };

  initEventHandlers() {
    const self = this;

    const re = new RegExp(/#\/?(.*)\??(.*)/gi);

    function locationHashChanged(evt) {
      const hash = evt.target.location.hash;
      // TODO: transition all hash urls to #/ format
			const targetPage = hash.replace('#/', '#').split('/')[0];
			const targetUrl = targetPage.replace(re, '\/ajax/$1');
      targetPage && load_maincontent_spin(targetUrl);
    }

    window.onhashchange = locationHashChanged;

    document.querySelectorAll('input[name="skinpref"]').forEach((input) => {
      input.onchange = () => {
        self.skinPref = event.target.value;
      }
    });
  }

  fullscreen(state, el) {
    if (state === true) {
      screenfull.request(el).then(() => {
        debugMsg('GUI:fullscreen activated');
      });
    } else if (state === false) {
      screenfull.exit().then(() => {
        debugMsg('GUI:fullscreen deactivated');
      });
    } else {
      screenfull.toggle(el).then(() => {
        debugMsg('GUI:fullscreen toggled');
      });
    }
  }

  get skinPref() {
    return document.body.dataset.skinpref || '';
  }

  set skinPref(newValue) {
    const self = this;
    const cssClassPrefix = 'skin--';
    const oldValue = self.skinPref;

    // TODO: success/failure message
    fetch(`/api/setskincolor?skincolor=${newValue}`);

    document.body.classList.replace(`${cssClassPrefix}${oldValue}`, `${cssClassPrefix}${newValue}`);
    document.body.dataset.skinpref = newValue;
  }

  // was preparedChoices() / Choices.js - consolidated onto tom-select (single select
  // library across modernng). Elements are marked up with data-choices-select /
  // data-choices-config in the templates (unchanged attribute names for now, see REFACTOR.md).
  preparedSelects() {
    const populatedSelects = {};
    const selectAttr = 'data-choices-select';
    const selectElements = document.querySelectorAll(`[${selectAttr}]`);

    selectElements.forEach((el) => {
      let elConfig = el.dataset['choicesConfig'] || '{}';
      elConfig = (elConfig) ? JSON.parse(elConfig) : {};
      if ('shouldSort' in elConfig) {
        elConfig.sortField = elConfig.shouldSort ? 'text' : undefined;
        delete elConfig.shouldSort;
      }
      const config = Object.assign({}, this.tomSelectConfig, elConfig);
      populatedSelects[el.getAttribute(selectAttr)] = new TomSelect(el, config);
    });

    return populatedSelects;
  }
}

class OWIF {
  constructor() {
    this.utils = new Utils();
    this.stb = new STB();
    this.api = new API();
    this.gui = new GUI();
  }
}

window.owif = new OWIF();
