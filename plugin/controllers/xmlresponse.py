##########################################################################
# OpenWebif: XML responses of /web/... and /bouqueteditor/web/...
##########################################################################
# Copyright (C) 2026 jbleyel and E2OpenPlugins
#
# This program is free software; you can redistribute it and/or modify it
# under the terms of the GNU General Public License as published by
# the Free Software Foundation; either version 3 of the License, or
# (at your option) any later version.
##########################################################################

# Every response is a function that gets the data of the request and returns
# the XML as string. They are listed in XML_RESPONSES at the end of this file.
#
# Apps depend on this output. Do not change tags, their order or the whitespace.

from datetime import datetime, timezone

HEADER = '<?xml version="1.0" encoding="UTF-8"?>\n'


def xmlText(value):  # Only & < > are escaped.
	return "" if value is None else str(value).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def xmlTextNone(value):  # Some fields show "None" if there is no value.
	return xmlText(str(value))


class Block:
	"""
	A block of XML with a fixed layout.

	Args:
		* indent: number of tabs in front of the outer tag
		* tag: the outer tag, None for only the fields
		* fields: one line each
			"name": the tag is "e2" and the name, <e2name>...</e2name>
			(tag, key): the tag has another name
			(tag, key, function): the function converts the value to text
			Any other string is used as it is, with {key} for each value.
	"""

	def __init__(self, indent, tag, *fields):
		tabs = "\t" * indent
		inner = f"{tabs}\t" if tag else tabs
		lines = []
		self.values = []
		for field in fields:
			if isinstance(field, str) and field.isidentifier():
				field = (f"e2{field}", field)
			if isinstance(field, str):
				line = ""
				while "{" in field:
					text, field = field.split("{", 1)
					key, field = field.split("}", 1)
					line += f"{text.replace('%', '%%')}%s"
					self.values.append((key, xmlText))
				line += field.replace("%", "%%")
			else:
				line = f"<{field[0]}>%s</{field[0]}>"
				self.values.append((field[1], field[2] if len(field) > 2 else xmlText))
			lines.append(f"{inner}{line}\n")
		if tag:
			lines = [f"{tabs}<{tag}>\n", *lines, f"{tabs}</{tag}>\n"]
		self.layout = "".join(lines)

	def __call__(self, data):
		try:
			return self.layout % tuple([convert(data[key]) for key, convert in self.values])
		except (IndexError, KeyError, TypeError):  # A missing value is empty.
			return self.layout % tuple([self.getValue(data, key, convert) for key, convert in self.values])

	def getValue(self, data, key, convert):
		try:
			value = data[key]
		except (IndexError, KeyError, TypeError):
			value = ""
		return convert(value)


def joinBlocks(block, items):
	return "".join([block(x) for x in items or ()])


def blockResponse(block):
	return lambda data: f"{HEADER}{block(data)}"


def listResponse(tag, key, block):
	return lambda data: f"{HEADER}<{tag}>\n{joinBlocks(block, data.get(key))}</{tag}>\n"


# Fields used by more than one response

SERVICE_FIELDS = ("servicereference", "servicename")

MOVIE_FIELDS = (
	("e2servicereference", "fullname"),
	("e2title", "eventname"),
	"description",
	("e2descriptionextended", "descriptionExtended"),
	"servicename",
	("e2time", "recordingtime"),
	"length",
	"tags",
	"filename",
	"filesize"
)

VIDEO_FIELDS = (
	("e2videowidth", "width"),
	("e2videoheight", "height"),
	"<e2servicevideosize>{width}x{height}</e2servicevideosize>"
)

PID_FIELDS = ("apid", "vpid", "pcrpid", "pmtpid", "txtpid", "tsid", "onid", "sid")

VERSION_FIELDS = (
	("e2oeversion", "oever"),
	("e2enigmaversion", "enigmaver"),
	("e2distroversion", "imagedistro"),
	("e2imageversion", "imagever"),
	"driverdate",
	("e2webifversion", "webifver"),
	("e2fpversion", "fp_version", xmlTextNone)
)

LOCATION = Block(1, None, "<e2location>{location}</e2location>")


# EPG

EVENT = Block(
	1, "e2event",
	("e2eventid", "id", xmlTextNone),
	("e2eventstart", "begin_timestamp", xmlTextNone),
	("e2eventduration", "duration_sec", xmlTextNone),
	("e2eventcurrenttime", "now_timestamp", xmlTextNone),
	("e2eventtitle", "title", xmlTextNone),
	("e2eventdescription", "shortdesc", xmlTextNone),
	("e2eventdescriptionextended", "longdesc", xmlTextNone),
	("e2eventservicereference", "sref"),
	("e2eventservicename", "sname"),
	'<e2eventgenre id="{genreid}">{genre}</e2eventgenre>'
)


