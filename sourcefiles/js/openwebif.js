//******************************************************************************
//* openwebif.js: openwebif base module of the classic interface
//* Version 2.1.0
//******************************************************************************
//* Copyright (C) 2011-2023 E2OpenPlugins
//*
//* V 1.0   - Initial Version
//* V 1.1   - add movie move and rename
//* V 2.0   - movie sort object, spinner, theme support, ...
//* V 2.1   - support timer conflicts / fix IE cache issue
//* V 2.2   - remove sync requests
//* V 2.3   - prepare web tv / better timer conflicts
//* V 2.4   - improve movie sort
//* V 2.5   - improve settings
//* V 2.6   - getallservices public function
//* V 2.7   - getallservices cache / improve bool values / improve screenshots
//* V 1.1.1 - epg fixes / change version numbering to match OWIF versioning
//* V 1.2.1 - fix multiepg
//* V 1.2.2 - improve epgsearch
//* V 1.2.3 - fix add at from multiepg
//* V 1.2.4 - fix screenshot refresh
//* V 1.2.5 - improve remote control #603
//* V 1.2.6 - improve full channel list and edit timer
//* V 1.2.7 - improve movie rename/delete, fix timer channel selection #612
//* V 1.2.8 - improve save config #620
//* V 1.2.9 - improve timer #624
//* V 1.2.10 - improve screenshot refresh #625
//* V 1.2.11 - improve visual feedback for adding timer in multiepg
//* V 1.2.12 - improve timer edit
//* V 1.2.13 - fix repeating timer edit #631
//* V 1.2.14,15,16 - fix json parse
//* V 1.2.17 - allow timers for IPTV #715, added LCD, PiP into screenshots
//* V 1.2.18 - rename stream.m3u8 to <channelname>.m3u8
//* V 1.2.19 - fixed missing <channelname> when requesting a transcoding stream m3u8
//* V 1.2.20 - timer pipzap option
//* V 1.2.21 - improve getallservices
//* V 1.2.22 - add recoding type to timer edit
//* V 1.2.23 - add rename recording
//* V 1.2.24 - screenshot image resizable
//* V 1.2.25 - save screenshot settings to config instead of browser local storage 
//* V 1.2.26 - improve save config 
//* V 1.2.27 - improve FillAllServices
//* V 1.2.28 - improve timeredit
//* V 2.0.0 - use let instead of var
//* V 2.0.1 - add new timer margins
//* V 2.0.2 - add keyboard remote control to the screenshot screen
//* V 2.1.0 - only for the classic interface, move everything without jQuery to shared.js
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

$.fx.speeds._default = 1000;

$(function() {
	
	SetSpinner();
	
// no execption on popup window
try {
	$( "#dialog" ).dialog({
		autoOpen: false,
		show: "fade",
		hide: "explode",
		buttons: {
			"Ok": function() { 
				$(this).dialog("close");
			} 
		}
	});
	
	$('#volimage').click(function(){
		if (mutestatus === 0) {
			mutestatus = 1;
			$("#volimage").attr("src","/images/volume_mute.png");
		} else  {
			mutestatus = 0;
			$("#volimage").attr("src","/images/volume.png");
		}
		$.ajax("web/vol?set=mute");
	});
	
	getStatusInfo();
	setInterval( function() { getStatusInfo(); }, 15000);

	$( "#slider" ).slider({
		
		range: "min",
		min: 0,
		max: 100,
		value: 40,
		slide: function( event, ui ) {
			$( "#amount" ).val( ui.value );
		},
		stop: function( event, ui ) {	
			if ( ui.value == 0) {
				$("#volimage").attr("src","/images/volume_mute.png");
			} else  {
				$("#volimage").attr("src","/images/volume.png");
			} 
			let jqxhr = $.ajax( "web/vol?set=set" + ui.value );
			return false;
		}
	});
	$( "#amount" ).val( $( "#slider" ).slider( "value" ) );
	
	$( ".epgsearch button:first" ).button({icon: "ui-icon-search"});

	loadLocations();
	loadTags();

}
catch(err) {}

});

function closeModalDialog() {
	$("#modaldialog").dialog('close');
}

function load_reboot_dialog(data,title){

	$("#modaldialog").html(data).dialog({
		modal:true,
		title:title,
		autoOpen:true,
		width:'auto',
		height:'auto',
		open: function (event, ui) {
			$('#modaldialog').css('overflow', 'hidden'); 
		},
		close: function(event, ui) { 
			$(this).dialog('destroy');
			$("#modaldialog").html('');
		}
	});
}

function load_dm_spinner(url,title,w,h,buttons){
	let width = 'auto',height='auto';
	if (typeof w !== 'undefined')
		width = w;
	if (typeof h !== 'undefined')
		height = h;

	$("#modaldialog").html(loadspinner).dialog({
		modal:true,
		title:title,
		autoOpen:true,
		width:width,
		height:height,
		buttons:buttons,
		create: function(event, ui) {
			$(event.target).parent().css('position', 'fixed');
		},
		close: function(event, ui) { 
			$(this).dialog('destroy');
			$("#modaldialog").html('');
		},
		open: function() {
		$.ajax({
			url: url,
			success: function(data) {
				$("#modaldialog").html(data);
			},
			error: function(){
				$("#modaldialog").html(tstr_error_load_page);
			}
		});
		$(this).siblings('.ui-dialog-buttonpane').find('button:eq(0)').focus(); 
		}
	});
}

function load_dm(url,title,w,h){
	let buttons = {};
	buttons[tstr_close] = function() { $(this).dialog("close");};
	let width = 'auto',height='auto';
	if (typeof w !== 'undefined')
		width = w;
	if (typeof h !== 'undefined')
		height = h;

	$.ajax({
		url: url,
		success: function(data) {
			$("#modaldialog").html(data).dialog({
				modal:true,
				title:title,
				autoOpen:true,
				width:width,
				height:height,
				buttons:buttons,
				close: function(event, ui) { 
					$(this).dialog('destroy');
					$("#modaldialog").html('');
				},
				open: function() {
					$(this).siblings('.ui-dialog-buttonpane').find('button:eq(0)').focus(); 
				}
			});
		},error: function(){
			alert(tstr_error_load_page);
		}
		
	});
}

function load_message_dm(url,title){
	let buttons = {};
	buttons[tstr_send_message] = function() { sendMessage();};
	buttons[tstr_cancel] = function() { $(this).dialog("close");};

	$.ajax({
		url: url,
		success: function(data) {
			$("#modaldialog").html(data).dialog({
				modal:true,
				title:title,
				autoOpen:true,
				width:'auto',
				buttons: buttons,
				close: function(event, ui) { 
					$(this).dialog('destroy');
					$("#modaldialog").html('');
				}
			});
		}
	});
}

