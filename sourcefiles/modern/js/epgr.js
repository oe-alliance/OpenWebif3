//******************************************************************************
//* epgr.js: openwebif EPGRefresh plugin
//* Version 1.9
//******************************************************************************
//* Copyright (C) 2016-2022 jbleyel
//* Copyright (C) 2016-2022 E2OpenPlugins
//*
//* modernng: vanilla / Bootstrap 5 rewrite - see REFACTOR.md. XML responses parsed with
//* DOMParser instead of jQuery's $.ajax(dataType:"xml"). #bouquets/#channels are tom-select
//* now (bootstrap-select dropped). #er_begin/#er_end are native <input type="time">
//* (jquery-inputmask dropped, only user of that plugin in the whole codebase).
//*
//* Authors: jbleyel
//*
//* License GPL V2
//* https://github.com/oe-alliance/OpenWebif/blob/main/LICENSE.txt
//*******************************************************************************

import TomSelect from 'tom-select';
import Swal from 'sweetalert2';

function toUnixDate(date) {
  let datea = date.split(':');
  let d = new Date();
  d.setHours(datea[0]);
  d.setMinutes(datea[1]);
  d.setSeconds(0);
  return Math.floor(d.getTime() / 1000);
}

function addZero(i) { if (i < 10) { i = '0' + i; } return i; }
function isBQ(sref) { return ((sref.indexOf('FROM BOUQUET') > -1) && (sref.indexOf('1:134:1') != 0)); }
function isAlter(sref) { return (sref.indexOf('1:134:1') == 0); }

function fetchXml(url) {
  return fetch(url)
    .then((response) => response.text())
    .then((text) => new DOMParser().parseFromString(text, 'text/xml'));
}

function xmlText(doc, selector) {
  return doc.querySelector(selector)?.textContent ?? '';
}

