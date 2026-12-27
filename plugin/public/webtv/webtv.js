// TODO minimize js

var isSecure = (window.location.protocol == 'https:');

var PlayerObj = function () {
	var self;
	var _hls = null;
	var _video = null;
	return {
		setup: function (auth, streamingport, live555HlsBase, strings) {
			self = this;
			self.auth = auth;
			self.streamingport = streamingport;
			self.live555HlsBase = live555HlsBase || '';
			self.activeLive555Url = '';
			self.pendingStop = null;
			self.switchRequest = 0;
			self.hlsSession = 0;
			self.playRequested = false;
			self.nativeLiveMonitorGeneration = 0;
			self.nativeLiveMonitorTimer = null;
			self.nativeLiveMonitorRequest = null;
			self.strings = strings || {};
			self.pl = GetLSValue('webtvplayerl', 'hls');
			self.pr = GetLSValue('webtvplayerr', 'hls');
			self.folderoptions = '';
			self.dn = '';

			_video = document.getElementById('hlsPlayer');

			var bouquets = byId('streambouquets');
			var channels = byId('streamchannels');
			var recordings = byId('streamrecordings');
			var moviesort = byId('moviesort');

			var showSource = function (live) {
				showSelect(bouquets, live);
				showSelect(channels, live);
				showSelect(recordings, !live);
				showSelect(moviesort, !live);
			};
			byId('sbtn0').addEventListener('click', function () {
				++self.switchRequest;
				self.stop();
				showSource(true);
				self.currentp = self.pl;
			});
			byId('sbtn1').addEventListener('click', function () {
				++self.switchRequest;
				self.stop();
				showSource(false);
				self.currentp = self.pr;
			});

			// Classic and modern have their own version of enhanceSelect, refreshSelect, showSelect and initSortMenu.
			enhanceSelect(bouquets, 200, function () {
				self.loadBouquet(bouquets.value);
			});
			enhanceSelect(channels, 400, function () {
				var option = channels.selectedOptions[0];
				if (!option || !option.value) return;
				var iptvurl = option.dataset.iptvurl || '';
				self.afterStop(function (switchRequest) {
					if (iptvurl) {
						self.loadUrl(iptvurl, iptvurl.indexOf('.m3u8') !== -1);
						self.play();
					} else {
						self.startLiveChannel(option.value, option.text, switchRequest);
					}
				});
			});
			enhanceSelect(recordings, 400, function () {
				var option = recordings.selectedOptions[0];
				if (!option || !option.value) return;
				if (option.value === option.text) { // A folder.
					self.getRecordings(option.value);
				} else {
					self.afterStop(function () {
						self.setUrl(option.value, option.text);
						self.play();
					});
				}
			});

			byId('btnstop').addEventListener('click', function () {
				++self.switchRequest;
				self.stop();
				this.blur();
			});

			var zapstream = byId('wzapstream');
			zapstream.checked = GetLSValue('webtvzapstream', false);
			zapstream.addEventListener('click', function () {
				SetLSValue('webtvzapstream', zapstream.checked);
				zapstream.blur();
			});

			moviesort.value = GetLSValue('webtvms', 'name');
			initSortMenu(moviesort, function (value) {
				SetLSValue('webtvms', value);
				self.SortMovies();
			});
			showSource(true);

			self.getRecordings('');

			if (isSecure) {
				setVisible('srcbuttons', false);
				byId('sbtn1').click();
			} else {
				self.loadBouquets();
			}

		}, afterStop: function (callback) {
			var switchRequest = ++self.switchRequest;
			self.stop().then(function () {
				if (switchRequest === self.switchRequest) callback(switchRequest);
			}, function (error) {
				if (window.console) console.warn('Unable to release Live555 HLS source', error);
			});

		}, startLiveChannel: function (sref, name, switchRequest) {
			if (isChecked('wzapstream')) {
				self.zapAndPlay(sref, name, switchRequest);
				return;
			}
			sendRequest('/api/serviceplayable', {
				json: true,
				cache: false,
				data: { sRef: sref, sRefPlaying: current_ref || '' },
				success: function (data) {
					if (switchRequest !== self.switchRequest) return;
					if (data.service && data.service.isplayable) {
						self.setUrl(sref, name, true);
						self.play();
					} else {
						self.confirmZapAndPlay(sref, name, switchRequest);
					}
				}
			});

		}, zapAndPlay: function (sref, name, switchRequest) {
			sendRequest('/api/zap', {
				json: true,
				cache: false,
				data: { sRef: sref, title: name },
				success: function () {
					if (switchRequest !== self.switchRequest) return;
					self.setUrl(sref, name, true);
					self.play();
				}
			});

		}, confirmZapAndPlay: function (sref, name, switchRequest) {
			var strings = self.strings;
			askUser(strings.notunerfree, strings.switchchannelquestion, strings.yes, strings.no, function () {
				self.zapAndPlay(sref, name, switchRequest);
			});

		}, setUrl: function (sref, name, live) {
			try {
				if (!live) {
					var fn = sref.split('/').reverse()[0];
					var path = encodeURIComponent(sref.substring(0, sref.length - fn.length));
					fn = fn.replace(/___/g, "'");
					var base = window.location.protocol + '//' + self.auth + window.location.hostname;
					if (window.location.port !== '')
						base += ':' + window.location.port;
					self.loadUrl(base + '/file?file=' + path + escape(fn), false);
				} else if (self.live555HlsBase) {
					self.loadUrl(self.live555HlsBase + '?ref=' + encodeURIComponent(sref), true);
				} else {
					self.loadUrl('http://' + self.auth + window.location.hostname + ':' + self.streamingport + '/' + sref, false);
				}
			} catch (e) { }

		}, loadUrl: function (url, isHls) {
			var isLive555Hls = isHls && self.live555HlsBase &&
				url.indexOf(self.live555HlsBase) === 0;
			if (isLive555Hls) {
				url = self.withNewWebTvSession(url);
			}
			self.stopNativeLiveMonitor();
			self.playRequested = false;
			if (_hls) {
				_hls.destroy();
				_hls = null;
			}
			_video.oncanplay = null;
			_video.pause();
			_video.removeAttribute('src');
			_video.load();
			self.activeLive555Url = isLive555Hls ? url : '';

			if (isHls) {
				var hlsJsSupported = typeof Hls !== 'undefined' && Hls.isSupported();
				var nativeHlsSupported = !!_video.canPlayType('application/vnd.apple.mpegurl');
				var userAgent = navigator.userAgent || '';
				var isGoogleChrome = /(?:Chrome|Chromium)\//.test(userAgent) &&
					!/(?:Edg|Vivaldi|OPR|SamsungBrowser)\//.test(userAgent);
				var isAppleSafari = /Safari\//.test(userAgent) &&
					!/(?:Chrome|Chromium|CriOS|Edg|EdgiOS|EdgA|FxiOS|OPR|Vivaldi|SamsungBrowser)\//.test(userAgent);
				var needsNativeLiveRefresh = isLive555Hls &&
					(isGoogleChrome || isAppleSafari);
				var preferNativeHls = nativeHlsSupported &&
					(!hlsJsSupported || needsNativeLiveRefresh);
				if (window.console)
					console.info('WebTV HLS backend: ' + (preferNativeHls ? 'native' : 'hls.js'));
				if (preferNativeHls) {
					_video.oncanplay = function () {
						if (self.playRequested) self.startPlayback();
					};
					_video.src = url;
					if (needsNativeLiveRefresh)
						self.startNativeLiveMonitor(url);
				} else if (hlsJsSupported) {
					var hls = new Hls();
					_hls = hls;
					hls.on(Hls.Events.MEDIA_ATTACHED, function () {
						if (_hls === hls) hls.loadSource(url);
					});
					hls.on(Hls.Events.MANIFEST_PARSED, function () {
						if (_hls === hls && self.playRequested) self.startPlayback();
					});
					hls.on(Hls.Events.ERROR, function (event, data) {
						if (_hls !== hls || !data.fatal) return;
						if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
							hls.startLoad();
						} else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
							hls.recoverMediaError();
						} else {
							if (window.console) console.error('Fatal HLS playback error', data);
							hls.destroy();
							if (_hls === hls) _hls = null;
						}
					});
					hls.attachMedia(_video);
				} else if (nativeHlsSupported) {
					_video.oncanplay = function () {
						if (self.playRequested) self.startPlayback();
					};
					_video.src = url;
				}
			} else {
				_video.src = url;
			}

		}, withNewWebTvSession: function (url) {
			++self.hlsSession;
			var session = new Date().getTime() + '-' + self.hlsSession;
			if (/[?&]webtv_session=/.test(url))
				return url.replace(/([?&]webtv_session=)[^&#]*/, '$1' + session);
			return url + (url.indexOf('?') === -1 ? '?' : '&') +
				'webtv_session=' + session;

		}, startNativeLiveMonitor: function (url) {
			self.stopNativeLiveMonitor();
			var generation = self.nativeLiveMonitorGeneration;
			var startedAt = new Date().getTime();
			var poll = function () {
				if (generation !== self.nativeLiveMonitorGeneration ||
					self.activeLive555Url !== url || !self.playRequested) return;
				var request = new AbortController();
				var timeout = window.setTimeout(function () { request.abort(); }, 3000);
				self.nativeLiveMonitorRequest = request;
				fetch(url, { signal: request.signal }).then(function (response) {
					return response.ok ? response.text() : '';
				}).then(function (playlist) {
					if (generation !== self.nativeLiveMonitorGeneration ||
						self.activeLive555Url !== url) return;
					var liveSegments = (playlist.match(/^#EXTINF:/gm) || []).length;
					if (liveSegments >= 4 && playlist.indexOf('-bootstrap-') === -1) {
						self.reloadNativeLiveHls(url, generation, liveSegments);
					}
				}).catch(function () { }).then(function () { // Always.
					window.clearTimeout(timeout);
					if (self.nativeLiveMonitorRequest === request)
						self.nativeLiveMonitorRequest = null;
					if (generation === self.nativeLiveMonitorGeneration &&
						self.activeLive555Url === url &&
						new Date().getTime() - startedAt < 60000) {
						self.nativeLiveMonitorTimer = window.setTimeout(poll, 1000);
					}
				});
			};
			self.nativeLiveMonitorTimer = window.setTimeout(poll, 1000);

		}, reloadNativeLiveHls: function (url, generation, liveSegments) {
			if (generation !== self.nativeLiveMonitorGeneration ||
				self.activeLive555Url !== url) return;
			if (window.console)
				console.info('Native HLS live playlist stable (' + liveSegments +
					' segments); rebuilding media element');
			self.stopNativeLiveMonitor();
			var refreshedUrl = self.withNewWebTvSession(url);
			self.activeLive555Url = refreshedUrl;
			var oldVideo = _video;
			var volume = oldVideo.volume;
			var muted = oldVideo.muted;
			var playbackRate = oldVideo.playbackRate;
			oldVideo.oncanplay = null;
			oldVideo.pause();
			oldVideo.removeAttribute('src');
			oldVideo.load();

			var newVideo = oldVideo.cloneNode(false);
			newVideo.volume = volume;
			newVideo.muted = muted;
			newVideo.playbackRate = playbackRate;
			oldVideo.parentNode.replaceChild(newVideo, oldVideo);
			_video = newVideo;
			_video.oncanplay = function () {
				if (self.playRequested) self.startPlayback();
			};
			_video.src = refreshedUrl;
			_video.load();
			self.startPlayback();

		}, stopNativeLiveMonitor: function () {
			++self.nativeLiveMonitorGeneration;
			if (self.nativeLiveMonitorTimer) {
				window.clearTimeout(self.nativeLiveMonitorTimer);
				self.nativeLiveMonitorTimer = null;
			}
			var request = self.nativeLiveMonitorRequest;
			self.nativeLiveMonitorRequest = null;
			if (request) request.abort();

		}, stop: function () {
			self.stopNativeLiveMonitor();
			var stopUrl = self.activeLive555Url;
			self.activeLive555Url = '';
			self.playRequested = false;
			if (_hls) {
				_hls.stopLoad();
				_hls.destroy();
				_hls = null;
			}
			_video.oncanplay = null;
			_video.pause();
			_video.removeAttribute('src');
			_video.load();

			if (!stopUrl) {
				if (self.pendingStop) return self.pendingStop;
				return Promise.resolve();
			}

			var controller = new AbortController();
			var timeout = window.setTimeout(function () { controller.abort(); }, 7000);
			var stopRequest = fetch(stopUrl, { method: 'DELETE', signal: controller.signal }).then(function (response) {
				if (!response.ok) throw new Error(response.status + ' ' + response.statusText);
			}).catch(function (error) {
				if (!self.activeLive555Url) self.activeLive555Url = stopUrl;
				throw error;
			}).finally(function () {
				window.clearTimeout(timeout);
				if (self.pendingStop === stopRequest) self.pendingStop = null;
			});
			stopRequest.catch(function () { }); // Not everyone who calls stop() handles errors.
			self.pendingStop = stopRequest;
			return stopRequest;

		}, play: function () {
			self.playRequested = true;
			self.startPlayback();

		}, startPlayback: function () {
			if (!_video || !self.playRequested) return;
			var playPromise = _video.play();
			if (playPromise && typeof playPromise.catch === 'function') {
				playPromise.catch(function (error) {
					if (error.name !== 'AbortError' && window.console)
						console.warn('Unable to start WebTV playback', error);
				});
			}

		}, SortMovies: function () {
			var idx = GetLSValue('webtvms', 'name');
			var _mv = MLHelper.SortMovies(idx).slice();
			var options = self.folderoptions;
			var items = [];
			for (var i = 0, len = _mv.length; i < len; i++) {
				items.push("<option value='" + _mv[i].fn + "'>" + _mv[i].title + "&nbsp;/&nbsp;" + _mv[i].bt + "</option>");
			}
			options += "<optgroup label='" + self.dn + "'>" + items.join("") + "</optgroup>";
			var recordings = byId('streamrecordings');
			recordings.innerHTML = options;
			refreshSelect(recordings);

		}, loadBouquets: function () {
			sendRequest('/api/bouquets', {
				json: true,
				cache: false,
				success: function (data) {
					var options = '';
					var lastBouquet = GetLSValue('webtvbouquet', '');
					data.bouquets.forEach(function (b) {
						var sref = b[0], name = b[1];
						var sel = (sref === lastBouquet) ? ' selected' : '';
						options += "<option value='" + sref + "'" + sel + ">" + name + "</option>";
					});
					var bouquets = byId('streambouquets');
					bouquets.innerHTML = options;
					refreshSelect(bouquets);
					if (bouquets.value) self.loadBouquet(bouquets.value);
				}
			});

		}, loadBouquet: function (sref) {
			SetLSValue('webtvbouquet', sref);
			sendRequest('/api/servicelistplayable', {
				json: true,
				cache: false,
				data: { sRef: sref, sRefPlaying: current_ref || '', includeName: 1 },
				success: function (data) {
					var options = "<option value=''></option>";
					data.services.forEach(function (s) {
						var iptvattr = s.iptvurl ? ' data-iptvurl="' + s.iptvurl.replace(/"/g, '&quot;') + '"' : '';
						options += "<option value='" + s.servicereference + "'" + iptvattr + ">" + s.servicename + "</option>";
					});
					var channels = byId('streamchannels');
					channels.innerHTML = options;
					if (current_ref) channels.value = current_ref;
					refreshSelect(channels);
					if (current_ref && channels.value === current_ref) {
						var iptvurl = channels.selectedOptions[0].dataset.iptvurl || '';
						if (iptvurl) {
							self.loadUrl(iptvurl, iptvurl.indexOf('.m3u8') !== -1);
						} else {
							self.setUrl(current_ref, current_name, true);
						}
						self.play();
					}
				}
			});

		}, getRecordings: function (_dirname) {
			var rdata = {fields: 'f'};
			if (_dirname !== '')
				rdata = {dirname: _dirname, fields: 'f'};
			sendRequest('/api/movielist', {
				json: true,
				cache: false,
				data: rdata,
				success: function (data) {
					var mv = data['movies'];
					self.dn = data['directory'];
					var subdirs = data['bookmarks'];
					var lastdir = '';
					var dira = self.dn.split('/');
					var options = '';
					if (dira.length > 1) {
						for (var i = 0; i < dira.length - 2; i++) {
							lastdir += dira[i] + '/';
						}
					}
					if (lastdir !== '') {
						options = "<optgroup label='Folders'>";
						options += "<option value='' disabled selected style='display:none;'></option>";
						options += "<option value='" + lastdir + "'>" + lastdir + "</option>";
						for (var j = 0; j < subdirs.length; j++) {
							options += "<option value='" + self.dn + subdirs[j] + "'>" + self.dn + subdirs[j] + "</option>";
						}
						options += "</optgroup>";
					}
					self.folderoptions = options;
					var _mv = [];
					mv.forEach(function (val) {
						var _fn = val['filename'].replace(/'/g, '___');
						_mv.push({title: val['eventname'], bt: val['begintime'], start: val['recordingtime'], fn: _fn});
					});
					MLHelper.SetMovies(_mv);
					self.SortMovies();
				}
			});
		}
	}
};