function dialog_notyet(){
	$('#dialog').dialog('open');
	return false;
}

function load_tvcontent(url) {
	$("#tvcontent").load(url);
	return false;
}

function load_tvcontent_spin(url) {
	$("#tvcontent").html(loadspinner).load(url);
	return false;
}

function load_maincontent(url) {
	if (lastcontenturl != url || ( url.indexOf('screenshot') > -1 ) || ( url.indexOf('timer') > -1 ) || ( url.indexOf('boxinfo') > -1 )) {
		$("#content_container").load(url);
		lastcontenturl = url;
	}
	return false;
}

function load_maincontent_spin(url) {
	if (lastcontenturl != url) {
		let sp = '<div id="content_main" style="min-height: 500px;">'+loadspinner+'</div>';
		$("#content_container").html(sp).load(url);
		lastcontenturl = url;
	}
	return false;
}

function toggle_chan_des(evId, sRef, idp) {
	let url = 'ajax/eventdescription?sref=' + escape(sRef) + '&idev=' + evId;
	let iddiv = "#" + idp;
	$(iddiv).load(url);
	$(iddiv).slideToggle(200);
}

function open_epg_dialog(sRef,Name) {
	let url = "ajax/epgdialog?sref=" + escape(sRef);
	
	let w = $(window).width() -100;
	let h = $(window).height() -100;
	
	let buttons = {};
	buttons[tstr_close] = function() { $(this).dialog("close");};
	buttons[tstr_open_in_new_window] = function() { $(this).dialog("close"); open_epg_pop(sRef);};
	
	load_dm_spinner(url,Name,w,h,buttons);
}

function open_epg_search_dialog() {
	let spar = $("#epgSearch").val();
	let full = GetLSValue('epgsearchtype',false) ? '&full=1' : '';
	let bouquetsonly = GetLSValue('epgsearchbouquetsonly',false) ? '&bouquetsonly=1' : '';
	let url = "ajax/epgdialog?sstr=" + encodeURIComponent(spar) + full + bouquetsonly;
	$("#epgSearch").val("");
	
	let w = $(window).width() -100;
	let h = $(window).height() -100;
	
	let buttons = {};
	buttons[tstr_close] = function() { $(this).dialog("close");};
	buttons[tstr_open_in_new_window] = function() { $(this).dialog("close"); open_epg_search_pop(spar,full);};
	
	load_dm_spinner(url,tstr_epgsearch,w,h,buttons);
}

function TimerConflict(conflicts,sRef, eventId, justplay)
{
	// !!! TODO !!!
	// the first conflict entry is the new timer but this new timer don't exits
	// If there is a deactivate button we need to create the new timer again
	// sRef, eventId, justplay are needed to create the new timer
	let SplitText = "<div class='tbltc'><div><div>Name</div><div>"+tstr_channel+"</div><div>"+tstr_end+"</div><div>"+tstr_begin+"</div></div>";
	conflicts.forEach(function(entry) {
		SplitText +="<div><div>"+entry.name+"</div><div>"+entry.servicename+"</div><div>"+entry.realbegin+"</div><div>"+entry.realend+"</div></div>";
	});

	SplitText +="</div>";
	let buttons = {};
	buttons[tstr_close] = function() { $(this).dialog("close");};
	$('<div></div>').dialog({
		modal: true,
		height: 500,
		width: 600,
		autoOpen:true,
		title: "Timer Conflicts",
		open: function () {
			$(this).html(SplitText);
		}, buttons: buttons
	});
}

function cbAddTimerEvent(state) {
	if (state.state) {
		$('.event[data-id='+state.eventId+'][data-ref="'+state.sRef+'"] .timer').remove();
		$('.event[data-id='+state.eventId+'][data-ref="'+state.sRef+'"] div:first').append('<div class="timer">'+tstr_timer+'</div>');
	}
}

function addTimerEvent(sRef, eventId, justplay, callback) {
	
	let url = "/api/timeraddbyeventid?sRef=" + sRef + "&eventid=" + eventId;
	if(justplay)
		url += "&eit=0&disabled=0&justplay=1&afterevent=3";

	webapi_execute_result(url,
		function(state,txt,conflicts) {
			if (!state && conflicts) {
				TimerConflict(conflicts,sRef,eventId,justplay);
			} else if (typeof callback !== 'undefined') {
				callback({
					sRef: sRef, 
					eventId: eventId, 
					justplay: justplay,
					state: state,
					txt: txt
				});
			} else {
				alert( state ? tstr_timer_added : txt );
			}
		}
	);
}

/*
function addTimerEventPlay(sRef, eventId) {
	webapi_execute_result("/api/timeraddbyeventid?sRef=" + sRef + "&eventid=" + eventId + "&eit=0&disabled=0&justplay=1&afterevent=3",
		function(state,txt,conflicts) {
			if (!state && conflicts)
				TimerConflict(conflicts,sRef,eventId,True);
			else
				alert( state ? tstr_timer_added : txt );
		}
	);
}
*/

function addEditTimerEvent(sRef, eventId) {
	console.debug("addEditTimerEvent")

	let url="/api/event?sRef=" + sRef + "&idev=" + eventId;
	$.ajax({
		url: url,
		dataType: "json",
		success: function(result) { 
			if (typeof result !== 'undefined' && typeof result.event !== 'undefined') {
				if (result.event.timer) {
					editTimer(sRef, null, null, result.event.id);
				} else {
					addTimer(result.event);
				}
			}
			else
				alert(tstr_event_not_found);
		},
		error: function(data) {}
	});
}

function addAutoTimerEvent(sRef, sname, title ,begin, end) {
	
		at2add = {
			"name" : htmlEscape(title),
			"from" : begin,
			"to" : end,
			"sref" : sRef,
			"sname" : sname
		};

		lastcontenturl = '';
		
		if ($("#compressmepg").is(":visible"))
			CompressMEPG();

		if ($("#modaldialog").hasClass('ui-dialog-content')) {
			$("#modaldialog").dialog('destroy');
			$("#modaldialog").html('');
		}

		if ($("#eventdescription").hasClass('ui-dialog-content')) {
			$("#eventdescription").dialog('destroy');
			$("#eventdescription").html('');
		}
		
		load_maincontent('ajax/at');
}