def eventList(data):
	events = data if isinstance(data, list) else data.get("events")  # epgsimilar returns only the list.
	return f"{HEADER}<e2eventlist>\n{joinBlocks(EVENT, events)}</e2eventlist>\n"


XMLTV_CHANNEL = Block(
	1, None,
	'<channel id="{servicereference}">',
	"\t<display-name>{servicename}</display-name>",
	"</channel>"
)


def epgXMLTV(data):
	def getTime(timestamp):
		return datetime.fromtimestamp(timestamp, timezone.utc).astimezone().strftime("%Y%m%d%H%M%S %z")

	lang = xmlText(data.get("lang"))
	result = [
		HEADER,
		'<tv source-info-url="https://github.com/oe-alliance/OpenWebif" source-info-name="OpenWebif">\n',
		joinBlocks(XMLTV_CHANNEL, data.get("services"))
	]
	for event in data.get("events") or ():
		begin = event["begin_timestamp"]
		result.append(
			f'\t<programme start="{getTime(begin)}" stop="{getTime(begin + event["duration_sec"])}" channel="{xmlText(event["sref"])}">\n'
			f'\t\t<title lang="{lang}">{xmlTextNone(event["title"])}</title>\n'
			f'\t\t<sub-title lang="{lang}">{xmlTextNone(event["shortdesc"])}</sub-title>\n'
			f'\t\t<desc lang="{lang}">{xmlTextNone(event["longdesc"])}</desc>\n'
		)
		if event["genreid"] != 0:
			result.append(f'\t\t<category lang="{lang}" id="{xmlText(event["genreid"])}">{xmlText(event["genre"])}</category>\n')
		result.append("\t</programme>\n")
	result.append("</tv>\n")
	return "".join(result)


# Current service

CURRENT_SERVICE = Block(
	1, "e2service",
	("e2servicereference", "ref"),
	("e2servicename", "name"),
	("e2providername", "provider"),
	*VIDEO_FIELDS,
	("e2iswidescreen", "iswidescreen", lambda value: f"\n{'1' if value else '0'}\t\t"),
	*PID_FIELDS
)

CURRENT_EVENT = Block(
	2, "e2event",
	("e2eventservicereference", "sref"),
	("e2eventservicename", "sname"),
	("e2eventprovidername", "provider"),
	("e2eventid", "id"),
	("e2eventname", "title"),
	("e2eventtitle", "title"),
	("e2eventdescription", "shortdesc"),
	("e2eventstart", "begin_timestamp"),
	("e2eventduration", "duration_sec"),
	("e2eventremaining", "remaining"),
	("e2eventcurrenttime", "now_timestamp"),
	("e2eventdescriptionextended", "longdesc"),
	'<e2eventgenre id="{genreid}">{genre}</e2eventgenre>'
)


def currentService(data):
	return (
		f"{HEADER}<e2currentserviceinformation>\n"
		f"{CURRENT_SERVICE(data['info'])}"
		f"\t<e2eventlist>\n{CURRENT_EVENT(data['now'])}{CURRENT_EVENT(data['next'])}\t</e2eventlist>\n"
		"</e2currentserviceinformation>\n"
	)


# Services

SUBSERVICE = Block(3, "e2service", *SERVICE_FIELDS)
BOUQUET_SERVICE = Block(2, "e2service", *SERVICE_FIELDS)
BOUQUET_NAME = Block(3, None, *SERVICE_FIELDS)


def allServices(data):
	result = [f"{HEADER}<e2servicelistrecursive>\n"]
	for service in data.get("services") or ():
		subservices = service.get("subservices")
		if subservices:
			result.append(f"\t\t<e2bouquet>\n{BOUQUET_NAME(service)}\t\t\t<e2servicelist>\n{joinBlocks(SUBSERVICE, subservices)}\t\t\t</e2servicelist>\n\t\t</e2bouquet>\n")
		else:
			result.append(BOUQUET_SERVICE(service))
	result.append("</e2servicelistrecursive>\n")
	return "".join(result)


# Movies

MOVIE = Block(2, "e2movie", *MOVIE_FIELDS)


def locationList(locations):
	return "".join([LOCATION({"location": x}) for x in locations or ()])


def movieList(data):
	return (
		f"{HEADER}<e2movielist>\n"
		f"{joinBlocks(MOVIE, data.get('movies'))}"
		f"\t<e2locations>\n{locationList(data.get('bookmarks'))}\t</e2locations>\n"
		"</e2movielist>\n"
	)


def tagList(data):
	tags = "".join([f"\t\t<e2tag>{xmlText(x)}</e2tag>\n" for x in data.get("tags") or ()])
	return f"{HEADER}<e2tags>\n{tags}</e2tags>\n"


# Box