(function () {

  var EPGR = function () {
    // keep reference to object.
    var self;
    var er_bqchchanged = false;
    var er_hasAutoTimer = false;
    var binterval_in_seconds = true;

    return {

      setup: function () {
        self = this;

        document.getElementById('er_begin').value = '22:30';
        document.getElementById('er_end').value = '06:30';

        self.bouquetsTs = new TomSelect('#bouquets', { plugins: ['remove_button'], maxOptions: null });
        self.channelsTs = new TomSelect('#channels', { plugins: ['remove_button'], maxOptions: null });

        self.bouquetsTs.on('change', () => { self.er_bqchchanged = true; });
        self.channelsTs.on('change', () => { self.er_bqchchanged = true; });

        self.getAllServices();
        document.getElementById('epgrbutton0')?.addEventListener('click', () => self.reloadEPGR());
        document.getElementById('epgrbutton1')?.addEventListener('click', () => self.saveEPGR());
        document.getElementById('epgrbutton2')?.addEventListener('click', () => self.DoRefresh());
        const statuscont = document.getElementById('statuscont');
        if (statuscont) statuscont.style.display = 'none';

      }, getAllServices: function () {

        const niptv = (typeof EPGRnoiptv !== 'undefined' && EPGRnoiptv) ? '&noiptv=1' : '';
        const getServices = (type) => fetch('/api/getallservices?nolastscanned=1' + niptv + type).then((response) => response.json());
        Promise.all([getServices(''), getServices('&type=radio')])
          .then(([tv, radio]) => {
            FillAllServices(tv['services'].concat(radio['services']), false, function (options, boptions) {
              const channelsEl = document.getElementById('channels');
              const bouquetsEl = document.getElementById('bouquets');

              self.channelsTs.destroy();
              self.bouquetsTs.destroy();

              channelsEl.innerHTML = options;
              bouquetsEl.innerHTML = boptions;

              self.channelsTs = new TomSelect(channelsEl, { plugins: ['remove_button'], maxOptions: null });
              self.bouquetsTs = new TomSelect(bouquetsEl, { plugins: ['remove_button'], maxOptions: null });
              self.channelsTs.on('change', () => { self.er_bqchchanged = true; });
              self.bouquetsTs.on('change', () => { self.er_bqchchanged = true; });

              self.reloadEPGR();
            });
          });

      }, reloadEPGR: function () {

        self.showError('');
        fetchXml('/epgrefresh')
          .then((xml) => self.readEPGR2(xml))
          .catch(() => self.showError('error'));

      }, readEPGR2: function (chbq) {

        let begin;
        let end;
        self.er_hasAutoTimer = false;

        fetchXml('/epgrefresh/get')
          .then((xml) => {
            xml.querySelectorAll('e2setting').forEach((setting) => {
              let name = xmlText(setting, 'e2settingname');
              const val = xmlText(setting, 'e2settingvalue');
              if (name.indexOf('config.plugins.epgrefresh.') === 0) {
                name = name.substring(26);
                const field = document.getElementById('er_' + name);
                if (val === 'True') {
                  if (field) field.checked = true;
                } else if (val === 'False') {
                  if (field) field.checked = false;
                } else if (name === 'begin') {
                  begin = val;
                } else if (name === 'end') {
                  end = val;
                } else if (name == 'interval_seconds') {
                  self.binterval_in_seconds = true;
                  document.getElementById('er_interval').value = val;
                } else if (name == 'interval') {
                  self.binterval_in_seconds = false;
                  document.getElementById('er_interval').value = val;
                } else if (name === 'lastscan') {
                  const lastscan = parseInt(val, 10);
                  document.getElementById('er_lastscan').textContent = lastscan > 0 ? new Date(lastscan * 1000).toLocaleString() : EPGRnever;
                } else if (field) {
                  field.value = val;
                  field.tomselect?.setValue(val, true);
                }
              } else if (name === 'hasAutoTimer' && val === 'True') {
                self.er_hasAutoTimer = true;
              }
            });

            self.UpdateCHBQ(chbq, begin, end);
          })
          .catch(() => self.showError('error'));

      }, UpdateCHBQ: function (chbq, begin, end) {

        let _i = parseInt(begin);
        let _date = new Date(_i * 1000);
        let h = addZero(_date.getHours());
        let m = addZero(_date.getMinutes());

        document.getElementById('er_begin').value = h + ':' + m;

        _i = parseInt(end);
        _date = new Date(_i * 1000);
        h = addZero(_date.getHours());
        m = addZero(_date.getMinutes());
        document.getElementById('er_end').value = h + ':' + m;

        let _c = [];
        let _b = [];

        chbq.querySelectorAll('e2service').forEach((service) => {
          const ref = xmlText(service, 'e2servicereference');
          if (isBQ(ref)) {
            _b.push(encodeURIComponent(ref));
          } else if (isAlter(ref)) {
            _c.push(encodeURIComponent(ref));
          } else {
            _c.push(ref);
          }
        });

        self.bouquetsTs.clear(true);
        self.channelsTs.clear(true);
        self.bouquetsTs.setValue(_b, true);
        self.channelsTs.setValue(_c, true);

        self.er_bqchchanged = false;

        const lbls = document.getElementById('lbls');
        const lblm = document.getElementById('lblm');
        if (self.binterval_in_seconds) {
          if (lbls) lbls.style.display = '';
          if (lblm) lblm.style.display = 'none';
        } else {
          if (lblm) lblm.style.display = '';
          if (lbls) lbls.style.display = 'none';
        }

        const hasAT = document.getElementById('er_hasAT');
        if (hasAT) hasAT.style.display = self.er_hasAutoTimer ? '' : 'none';

      }, saveEPGR: function () {

        const checked = (id) => document.getElementById(id)?.checked ? 'true' : '';
        const val = (id) => document.getElementById(id)?.value ?? '';

        let reqs = '/epgrefresh/set?&enabled=' + checked('er_enabled');
        reqs += '&enablemessage=' + checked('er_enablemessage');
        reqs += '&begin=' + toUnixDate(val('er_begin'));
        reqs += '&end=' + toUnixDate(val('er_end'));
        reqs += '&delay_standby=' + val('er_delay_standby');
        reqs += '&afterevent=' + checked('er_afterevent');
        reqs += '&force=' + checked('er_force');
        reqs += '&wakeup=' + checked('er_wakeup');
        reqs += '&adapter=' + val('er_adapter');

        if (self.er_hasAutoTimer) {
          reqs += '&inherit_autotimer=' + checked('er_inherit_autotimer');
          reqs += '&parse_autotimer=' + val('er_parse_autotimer');
        }

        if (self.binterval_in_seconds) {
          reqs += '&interval_seconds=' + val('er_interval');
        } else {
          reqs += '&interval=' + val('er_interval');
        }

        fetchXml(reqs)
          .then((xml) => {
            const state = xmlText(xml, 'e2state');
            const txt = xmlText(xml, 'e2statetext');
            self.showError(txt, state);
            if (state) self.SaveCHBQ();
          })
          .catch(() => self.showError('error'));

      }, SaveCHBQ: function () {

        if (self.er_bqchchanged === false) return;

        let reqs = '';
        const Bouquets = self.bouquetsTs.getValue();
        const Channels = self.channelsTs.getValue();

        if (Channels && Channels.length > 0) {
          Channels.forEach((value) => {
            reqs += isAlter(value) ? ('&sref=' + value) : ('&sref=' + encodeURIComponent(value));
          });
        }

        if (Bouquets && Bouquets.length > 0) {
          Bouquets.forEach((value) => {
            reqs += '&sref=' + value;
          });
        }

        if (reqs === '') return;

        fetchXml('/epgrefresh/add?multi=1' + reqs)
          .then((xml) => {
            const state = xmlText(xml, 'e2state');
            const txt = xmlText(xml, 'e2statetext');
            self.showError(txt, state);
          })
          .catch(() => self.showError('error'));

      }, DoRefresh: function () {

        fetchXml('/epgrefresh/refresh')
          .then((xml) => {
            const state = xmlText(xml, 'e2state');
            const txt = xmlText(xml, 'e2statetext');
            self.showError(txt, state);
          })
          .catch(() => self.showError('error'));

      }, showError: function (txt, st) {
        st = typeof st !== 'undefined' ? st : 'False';
        let infotype = 'error';
        if (st === true || st === 'True' || st === 'true') {
          infotype = 'success';
        }

        if (txt !== '') {
          Swal.fire('', txt, infotype);
        } else {
          const el = document.getElementById('statuscont');
          if (el) el.style.display = 'none';
        }

      },
     };
  };

  // runs immediately, not on DOMContentLoaded: this script only executes once loaded as
  // part of the epgr.tmpl AJAX fragment, i.e. well after the initial page DOMContentLoaded
  let epgr = new EPGR();
  epgr.setup();

})();