function deleteTimer(sRef, begin, end, title) {
	let t = decodeURIComponent(title);
	if (confirm(tstr_del_timer + ": " + t) === true) {
		webapi_execute("/api/timerdelete?sRef=" + sRef + "&begin=" + begin + "&end=" + end, 
			function() { $('#'+begin+'-'+end).remove(); } 
		);
	}
}

function renameMovie(sRef, title) {
	let newname=prompt(tstr_ren_recording, title);
	if (newname && newname!=title){
		webapi_execute_movie("/api/movierename?sRef=" + sRef+"&newname="+newname);
		// TODO reload if success
	}
}

function deleteMovie(sRef, divid, title) {
	if (confirm(tstr_del_recording + ": " + title) === true) {
		webapi_execute_movie("/api/moviedelete?sRef=" + sRef,
			function (state) {
				if(state) 
					$('#' + divid).remove();
			}
		);
	}
}

function setOSD( statusinfo )
{

	let sref = statusinfo.currservice_serviceref;
	let station = statusinfo.currservice_station;

	current_ref = sref;
	current_name = station;
	
	if (station) {
		let stationA = station.replace(/'/g,"\\'");
		let stream = "<div id='osdicon'>";
		let streamtitle = tstr_stream + ": " + station + "'><i class='fa fa-desktop'></i></a>";
		let streamtitletrans = tstr_stream + " (" + tstr_transcoded + "): " + station + "'><i class='fa fa-mobile'></i></a>";
		let _osdch = "<span class='osdch'>" + station + "</span></a>&nbsp;&nbsp;";
		let _beginend = _osdch + statusinfo.currservice_begin + " - " + statusinfo.currservice_end + "&nbsp;&nbsp;";
		let desc = statusinfo.currservice_fulldescription;
		desc = desc.replace(/'/g,"\\'");

		if ((sref.indexOf("1:0:1") !== -1) || (sref.indexOf("1:134:1") !== -1)) {
			if (statusinfo.transcoding) {
				stream += "<a href='#' onclick=\"jumper8001('" + sref + "', '" + stationA + "')\"; title='" + streamtitle;
				stream += "<a href='#' onclick=\"jumper8002('" + sref + "', '" + stationA + "')\"; title='" + streamtitletrans;
			} else {
				stream += "<a target='_blank' href='/web/stream.m3u?ref=" + sref + "&name=" + stationA + "&fname=" + stationA + "' title='" + streamtitle;
			}
			stream +="</div>";
			$("#osd").html(stream + "<a href='#' onclick='load_maincontent(\"ajax/tv\");return false;'>" + _beginend + "<a style='text-decoration:none;' href=\"#\" onclick=\"open_epg_pop('" + sref + "')\" title='" + desc + "'>" + statusinfo.currservice_name + "</a>");
		} else if ((sref.indexOf("1:0:2") !== -1) || (sref.indexOf("1:0:A") !== -1) || (sref.indexOf("1:134:2") !== -1)) {
			stream += "<a target='_blank' href='/web/stream.m3u?ref=" + sref + "&name=" + stationA + "&fname=" + stationA + "' title='" + streamtitle;
			stream +="</div>";
			$("#osd").html(stream + "<a href='#' onclick='load_maincontent(\"ajax/radio\");return false;'>" + _beginend + "<a style='text-decoration:none;' href=\"#\" onclick=\"open_epg_pop('" + sref + "')\" title='" + desc + "'>" + statusinfo.currservice_name + "</a>");
		} else if (sref.indexOf("1:0:0") !== -1) {
			let fn = statusinfo.currservice_filename.replaceAll("'","%27").replaceAll("\"","%22");
			if (statusinfo.transcoding) {
				stream += "<a href='#' onclick=\"jumper80('" + fn + "')\"; title='" + streamtitle;
				stream += "<a href='#' onclick=\"jumper8003('" + fn + "')\"; title='" + streamtitletrans;
			} else {
				stream += "<a target='_blank' href='/web/ts.m3u?file=" + fn + "' title='" + streamtitle;
			}
			stream +="</div>";
			$("#osd").html(stream + _beginend + statusinfo.currservice_name);
		} else {
			$("#osd").html(_beginend + statusinfo.currservice_name);
		}
		$("#osd_bottom").html(statusinfo.currservice_description);
	} else {
		$("#osd").html(tstr_nothing_play);
		$("#osd_bottom").html('');
	}

}

function getStatusInfo() {

	$.ajax({
		url: '/api/statusinfo',
		dataType: "json",
		cache: false,
		success: function(statusinfo) { 
		// Set Volume
		$("#slider").slider("value", statusinfo.volume);
		$("#amount").val(statusinfo.volume);

// TODO: remove images
		
		// Set Mute Status
		if (statusinfo['muted'] == true) {
			mutestatus = 1;
			$("#volimage").attr("src","/images/volume_mute.png");
		} else {
			mutestatus = 0;
			$("#volimage").attr("src","/images/volume.png");
		}
		
		setOSD(statusinfo);
		
		let sb = '';
		let tit = tstr_standby;
		if (statusinfo.inStandby !== 'true') {
			sb=' checked';
			tit = tstr_on;
		}

		let status = "";
		if (statusinfo['isRecording'] == 'true') {
			status = "<a href='#' onclick='load_maincontent(\"ajax/timers\"); return false;'><div title='" + tstr_rec_status + statusinfo.Recording_list + "' class='led-box'><div class='led-red'></div></div></a>";
		}
		
		//status += "<div class='pwrbtncontout'><div class='pwrbtncont' title='" + tit + "'><label class='label pwrbtn'><input type='checkbox' "+sb+" id='pwrbtn' onchange='toggleStandby();return true;' /><div class='pwrbtn-control'></div></label></div></div>";
		
		status += "<a href='#' onclick='toggleStandby();return false'><img src='../images/ico_";
		if (statusinfo.inStandby == 'true') {
			status += "standby.png' title='" + tstr_on + "' alt='" + tstr_standby;
		} else {
			status += "on.png' title='" + tstr_standby + "' alt='" + tstr_on;
		}
		status += "' width='56' height='29' /></a>";
		
		$("#osd_status").html(status);
	} , error: function() {
		$("#osd, #osd_bottom").html("");
	}
	});
}

function grabScreenshot(mode) {
	$('#screenshotspinner').show();
	
	$('#screenshotimage').off('load').on('load', function(){
	  $('#screenshotspinner').hide();
	});

	if (mode != "auto") {
		screenshotMode = mode;
	} else {
		mode = screenshotMode;
	}
	timestamp = new Date().getTime();
	if (SSHelper.ssr_hd){
		$('#screenshotimage').attr("src",'/grab?format=jpg&mode=' + mode + '&t=' + timestamp);
	} else {
		$('#screenshotimage').attr("src",'/grab?format=jpg&r=720&mode=' + mode + '&t=' + timestamp);
	}
	if (mode == "lcd") {
		$('#screenshotimage').css("width", 'auto');
		$('#screenshotImageContainer').css("text-align", 'center');
	} else {
		$('#screenshotimage').css('width', '100%');
		$('#screenshotImageContainer').css("text-align", '');
	}
}

function sendMessage() {
	let text = $('#messageText').val();
	let type = $('#messageType').val();
	let timeout = $('#messageTimeout').val();

	$.ajax({
		url: '/api/message?text=' + text + '&type=' + type + '&timeout=' + timeout,
		dataType: "json",
		cache: false,
		success: function(result) { 
			$('#messageSentResponse').html(result.message);
			if(type==0)
			{
				MessageAnswerCounter=timeout;
				setTimeout(countdowngetMessage, 1000);
			}
		}
	});
}

function toggleMenu(name) {
	let expander_id = "#leftmenu_expander_" + name;
	let container_id = "#leftmenu_container_" + name;
	if ($(expander_id).hasClass("ui-icon-caret-1-w")) {
		$(expander_id).removeClass("ui-icon-caret-1-w");
		$(expander_id).addClass("ui-icon-caret-1-s");
		$(container_id).show('fast');
		webapi_execute("/api/expandmenu?name=" + name);
	}
	else {
		$(expander_id).addClass("ui-icon-caret-1-w");
		$(expander_id).removeClass("ui-icon-caret-1-s");
		$(container_id).hide('fast');
		webapi_execute("/api/collapsemenu?name=" + name);
	}
}

function toggleFullRemote() {
	$("#menucontainer").toggle();
	$("#remotecontainer").toggle();
}

function saveConfig(key, value, section) {
	$.ajax({ url: "/api/saveconfig?key=" + encodeURIComponent(key) + "&value=" + encodeURIComponent(value), cache: false, async: true, type: "POST"}).done(function() { 
		if (key == "config.usage.setup_level") {
			$("#content_container").load(lastcontenturl);
		}
		else {
			reloadConfigSection(section);
		}
	});
}

/* Timer management start */

function initTimerEdit(radio, callback) {

	let bottomhalf = function() {
		$('#dirname').find('option').remove().end();
		$('#dirname').append($("<option></option>").attr("value", "None").text("Default"));
		for (let id in _locations) {
			let loc = _locations[id];
			$('#dirname').append($("<option></option>").attr("value", loc).text(loc));
		}

		$('#tagsnew').html('');
		for (let id in _tags) {
			let tag = _tags[id];
			$('#tagsnew').append("<input type='checkbox' name='"+tag+"' value='"+tag+"' id='tag_"+tag+"'/><label for='tag_"+tag+"'>"+tag+"</label>");
		}

		$("#tagsnew > input").checkboxradio({icon: false});

		timeredit_initialized = true;
		callback();
	};

	initTimerBQ(radio, bottomhalf);
}

function initTimerEditBegin()
{
	$('#timerbegin').datetimepicker({
		
		timeText: tstr_time,
		hourText: tstr_hour,
		minuteText: tstr_minute,
		currentText: tstr_now,
		closeText: tstr_done,
		monthNames: [tstr_january, tstr_february, tstr_march, tstr_april, tstr_may, tstr_june, tstr_july, tstr_august, tstr_september, tstr_october, tstr_november, tstr_december],
		dayNames: [tstr_sunday, tstr_monday, tstr_tuesday, tstr_wednesday, tstr_thursday, tstr_friday, tstr_saturday, tstr_sunday],
		dayNamesMin: [tstr_su, tstr_mo, tstr_tu, tstr_we, tstr_th, tstr_fr, tstr_sa, tstr_su],
		
		dateFormat: 'dd.mm.yy',
		timeFormat: 'HH:mm',
		onClose: function(dateText, inst) {
			updateEvent();
			if ($('#timerend').val() != '' &&
				$(this).datetimepicker('getDate') > $('#timerend').datetimepicker('getDate')) {
					let begindate = new Date($(this).datetimepicker('getDate'));
					let enddate = new Date(begindate.getTime() + (60*60*1000));
					$('#timerend').datetimepicker('setDate', enddate);
			}
			else
				$('#errorbox').hide();
		}
	});
	
	$('#timerend').datetimepicker({
		timeText: tstr_time,
		hourText: tstr_hour,
		minuteText: tstr_minute,
		currentText: tstr_now,
		closeText: tstr_done,
		monthNames: [tstr_january, tstr_february, tstr_march, tstr_april, tstr_may, tstr_june, tstr_july, tstr_august, tstr_september, tstr_october, tstr_november, tstr_december],
		dayNames: [tstr_sunday, tstr_monday, tstr_tuesday, tstr_wednesday, tstr_thursday, tstr_friday, tstr_saturday, tstr_sunday],
		dayNamesMin: [tstr_su, tstr_mo, tstr_tu, tstr_we, tstr_th, tstr_fr, tstr_sa, tstr_su],
		
		dateFormat: 'dd.mm.yy',
		timeFormat: 'HH:mm',
		onClose: function(dateText, inst) {
			updateEvent();
			if (!timeredit_begindestroy && $('#timerbegin').val() != '' && 
				$('#timerbegin').datetimepicker('getDate') > $(this).datetimepicker('getDate')) {
					$('#error').text(tstr_start_after_end);
					$('#errorbox').show();
			}
			else
				$('#errorbox').hide();
		}
	});
}

function editTimer(serviceref, begin, end, evtid) {
	serviceref=decodeURI(serviceref);
	current_serviceref = serviceref;
	current_begin = begin;
	current_end = end;
	evtid = evtid || -1
	
	let radio = isRadio(serviceref);
	
	$('#cbtv').prop('checked',!radio);
	$('#cbradio').prop('checked',radio);
	
	let bottomhalf = function() {
	
	if (timeredit_begindestroy) {
		initTimerEditBegin();
		timeredit_begindestroy=false;
	}

	$.ajax({
		url: "/api/timerlist",
		dataType: "json",
		success: function(timers) {
			if (timers.result) {
				for (let id in timers.timers) {
					timer = timers.timers[id];
					if (timer.serviceref == serviceref &&
						( Math.round(timer.begin) == Math.round(begin) &&
						  Math.round(timer.end) == Math.round(end) ||
						  timer.eit == evtid
						)
					) {
							$('#timername').val(timer.name);
							$('#description').val(timer.description);
							$('#bouquet_select').val(timer.serviceref);
							$('#bouquet_select').trigger("chosen:updated");
							if(timer.serviceref !== $('#bouquet_select').val()) {
								$('#bouquet_select').append($("<option></option>").attr("value", timer.serviceref).text(timer.servicename));
								$('#bouquet_select').val(timer.serviceref);
							}
							$('#dirname').val(timer.dirname);
							if(timer.dirname !== $('#dirname').val()) {
								let current_location = "<option value='" + timer.dirname + "'>" + timer.dirname + "</option>";
								$('#dirname').append(current_location);
								$('#dirname').val(timer.dirname);
							}
							$('#enabled').prop("checked", timer.disabled == 0);
							$('#justplay').prop("checked", timer.justplay);
							$('#afterevent').val(timer.afterevent);
							$('#recordingtype').val(timer.recordingtype);
							$('#errorbox').hide();
							let flags=timer.repeated;
							for (let i=0; i<7; i++) {
								$('#day'+i).prop('checked', ((flags & 1)==1)).checkboxradio("refresh");
								flags >>= 1;
							}
							
							$('#tagsnew > input').prop('checked',false).checkboxradio("refresh");
							
							let tags = timer.tags.split(' ');
							for (let j=0; j<tags.length; j++) {
								let tag = tags[j].replace(/\(/g,'_').replace(/\)/g,'_').replace(/\'/g,'_');
								if (tag.length>0)
								{
									if($('#tag_'+tag).length)
									{
										$('#tag_'+tag).prop('checked', true).checkboxradio("refresh");
									}
									else
									{
										$('#tagsnew').append("<input type='checkbox' checked='checked' name='"+tag+"' value='"+tag+"' id='tag_"+tag+"'/><label for='tag_"+tag+"'>"+tag+"</label>");
							}
								}
							}
							$("#tagsnew > input").checkboxradio({icon: false});
							
							$('#timerbegin').datetimepicker('setDate', (new Date(Math.round(timer.begin) * 1000)));
							$('#timerend').datetimepicker('setDate', (new Date(Math.round(timer.end) * 1000)));
							
							let r = (timer.state === 2);
							// don't allow edit some fields if running
							if(r) {
								$('#timerbegin').datetimepicker('destroy');
								timeredit_begindestroy=true;
								$('#timerbegin').addClass('ui-state-disabled');
								$('#timername').addClass('ui-state-disabled');
								$("#dirname option").not(":selected").attr("disabled", "disabled");
								$("#bouquet_select option").not(":selected").attr("disabled", "disabled");
							} else {
								$('#timername').removeClass('ui-state-disabled');
								$('#timerbegin').removeClass('ui-state-disabled');
								$("#dirname option").removeAttr('disabled');
								$("#bouquet_select option").removeAttr('disabled');
							}
							$('#timerbegin').prop('readonly', r);
							$('#timername').prop('readonly',r);
							
							if (typeof timer.vpsplugin_enabled !== 'undefined')
							{
								$('#vpsplugin_enabled').prop("checked", timer.vpsplugin_enabled);
								$('#vpsplugin_safemode').prop("checked", !timer.vpsplugin_overwrite);
								$('#has_vpsplugin1').show();
								checkVPS();
							}
							else {
								$('#has_vpsplugin1').hide();
							}
							
							if (typeof timer.always_zap !== 'undefined')
							{
								//$('#always_zap1').show();
								$('#always_zap').prop("checked", timer.always_zap==1);
								$('#justplay').prop("disabled",timer.always_zap==1);
							} else {
								//$('#always_zap1').hide();
								$('#always_zap').prop("disabled", true);
							}

							if (typeof timer.pipzap !== 'undefined')
							{
								$('#pipzap').prop("disabled",false);
								$('#pipzap').prop("checked", timer.pipzap==1);
							} else {
								$('#pipzap').prop("disabled",true);
							}

							if (typeof timer.allow_duplicate !== 'undefined')
							{
								$('#allow_duplicate').prop("checked", timer.allow_duplicate==1);
							}

							if (typeof timer.marginafter !== 'undefined')
							{
								$('#margin_before').val(Math.round(timer.marginbefore/60));
								$('#margin_after').val(Math.round(timer.marginafter/60));
								$('#zap_margin_before').val(Math.round(timer.marginbefore/60));
								$('#zap_margin_after').val(Math.round(timer.marginafter/60));
							}

							if (typeof timer.hasendtime !== 'undefined')
							{
								$('#hasendtime').prop("checked", timer.hasendtime);
							}

							checkType();

							openTimerDlg(tstr_edit_timer + " - " + timer.name);
							
							break;
						}
				}
			}
		}
	});
	};
	
	if (!timeredit_initialized) {
		initTimerEdit(radio, bottomhalf);
	}
	else
	{
		let _chsref=$("#bouquet_select option:last").val();
		if (radio != isRadio(_chsref)) {
			initTimerEdit(radio, bottomhalf);
		} else {
			bottomhalf();
		} 
	}
	
}

function addTimer(evt,chsref,chname,top,isradio) {
	console.debug("addTimer")
	console.debug(evt, chsref, chname, top, isradio);
	current_serviceref = '';
	current_begin = -1;
	current_end = -1;
	servicename = '';

	let begin = -1;
	let end = -1;
	let serviceref = '';
	let title = '';
	let desc = '';
	let margin_before = 0;
	let margin_after = 0;

	let radio = (typeof isradio !== 'undefined');

	if (typeof evt !== 'undefined' && evt != '') {
		begin = evt.begin;
		end = evt.begin+evt.duration;
		serviceref = evt.sref;
		servicename = evt.channel;
		title = unEscape(evt.title);
		desc = unEscape(evt.shortdesc);
		margin_before = evt.recording_margin_before;
		margin_after = evt.recording_margin_after;
		radio = isRadio(serviceref);
	}

	let lch=$('#bouquet_select > optgroup').length;

	if (typeof chsref !== 'undefined')
		radio = isRadio(chsref);

	$('#cbtv').prop('checked',!radio);
	$('#cbradio').prop('checked',radio);

	let bottomhalf = function() {
	if (typeof chsref !== 'undefined' && typeof chname !== 'undefined') {
		serviceref = chsref;
		title = chname;
		if ($('#bouquet_select').val(chsref) === 'undefined') {
			console.debug("add missing serviceref to select: " + chsref + " - " + chname);
			$('#bouquet_select').append($("<option></option>").attr("value", serviceref).text(chname));
		}
	}

	$('#timername').val(title);
	$('#description').val(desc);
	$('#dirname').val("None");
	$('#enabled').prop("checked", true);
	$('#justplay').prop("checked", false);
	$('#allow_duplicate').prop("checked", true);
	$('#afterevent').val(3);
	$('#recordingtype').val("");
	$('#errorbox').hide();

	for (let i=0; i<7; i++) {
		$('#day'+i).prop('checked', false).checkboxradio('refresh');
	}
	
	$('#tagsnew > input').prop('checked',false).checkboxradio("refresh");

	let begindate = begin !== -1 ? new Date( (Math.round(begin) - margin_before*60) * 1000) : new Date();
	$('#timerbegin').datetimepicker('setDate', begindate);
	let enddate = end !== -1 ? new Date( (Math.round(end) + margin_after*60) * 1000) : new Date(begindate.getTime() + (60*60*1000));
	$('#timerend').datetimepicker('setDate', enddate);

	console.debug(serviceref)
	$('#bouquet_select').val(serviceref);
	$('#bouquet_select').trigger("chosen:updated");
	
	// TODO :check if needed
	/*
	 if (serviceref !== $('#bouquet_select').val() && typeof servicename !== 'undefined' && servicename != '') {
		$('#bouquet_select').append($("<option></option>").attr("value", serviceref).text(servicename));
		$('#bouquet_select').val(serviceref);
	}
	*/

	checkType();

	openTimerDlg(tstr_add_timer);
	};
	
	if (!timeredit_initialized || lch < 2) {
		initTimerEdit(radio, bottomhalf);
	}
	else
	{
		let _chsref=$("#bouquet_select option:last").val();
		if (radio != isRadio(_chsref)) {
			initTimerEdit(radio, bottomhalf);
		} else {
			bottomhalf();
		}
	}

}

function checkType() {

	let always_zap=$('#always_zap').is(':checked');
	if(always_zap)
		$('#justplay').prop("checked",false);
	$('#justplay').prop("disabled",always_zap);
	let justplay=$('#justplay').is(':checked');
	if (hasMargins) {
		if (justplay) {
			$('#hasendtime').show();
			$('#margins_zap').show();
			$('#margins_rec').hide();
			if ($('#hasendtime').is(':checked')) {
				$('#endtimes').show();
			}
			else {
				$('#endtimes').hide();
			}
		}
		else {
			$('#endtimes').show();
			$('#hasendtime').hide();
			$('#margins_rec').show();
			$('#margins_zap').hide();
		}
	}
	updateEvent();
}

function updateEvent()
{
	if(hasMargins)
	{
		var enddate = new Date($('#timerend').datetimepicker('getDate'));
		var begindate = new Date($('#timerbegin').datetimepicker('getDate'));
		var hasendtime = false;
		var	marginbefore = $('#margin_before').val();
		var	marginafter = $('#margin_after').val();

		if($('#justplay').is(':checked'))
		{
			hasendtime = $('#hasendtime').is(':checked');
			marginbefore = $('#zap_margin_before').val();
			marginafter = $('#zap_margin_after').val();
		}
		
		enddate = new Date(enddate.getTime() - marginafter*60000);
		begindate = new Date(begindate.getTime() + marginbefore*60000);

		let bd = $.datepicker.formatDate('dd.mm.yy', begindate);
		let ed = $.datepicker.formatDate('dd.mm.yy', enddate);

		let bdt = $.datepicker.formatTime('HH:mm', { hour: begindate.getHours(), minute: begindate.getMinutes()}, {})
		let edt = $.datepicker.formatTime('HH:mm', { hour: enddate.getHours(), minute: enddate.getMinutes()}, {})

		$('#eventinfo').html(bd + " " + bdt + " / " + ed + " " + edt);

	}

}

function openTimerDlg(title)
{
	$('#editTimerForm').dialog("open");
	$('#editTimerForm').dialog("option", "title", title);

}

/* Timer management end */

// Asks a question, onYes is called if the user agrees.
function askUser(title, text, yes, no, onYes) {
	let buttons = {};
	buttons[yes] = function() {
		$(this).dialog('close');
		onYes();
	};
	buttons[no] = function() { $(this).dialog('close'); };
	$('#modaldialog').empty().append($('<p>').text(text)).dialog({
		modal: true,
		title: title,
		autoOpen: true,
		width: 'auto',
		buttons: buttons,
		close: function() {
			$(this).dialog('destroy');
			$(this).empty();
		}
	});
}

/* Selects */

// onChange is optional, it is called after the user has changed the value.
function enhanceSelect(select, width, onChange) {
	$(select).chosen({disable_search_threshold: 10, no_results_text: "Oops, nothing found!", width: width + "px"}).on('change', onChange);
	$('.chosen-container .chosen-drop').addClass('ui-widget-content');
	if (theme === 'eggplant' || theme === 'vader') {
		$('.chosen-container .chosen-drop').css('background-image', 'none');
	}
}

// The options or the value were changed by a script.
function refreshSelect(select) {
	$(select).trigger("chosen:updated");
}

function showSelect(select, visible) {
	$('#' + select.id + '_chosen, #' + select.id + '-button').css('display', visible ? 'inline-block' : 'none');
}

// Shows the icon of every option.
function initSortMenu(select, onChange) {
	$.widget("custom.iconselectmenu", $.ui.selectmenu, {
		_renderItem: function(ul, item) {
			let wrapper = $("<div>", {text: item.label}).prepend(
				$("<span class='sortimg'>").append(
					$("<i>", {"class": "fa " + item.element.data("class")})
				)
			);
			return $("<li>").append(wrapper).appendTo(ul);
		}
	});
	$(select).iconselectmenu({change: function(event, ui) {
		onChange(ui.item.value);
	}}).addClass("ui-menu-icons");
}

function initMovieSort() {
	if ($("#moviesort").length === 0)
		return;
	initSortMenu(byId('moviesort'), function(value) {
		MLHelper.SortMovies(value);
		MLHelper.ChangeSort(value);
	});
	showMovieSort();
}

// Shows the icon of the current sorting on the button.
function showMovieSort() {
	let simg = $("#moviesort option:selected").data("class");
	if (simg) {
		$("#moviesort-button .ui-selectmenu-text").prepend(
			$("<span class='sortimg'>").append($("<i>", {"class": "fa " + simg}))
		);
	}
}

function InitAccordeon(obj)
{
	// init accordeon for jquery UI 1.8.x
	/*
	$(obj).accordion({
		active: false,
		change: function(event, ui) {
			ui.oldContent.empty();
			ui.oldContent.html(tstr_loading + " ...");
			ui.newContent.load(ui.newHeader.find('a').attr('id'));
		},
		autoHeight: false,
		collapsible: true
	});
	*/
	// init accordeon for jquery UI 1.11.x
	
	$(obj).accordion({
		active: true,
		animate: false,
		activate: function(event, ui) {
			ui.oldPanel.empty();
			ui.oldPanel.html(tstr_loading + " ...");
			ui.newPanel.load(ui.newHeader.find('a').attr('id'));
		},
		heightStyle: "content",
		collapsible: true
	});
	
}

function RefreshMEPG(mode)
{
	let full = ($("#compressmepg").is(":visible"));
	let bq = '';
	let lbq=GetLSValue('lastmbq_'+mode,'');
	if(lbq!='')
		bq= "&bref=" + lbq;
	$("#tvcontent").html(loadspinner).load('ajax/multiepg?epgmode=' + mode + bq,function() {
		if(full)
			ExpandMEPG();
	});
}

function ExpandMEPG()
{
	$("#expandmepg").hide();
	$("#compressmepg").show();
	$("#refreshmepg2").show();
	$("#header").hide();
	$("#leftmenu").hide();
	$('#content').css('margin-left', '5px');
	$('#tvcontentmain > #toolbar-header').hide();
	$("#tbl1body").height('100%');
	$("#tvcontent").css('height','100%');
	$("#tvcontentmain").css('height','950px');
	fixTableHeight();
}

function CompressMEPG()
{
	$("#refreshmepg").show();
	$("#expandmepg").show();
	$("#compressmepg").hide();
	$("#refreshmepg").show();
	$("#refreshmepg2").hide();
	$("#header").show();
	$("#leftmenu").show();
	$('#content').css('margin-left', '185px');
	$('#tvcontentmain > #toolbar-header').show();
	$("#tvcontent").css('height','730px');
	$("#tvcontentmain").css('height','800px');
	fixTableHeight();
}

//$(window).resize(function(){ mainresize(); });

function mainresize()
{
	console.log("WH" + $( window ).height() + "TVH" + $("#tvcontentmain").height());

	if($("#tvcontentmain")) {
		//$("#tvcontentmain").height($( window ).height()-220);
		try {fixTableHeight(); } catch(err) {}
	}
}

var mepgdirect=0;

function InitTVRadio(epgmode)
{

	let mode = (epgmode == 'radio') ? '?stype=radio':'';
	
	$('#btn0').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").html(loadspinner).load("ajax/current" +mode);
	});

	$('#btn5').click(function(){
		let bq = '';
		let lbq=GetLSValue('lastmbq_'+epgmode,'');
		if(lbq!='')
			bq= "&bref=" + lbq;
		$("#tvcontent").html(loadspinner).load('ajax/multiepg?epgmode='+epgmode+bq);
		$("#expandmepg").show();
		$("#refreshmepg").show();
	});

	$('#btn1').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").html(loadspinner).load("ajax/bouquets" + mode);
	});
	$('#btn2').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").html(loadspinner).load("ajax/providers" + mode);
	});
	$('#btn3').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").load("ajax/satellites" + mode);
	});
	$('#btn4').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").html(loadspinner).load("ajax/channels" + mode);
	});
	
	$("#tvbutton").controlgroup();

	let link = "ajax/bouquets" + mode;

	if (tv===true) {
		let parts=window.location.href.toLowerCase().split("#");
		if (parts[1] == 'tv') {
			if(parts[2] == 'mepg' || parts[2] == 'mepgfull')
			{
				mepgdirect=0;
				if(parts[2] == 'mepgfull')
					mepgdirect=1;
				$("#btn5").click();
				return;
			}
			else if (parts[2] == 'current')
			{
				$("#btn0").click();
				return;
			}
		}
	}
	
	$("#tvcontent").load("ajax/bouquets" + mode);
	
	if (theme == 'pepper-grinder')
		$("#tvcontent").addClass('ui-state-active');

}