ABOUT_VERSION = Block(2, None, *VERSION_FIELDS, "model")
ABOUT_NETWORK = Block(2, None, ("e2lanmac", "mac"), ("e2landhcp", "dhcp"), ("e2lanip", "ip"), ("e2lanmask", "mask"), ("e2langw", "gw"))
ABOUT_HDD = Block(2, "e2hddinfo", ("model", "model"), ("capacity", "capacity"), ("free", "free"), ("mount", "mount"))
ABOUT_TUNER = Block(3, "e2nim", ("name", "name"), ("type", "type"), ("live", "live"), ("rec", "rec"))
ABOUT_SERVICE = Block(
	2, None,
	("e2servicename", "name"),
	("e2servicenamespace", "namespace"),
	("e2serviceaspect", "aspect"),
	("e2serviceprovider", "provider"),
	*VIDEO_FIELDS,
	*PID_FIELDS
)


def about(data):
	info = data["info"]
	result = [f"{HEADER}<e2abouts>\n\t<e2about>\n", ABOUT_VERSION(info)]
	if info.get("ifaces"):
		result.append(ABOUT_NETWORK(info["ifaces"][0]))
	if info.get("hdd"):
		result.append(ABOUT_HDD(info["hdd"][0]))
	if info.get("tuners"):
		result.append(f"\t\t<e2tunerinfo>\n{joinBlocks(ABOUT_TUNER, info['tuners'])}\t\t</e2tunerinfo>\n")
	result.append(ABOUT_SERVICE(data["service"]))
	result.append("\t</e2about>\n</e2abouts>\n")
	return "".join(result)


DEVICE_VERSION = Block(1, None, *VERSION_FIELDS, ("e2devicename", "model"))
DEVICE_TUNER = Block(2, "e2frontend", "name", ("e2model", "type"))
DEVICE_NETWORK = Block(2, "e2interface", "name", "mac", "dhcp", "ip", ("e2gateway", "gw"), ("e2netmask", "mask"))
DEVICE_HDD = Block(2, "e2hdd", "model", "capacity", "free", "mount")


def deviceInfo(data):
	return (
		f"{HEADER}<e2deviceinfo>\n"
		f"{DEVICE_VERSION(data)}"
		f"\t<e2frontends>\n{joinBlocks(DEVICE_TUNER, data.get('tuners'))}\t</e2frontends>\n"
		f"\t<e2network>\n{joinBlocks(DEVICE_NETWORK, data.get('ifaces'))}\t</e2network>\n"
		f"\t<e2hdds>\n{joinBlocks(DEVICE_HDD, data.get('hdd'))}\t</e2hdds>\n"
		"</e2deviceinfo>\n"
	)


# Single results

MEDIAPLAYER_TRACK = Block(
	1, "e2currenttrack",
	"artist",
	"title",
	"album",
	"year",
	"genre",
	("e2coverfile", "coverArt")
)
MOVIE_DETAILS = Block(1, "e2movie", *MOVIE_FIELDS)
PROTECTION = Block(
	1, "e2serviceprotection",
	("e2serviceprotectionconfigured", "Configured"),
	("e2serviceprotectiontype", "Type"),
	("e2serviceprotectionsetuppinactive", "SetupPinActive"),
	("e2serviceprotectionsetuppin", "SetupPin")
)
SERVICE_PLAYABLE = Block(0, "e2serviceplayable", "servicereference", ("e2isplayable", "isplayable", xmlTextNone))
SIMPLE_RESULT = Block(0, "e2simplexmlresult", ("e2state", "result"), ("e2statetext", "message"))
VOLUME = Block(0, "e2volume", "result", ("e2resulttext", "message"), "current", ("e2ismuted", "ismute"))