function InitBouquets(tv)
{
	let mode="";
	if (tv===true) {
		$('#btn0').click(function(){
			$("#expandmepg").hide();
			$("#refreshmepg").hide();
			$("#tvcontent").html(loadspinner).load("ajax/current");
		});
	}
	else {
		mode= "?stype=radio";
		$('#btn0').click(function(){
			$("#expandmepg").hide();
			$("#refreshmepg").hide();
			$("#tvcontent").html(loadspinner).load("ajax/current"+ mode);
		});
	}
	
	$('#btn5').click(function(){
		let emode = (tv===true) ? 'tv':'radio';
		let bq = '';
		let lbq=GetLSValue('lastmbq_'+emode,'');
		if(lbq!='')
			bq= "&bref=" + lbq;
		$("#tvcontent").html(loadspinner).load('ajax/multiepg?epgmode='+emode+bq);
		$("#expandmepg").show();
		$("#refreshmepg").show();
	});
	
	$('#btn1').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").html(loadspinner).load("ajax/bouquets" + mode);
	});
	$('#btn2').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").html(loadspinner).load("ajax/providers" + mode);
	});
	$('#btn3').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").load("ajax/satellites" + mode);
	});
	$('#btn4').click(function(){
		$("#expandmepg").hide();
		$("#refreshmepg").hide();
		$("#tvcontent").html(loadspinner).load("ajax/channels" + mode);
	});
	
	$("#tvbutton").controlgroup();

	let link = "ajax/bouquets" + mode;

	if (tv===true) {
		let parts=window.location.href.toLowerCase().split("#");
		if (parts[1] == 'tv') {
			if(parts[2] == 'mepg' || parts[2] == 'mepgfull')
			{
				mepgdirect=0;
				if(parts[2] == 'mepgfull')
					mepgdirect=1;
				$("#btn5").click();
				return;
			}
			else if (parts[2] == 'current')
			{
				$("#btn0").click();
				return;
			}
		}
	}
	
	$("#tvcontent").load("ajax/bouquets" + mode);
	
	if (theme == 'pepper-grinder')
		$("#tvcontent").addClass('ui-state-active');
}

// obsolete
function ChangeTheme(theme)
{
	$.ajax({
		url: "api/settheme?theme=" + theme,
		success: function() {
			window.location.hash = '#settings';
			window.location.reload(true);
		}
	});
}

function reversetheme()
{
	return (theme=='pepper-grinder' || theme=='vader' || theme == 'smoothness' || theme == 'le-frog' || theme == 'mint-choc' || theme == 'humanity' || theme == 'eggplant' || theme == 'dot-luv' || theme == 'black-tie' );
}

function getHoverCls()
{
	return reversetheme() ? 'ui-state-active':'ui-state-hover';
}
function getActiveCls()
{
	return reversetheme() ? 'ui-state-hover':'ui-state-active';
}

function setHover(obj)
{
	let cls=getHoverCls();
	
	$(obj).hover(
		function(){ $(this).addClass(cls); },
		function(){ $(this).removeClass(cls); }
	);
}

// Opens or closes a description, the arrow shows its state.
function toggleDescription(description, icon) {
	let open = icon.classList.contains('ui-icon-caret-1-w');
	icon.classList.toggle('ui-icon-caret-1-w', !open);
	icon.classList.toggle('ui-icon-caret-1-s', open);
	description.getAnimations().forEach(function(x) { x.cancel(); });
	description.style.display = 'block';
	let style = getComputedStyle(description);
	let opened = { height: style.height, paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, overflow: 'hidden' };
	let closed = { height: '0px', paddingTop: '0px', paddingBottom: '0px', overflow: 'hidden' };
	description.animate(open ? [closed, opened] : [opened, closed], 200).onfinish = function() {
		if (!open)
			description.style.display = 'none';
	};
}