# The name is the last part of the address: /web/<name>
# The bouquet editor uses the whole address.
XML_RESPONSES = {
	"about": about,
	"allservices": listResponse("e2servicelist", "services", BOUQUET_SERVICE),
	"bouqueteditor/web/getprotectionsettings": lambda data: f"{HEADER}<e2protection>\n{PROTECTION(data.get('ps'))}</e2protection>\n",
	"bouqueteditor/web/getservices": listResponse("e2servicelist", "services", Block(
		1, "e2service",
		*SERVICE_FIELDS,
		("e2serviceisgroup", "isgroup"),
		("e2serviceismarker", "ismarker"),
		("e2serviceisprotected", "isprotected")
	)),
	"bouquets": listResponse("e2servicelist", "bouquets", Block(1, "e2service", ("e2servicereference", 0), ("e2servicename", 1))),
	"currenttime": blockResponse(Block(0, "e2currenttime", "{time}")),
	"deviceinfo": deviceInfo,
	"epgxmltv": epgXMLTV,
	"external": listResponse("e2webifexternals", "plugins", Block(1, "e2webifexternal", ("e2path", 0), ("e2name", 2), ("e2externalversion", 3))),
	"getallservices": allServices,
	"getaudiotracks": listResponse("e2audiotracklist", "tracklist", Block(
		2, "e2audiotrack",
		("e2audiotrackdescription", "description"),
		("e2audiotrackid", "index"),
		("e2audiotrackpid", "pid"),
		("e2audiotrackactive", "active")
	)),
	"getcurrent": currentService,
	"getcurrlocation": lambda data: f"{HEADER}<e2locations>\n{LOCATION(data)}</e2locations>\n",
	"getlocations": lambda data: f"{HEADER}<e2locations>\n{locationList(data.get('locations'))}</e2locations>\n",
	"mediaplayercurrent": lambda data: f"{HEADER}<e2mediaplayercurrent>\n{MEDIAPLAYER_TRACK(data)}</e2mediaplayercurrent>\n",
	"mediaplayerfindfile": listResponse("e2findfile", "files", Block(1, "e2file", ("e2name", "name", xmlTextNone), ("e2path", "path", xmlTextNone))),
	"mediaplayerlist": listResponse("e2filelist", "files", Block(
		1, "e2file",
		("e2servicereference", "servicereference", xmlTextNone),
		"isdirectory",
		("e2root", "root", xmlTextNone)
	)),
	"moviedetails": lambda data: f"{HEADER}{MOVIE_DETAILS(data.get('movie'))}",
	"movielist": movieList,
	"powerstate": blockResponse(Block(0, "e2powerstate", ("e2instandby", "instandby", lambda value: f"\n{'true' if value else 'false'}\t"))),
	"remotecontrol": blockResponse(Block(0, "e2remotecontrol", "result", ("e2resulttext", "message"))),
	"selectaudiotrack": lambda data: f"{HEADER}<e2result>\n\t{'Success' if data.get('result') == True else 'Error'}\n</e2result>\n",  # noqa: E712
	"servicelistplayable": listResponse("e2servicelistplayable", "services", Block(1, "e2serviceplayable", "servicereference", ("e2isplayable", "isplayable", xmlTextNone))),
	"serviceplayable": lambda data: f"{HEADER}{SERVICE_PLAYABLE(data.get('service'))}",
	"settings": listResponse("e2settings", "settings", Block(1, "e2setting", ("e2settingname", 0), ("e2settingvalue", 1))),
	"sleeptimer": blockResponse(Block(0, "e2sleeptimer", "enabled", "minutes", "action", ("e2text", "message"))),
	"timerlist": listResponse("e2timerlist", "timers", Block(
		1, "e2timer",
		("e2servicereference", "serviceref"),
		"servicename",
		"eit",
		"name",
		"description",
		"descriptionextended",
		"disabled",
		("e2timebegin", "begin"),
		("e2timeend", "end"),
		"duration",
		"startprepare",
		"justplay",
		"afterevent",
		("e2location", "dirname"),
		"tags",
		"logentries",
		"filename",
		"backoff",
		"nextactivation",
		"firsttryprepare",
		"state",
		"repeated",
		"dontsave",
		("e2cancled", "cancelled"),
		"toggledisabled",
		"toggledisabledimg",
		("e2alwayszap", "always_zap"),
		"pipzap"
	)),
	"tunersignal": blockResponse(Block(
		0, "e2frontendstatus",
		"<e2snrdb>{snr_db} dB</e2snrdb>",
		"<e2snr>{snr} %</e2snr>",
		"ber",
		"<e2acg>{agc} %</e2acg>"
	)),
	"vol": lambda data: f"{HEADER.replace('UTF-8', 'utf-8')}{VOLUME(data)}",
	**dict.fromkeys(("epgbouquet", "epgmulti", "epgnext", "epgnow", "epgnownext", "epgsearch", "epgservice", "epgservicenext", "epgservicenow", "epgsimilar"), eventList),
	**dict.fromkeys(("getservices", "parentcontrollist", "streamsubservices", "subservices"), listResponse("e2servicelist", "services", Block(1, "e2service", *SERVICE_FIELDS))),
	**dict.fromkeys(("gettags", "movietags"), tagList),
	**dict.fromkeys((
		"addlocation", "loadepg", "mediaplayeradd", "mediaplayercmd", "mediaplayerload", "mediaplayerplay", "mediaplayerremove", "mediaplayerwrite", "message",
		"messageanswer", "moviedelete", "moviemove", "movierename", "pluginlistread", "recordnow", "removelocation", "saveepg", "servicelistreload", "timeradd",
		"timeraddbyeventid", "timerchange", "timercleanup", "timerdelete", "timerlistwrite", "timertogglestatus", "tvbrowser", "zap"
	), blockResponse(SIMPLE_RESULT))
}