if (!window.__epgToggleBound) { // This file is loaded again when the EPG page is shown inside of the main page.
	window.__epgToggleBound = true;
	document.addEventListener('click', function(event) {
		let button = event.target.closest('.epg-toggle');
		if (button)
			toggleDescription(button.closest('.compactepg').querySelector('.epg-desc'), button.querySelector('i'));
	});
}

function setTMHover()
{
	let cls='ui-state-active';
	if (theme=='pepper-grinder') {
		$('.tm_row').removeClass('ui-state-default');
		$('.tm_row').addClass('ui-state-hover');
	}
	
	$('.tm_row').hover(
		function(){ $(this).addClass(cls); },
		function(){ $(this).removeClass(cls); }
	);
}

function SetSpinner()
{
	let spin = GetLSValue('spinner','fa-spinner');
	loadspinner = "<div id='spinner'><div class='fa " + spin + " fa-spin'></div></div>";
}

var SSHelperObj = function () {
	var self;
	var screenshotInterval = false;
	var ssr_i = 30;
	var ssr_hd = true;

	return {
		setup: function()
		{
			self = this;
			clearInterval(self.screenshotInterval);
			self.ssr_i = parseInt($('#ssr_i').val());
			self.ssr_hd = $('#ssr_hd').is(':checked');
			
			$('#screenshotbutton0').click(function(){testPipStatus(); grabScreenshot('all');});
			$('#screenshotbutton1').click(function(){testPipStatus(); grabScreenshot('video');});
			$('#screenshotbutton2').click(function(){testPipStatus(); grabScreenshot('osd');});
			$('#screenshotbutton3').click(function(){testPipStatus(); grabScreenshot('pip');});
			$('#screenshotbutton4').click(function(){testPipStatus(); grabScreenshot('lcd');});
			$("#screenshotrefreshbutton").click(function(){testPipStatus();});

			$('#screenshotbutton').controlgroup();
			$('#screenshotrefreshbutton').controlgroup();
			$('#ssr_i').val(self.ssr_i);
			$('#screenshotspinner').addClass(GetLSValue('spinner','fa-spinner'));

			$('#ssr_hd').change(function() {
				testPipStatus();
				self.ssr_hd = $('#ssr_hd').is(':checked');
				webapi_execute("/api/setwebconfig?screenshot_high_resolution=" + ( self.ssr_hd ? "true" : "false"));
				grabScreenshot('auto');
			});
		
			$('#ssr_i').change(function() {
				testPipStatus();
				let t = $('#ssr_i').val();
				webapi_execute("/api/setwebconfig?screenshot_refresh_time=" + t);
				self.ssr_i = parseInt(t);
				if($('#ssr_s').is(':checked'))
				{
					clearInterval(self.screenshotInterval);
					self.setSInterval();
				}
			});
			
			$('#ssr_s').change(function() {
				testPipStatus();
				let v = $('#ssr_s').is(':checked');
				if (v) {
					self.setSInterval();
				} else {
					clearInterval(self.screenshotInterval); 
				}
				webapi_execute("/api/setwebconfig?screenshot_refresh_auto=" + (v ? "true":"false"));
			});
		
			screenshotMode = 'all'; // reset on page reload
			grabScreenshot(screenshotMode);

			if($('#ssr_s').is(':checked')) {
				self.setSInterval();
			}

		},setSInterval: function()
		{
			self.screenshotInterval = setInterval( function() { testPipStatus(); grabScreenshot('auto'); }, (self.ssr_i+1)*1000);
		}
	};
};

var SSHelper = new SSHelperObj();

function editmovie(sref, mt, directory) {

	let url = "ajax/editmovie?sRef=" + sref;
	let title = tstr_edit_recording;
	let buttons = {};
	buttons[tstr_rename_recording] = function() { renameMovie(sref, mt);};
	buttons[tstr_save] = function() { editmovieAction(sref, directory);};
	buttons[tstr_cancel] = function() { $(this).dialog("close");};

	$.ajax({
		url: url,
		success: function(data) {
			$("#modaldialog").html(data).dialog({
				modal:true,
				title:title,
				autoOpen:true,
				width:'auto',
				buttons: buttons,
				close: function(event, ui) { 
					$(this).dialog('destroy');
					$("#modaldialog").html('');
				}
			});
		}
	});

}

function editmovieAction(sref, directory) {

	let title = $('#movieTitle').val();
	if(title == undefined || title == "")
	{
		$("#modaldialog").dialog("close");
		return;
	}

	const urldata = {
		sRef: decodeURI(sref),
		desc: $('#movieDescription').val(),
		title: title
	};

	$.ajax({
		url: "/api/movieinfo",
		dataType: "json",
		cache: false,
		data: urldata,
		success: function(result) { 
			if (result.result)
			{
				$("#modaldialog").dialog("close");
				load_maincontent_spin('ajax/movies?dirname='+directory);
			}
			else
				$('#movieResponse').html(result.resulttext);
		}
	});
}	
