# OpenWebif API

Apps and scripts can control the box with simple HTTP requests, for example `http://box/api/statusinfo`.

## Basics

Most endpoints exist twice. `/api/<name>` returns JSON and `/web/<name>` returns XML, made for apps of the old web interface. Both do the same, but the answers do not always have the same details.

* Parameters are part of the address, for example `/api/zap?sRef=1:0:19:283D:3FB:1:C00000:0:0:0:`. Encode special characters.
* A service reference identifies a channel, a bouquet or a movie. `getservices` returns them.
* Times are Unix timestamps in seconds.
* If a command fails, `result` is `false` and `message` tells the reason. In XML these are `e2state` and `e2statetext`.
* If a password is set for the web interface, use HTTP basic authentication.

AutoTimer and EPGRefresh have their own API in `/autotimer` and `/epgrefresh`, it belongs to the plugins.

## General information

### about

Hardware, software, tuners, network, disks and the running service.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<e2abouts>
    <e2about>
        <e2oeversion>oe-alliance 5.2</e2oeversion>
        <e2enigmaversion>2023-01-21</e2enigmaversion>
        <e2distroversion>Openatv</e2distroversion>
        <e2imageversion>7.2</e2imageversion>
        <e2driverdate>3.14.28-20160808.r0</e2driverdate>
        <e2webifversion>OWIF 2.0.3</e2webifversion>
        <e2fpversion>0</e2fpversion>
        <e2model>Solo4K</e2model>
        <e2lanmac>00:11:22:33:44:55</e2lanmac>
        <e2landhcp>True</e2landhcp>
        <e2lanip>192.168.0.8</e2lanip>
        <e2lanmask>255.255.255.0</e2lanmask>
        <e2langw>192.168.0.1</e2langw>
        <e2hddinfo>
            <model>ATA(ST2000LM003 HN-M)</model>
            <capacity>1.82 TB</capacity>
            <free>1405.121 GB</free>
        </e2hddinfo>
        <e2tunerinfo>
            <e2nim>
                <name>Tuner A</name>
                <type>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner B</name>
                <type>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner C</name>
                <type>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner D</name>
                <type>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner E</name>
                <type>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner F</name>
                <type>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner G</name>
                <type>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner H</name>
                <type>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner I</name>
                <type>Vuplus DVB-T NIM(TT3L10) (DVB-T2)</type>
            </e2nim>
            <e2nim>
                <name>Tuner J</name>
                <type>Vuplus DVB-T NIM(TT3L10) (DVB-T2)</type>
            </e2nim>
        </e2tunerinfo>
        <e2servicename>tagesschau24 HD</e2servicename>
        <e2servicenamespace>12582912</e2servicenamespace>
        <e2serviceaspect>3</e2serviceaspect>
        <e2serviceprovider>ARD</e2serviceprovider>
        <e2videowidth>1280</e2videowidth>
        <e2videoheight>720</e2videoheight>
        <e2servicevideosize>1280x720</e2servicevideosize>
        <e2apid>5406</e2apid>
        <e2vpid>5401</e2vpid>
        <e2pcrpid>5401</e2pcrpid>
        <e2pmtpid>5400</e2pmtpid>
        <e2txtpid>5404</e2txtpid>
        <e2tsid>1039</e2tsid>
        <e2onid>1</e2onid>
        <e2sid>10375</e2sid>
    </e2about>
</e2abouts>
```

```json
{
    "info": {
        "fp_version": 0,
        "tuners": [
            {
                "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
                "name": "Tuner A"
            },
            {
                "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
                "name": "Tuner B"
            },
            {
                "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
                "name": "Tuner C"
            },
            {
                "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
                "name": "Tuner D"
            },
            {
                "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
                "name": "Tuner E"
            },
            {
                "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
                "name": "Tuner F"
            },
            {
                "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
                "name": "Tuner G"
            },
            {
                "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
                "name": "Tuner H"
            },
            {
                "type": "Vuplus DVB-T NIM(TT3L10) (DVB-T2)",
                "name": "Tuner I"
            },
            {
                "type": "Vuplus DVB-T NIM(TT3L10) (DVB-T2)",
                "name": "Tuner J"
            }
        ],
        "uptime": "1:20",
        "enigmaver": "2023-01-21",
        "driverdate": "3.14.28-20160808.r0",
        "imagever": "7.2",
        "ifaces": [
            {
                "gw": "192.168.0.1",
                "mac": "00:11:22:33:44:55",
                "name": "eth0",
                "firstpublic": null,
                "ip": "192.168.0.8",
                "dhcp": true,
                "v4prefix": 24,
                "ipv6": "keine\/reines IPv4-Netzwerk",
                "mask": "255.255.255.0"
            }
        ],
        "brand": "Vu+",
        "boxtype": "solo4k",
        "machinebuild": "solo4k",
        "kinopoisk": false,
        "imagedistro": "Openatv",
        "oever": "oe-alliance 5.2",
        "hdd": [
            {
                "model": "ATA(ST2000LM003 HN-M)",
                "capacity": "1.82 TB",
                "labelled_capacity": "2 TB",
                "free": "1405.121 GB"
            },
            {
                "model": "WD(Elements 10B8)",
                "capacity": "1.82 TB",
                "labelled_capacity": "2 TB",
                "free": "573.270 GB"
            }
        ],
        "mem1": "2067980 kB",
        "mem2": "776176 kB",
        "chipset": "7376",
        "model": "Solo4K",
        "transcoding": true,
        "webifver": "OWIF 2.0.3",
        "kernelver": "3.14.28"
    },
    "service": {
        "onid": 1,
        "txtpid": 5404,
        "pmtpid": 5400,
        "name": "tagesschau24 HD",
        "tsid": 1039,
        "pcrpid": 5401,
        "sid": 10375,
        "namespace": 12582912,
        "height": 720,
        "apid": 5406,
        "width": 1280,
        "result": true,
        "aspect": 3,
        "provider": "ARD",
        "ref": "1:0:19:2887:40F:1:C00000:0:0:0:",
        "vpid": 5401,
        "iswidescreen": true
    }
}
```

### statusinfo

Short status of the box: running service and event, volume, standby and recordings.

```json
{
    "inStandby": "false",
    "currservice_begin": "10:00",
    "muted": false,
    "isRecording": "false",
    "currservice_station": "tagesschau24 HD",
    "currservice_serviceref": "1:0:19:2887:40F:1:C00000:0:0:0:",
    "volume": 90,
    "currservice_fulldescription": "Tagesschau-Nachrichten\n10:00 - 10:30\n\nDas Wichtigste aus Politik, Wirtschaft, Kultur, Sport und Wissenschaft. Korrespondenten der ARD sorgen f\u00fcr schnelle und pr\u00e4zise News.\nProduziert in HD",
    "currservice_name": "Tagesschau-Nachrichten",
    "currservice_filename": "",
    "transcoding": true,
    "currservice_end": "10:30",
    "currservice_description": ""
}
```

### deviceinfo

Hardware, software, tuners, network and disks, similar to `about`.

```xml
<e2deviceinfo>
	<e2oeversion>oe-alliance 5.2</e2oeversion>
	<e2enigmaversion>2023-01-21</e2enigmaversion>
	<e2distroversion>Openatv</e2distroversion>
	<e2imageversion>7.2</e2imageversion>
	<e2driverdate>3.14.28-20160808.r0</e2driverdate>
	<e2webifversion>OWIF 2.0.3</e2webifversion>
	<e2fpversion>0</e2fpversion>
	<e2devicename>Solo4K</e2devicename>
	<e2frontends>
		<e2frontend>
			<e2name>Tuner A</e2name>
			<e2model>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner B</e2name>
			<e2model>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner C</e2name>
			<e2model>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner D</e2name>
			<e2model>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner E</e2name>
			<e2model>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner F</e2name>
			<e2model>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner G</e2name>
			<e2model>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner H</e2name>
			<e2model>Vuplus DVB-S NIM(7376 FBC) (DVB-S2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner I</e2name>
			<e2model>Vuplus DVB-T NIM(TT3L10) (DVB-T2)</e2model>
		</e2frontend>
		<e2frontend>
			<e2name>Tuner J</e2name>
			<e2model>Vuplus DVB-T NIM(TT3L10) (DVB-T2)</e2model>
		</e2frontend>
	</e2frontends>
	<e2network>
		<e2interface>
			<e2name>eth0</e2name>
			<e2mac>00:11:22:33:44:55</e2mac>
			<e2dhcp>True</e2dhcp>
			<e2ip>192.168.0.8</e2ip>
			<e2gateway>192.168.0.1</e2gateway>
			<e2netmask>255.255.255.0</e2netmask>
		</e2interface>
	</e2network>
	<e2hdds>
		<e2hdd>
			<e2model>ATA(ST2000LM003 HN-M)</e2model>
			<e2capacity>1.82 TB</e2capacity>
			<e2free>1405.121 GB</e2free>
		</e2hdd>
		<e2hdd>
			<e2model>WD(Elements 10B8)</e2model>
			<e2capacity>1.82 TB</e2capacity>
			<e2free>573.270 GB</e2free>
		</e2hdd>
	</e2hdds>
</e2deviceinfo>
```

```json
{
    "fp_version": 0,
    "tuners": [
        {
            "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
            "name": "Tuner A"
        },
        {
            "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
            "name": "Tuner B"
        },
        {
            "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
            "name": "Tuner C"
        },
        {
            "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
            "name": "Tuner D"
        },
        {
            "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
            "name": "Tuner E"
        },
        {
            "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
            "name": "Tuner F"
        },
        {
            "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
            "name": "Tuner G"
        },
        {
            "type": "Vuplus DVB-S NIM(7376 FBC) (DVB-S2)",
            "name": "Tuner H"
        },
        {
            "type": "Vuplus DVB-T NIM(TT3L10) (DVB-T2)",
            "name": "Tuner I"
        },
        {
            "type": "Vuplus DVB-T NIM(TT3L10) (DVB-T2)",
            "name": "Tuner J"
        }
    ],
    "uptime": "6:01",
    "enigmaver": "2023-01-21",
    "driverdate": "3.14.28-20160808.r0",
    "imagever": "7.2",
    "ifaces": [
        {
            "gw": "192.168.0.1",
            "mac": "00:11:22:33:44:55",
            "name": "eth0",
            "firstpublic": null,
            "ip": "192.168.0.8",
            "dhcp": true,
            "v4prefix": 24,
            "ipv6": "keine\/reines IPv4-Netzwerk",
            "mask": "255.255.255.0"
        }
    ],
    "brand": "Vu+",
    "boxtype": "solo4k",
    "machinebuild": "solo4k",
    "kinopoisk": false,
    "imagedistro": "Openatv",
    "oever": "oe-alliance 5.2",
    "hdd": [
        {
            "model": "ATA(ST2000LM003 HN-M)",
            "capacity": "1.82 TB",
            "labelled_capacity": "2 TB",
            "free": "1405.121 GB"
        },
        {
            "model": "WD(Elements 10B8)",
            "capacity": "1.82 TB",
            "labelled_capacity": "2 TB",
            "free": "573.270 GB"
        }
    ],
    "mem1": "2067980 kB",
    "mem2": "773604 kB",
    "chipset": "7376",
    "model": "Solo4K",
    "transcoding": true,
    "webifver": "OWIF 2.0.3",
    "kernelver": "3.14.28"
}
```

### currenttime

Current time of the box.

```xml
<e2currenttime>
    14:36:13
</e2currenttime>
```

```json
{
    "status": true,
    "time": "14:36:13"
}
```

### getipv6

Public IPv6 address of the box.

```json
{
    "firstpublic": ""
}
```

### tunersignal

Signal of the active tuner. `/web/signal` and `/api/signal` return the same.

```xml
<e2frontendstatus>
	<e2snrdb>84 dB</e2snrdb>
	<e2snr>84 %</e2snr>
	<e2ber>0</e2ber>
	<e2acg>66 %</e2acg>
</e2frontendstatus>
```

```json
{
    "agc": 66,
    "tunernumber": 0,
    "snr": 84,
    "ber": 0,
    "snr_db": 84,
    "tunertype": "DVB-S"
}
```

### pipinfo

Tells if picture in picture is active.

## Services

### bouquets

List of user bouquets.

| Parameter | Required | Description |
|---|---|---|
| `stype` |  | `tv` (default) or `radio` |

```xml
<e2servicelist>
	<e2service>
		<e2servicereference>1:7:1:0:0:0:0:0:0:0:FROM BOUQUET "userbouquet.favourites.tv" ORDER BY bouquet</e2servicereference>
		<e2servicename>Hauptsender</e2servicename>
	</e2service>
    <!-- ... -->
</e2servicelist>
```

```json
{
    "bouquets": [
        [
            "1:7:1:0:0:0:0:0:0:0:FROM BOUQUET \"userbouquet.favourites.tv\" ORDER BY bouquet",
            "Hauptsender"
        ],
        /* ... */
    ]
}
```

### getservices

List of the user bouquets, or the services of one bouquet if `sRef` is set.

| Parameter | Required | Description |
|---|---|---|
| `sRef` |  | service reference of the bouquet |
| `hidden` |  | `1` adds hidden services |
| `picon` |  | `1` adds the address of the picon |
| `provider` |  | `1` is the old name of `showproviders` |
| `noiptv` |  | `1` leaves out IPTV services |
| `showall` |  | `0` only returns normal services, no markers and groups |
| `showproviders` |  | `1` adds the provider |
| `showstreamrelay` |  | `1` marks services that use the stream relay |
| `removenamefromsref` |  | `1` returns service references without a name |

```xml
<e2servicelist>
    <e2service>
        <e2servicereference>1:7:1:0:0:0:0:0:0:0:FROM BOUQUET "userbouquet.favourites.tv" ORDER BY bouquet</e2servicereference>
        <e2servicename>Favourites</e2servicename>
    </e2service>
    <!-- ... -->
</e2servicelist>
```

```xml
<e2servicelist>
	<e2service>
		<e2servicereference>1:0:19:2B8E:3F2:1:C00000:0:0:0:</e2servicereference>
		<e2servicename>3sat HD</e2servicename>
	</e2service>
	<!-- ... -->
</e2servicelist>
```

```json
{
    "services": [
        {
            "servicereference": "1:7:1:0:0:0:0:0:0:0:FROM BOUQUET \"userbouquet.favourites.tv\" ORDER BY bouquet",
            "servicename": "Favourites"
        },
        /* ... */
    ]
}
```

```json
{
    "services": [
        {
            "servicereference": "1:0:19:283D:3FB:1:C00000:0:0:0:",
            "servicename": "Das Erste HD"
        },
        /* ... */
        {
            "servicereference": "1:0:19:2B7A:3F3:1:C00000:0:0:0:",
            "servicename": "zdf_neo HD"
        }
    ]
}
```

### getallservices

All services of all user bouquets.

| Parameter | Required | Description |
|---|---|---|
| `type` |  | if set, return radio instead of TV |
| `nolastscanned` |  | `1` leaves out the bouquet of the last scan |
| `exclude` |  | list of `program`, `vod`, `iptv` and `lastscanned`, separated by commas |
| `renameserviceforxmbc` |  | if set, put the number in front of the name |
| `noiptv` |  | `1` leaves out IPTV services |
| `showall` |  | `0` only returns normal services, no markers and groups |
| `showproviders` |  | `1` adds the provider |
| `showstreamrelay` |  | `1` marks services that use the stream relay |
| `removenamefromsref` |  | `1` returns service references without a name |

```xml
<e2servicelistrecursive>
    <e2bouquet>
        <e2servicereference>1:7:1:0:0:0:0:0:0:0:FROM BOUQUET "userbouquet.favourites.tv" ORDER BY bouquet</e2servicereference>
        <e2servicename>Hauptsender</e2servicename>
        <e2servicelist>
            <e2service>
                <e2servicereference>1:0:19:283D:3FB:1:C00000:0:0:0:</e2servicereference>
                <e2servicename>Das Erste HD</e2servicename>
            </e2service>
            <!-- ... -->
        </e2servicelist>
    </e2bouquet>
    <!-- ... -->
</e2servicelistrecursive>
```

```json
{
    "services": [
        {
            "servicereference": "1:7:1:0:0:0:0:0:0:0:FROM BOUQUET \"userbouquet.favourites.tv\" ORDER BY bouquet",
            "subservices": [
                {
                    "servicereference": "1:0:19:283D:3FB:1:C00000:0:0:0:",
                    "servicename": "Das Erste HD"
                },
                /* ... */
            ],
            "servicename": "Favourites"
        },
        /* ... */
    ],
    "result": true
}
```

### allservices

All services of the box, not only those in bouquets.

| Parameter | Required | Description |
|---|---|---|
| `mode` |  | `all` (default), `tv` or `radio` |

### allservicescsv

Like `allservices`, as CSV with service reference and name.

| Parameter | Required | Description |
|---|---|---|
| `mode` |  | `all` (default), `tv` or `radio` |

### allservicescsvalphabetical

Like `allservices`, as CSV sorted by name, with service type, SID, TSID and orbital position.

| Parameter | Required | Description |
|---|---|---|
| `mode` |  | `all` (default), `tv` or `radio` |

### servicesm3u

Services of a bouquet as M3U playlist.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `bName` |  | file name of the playlist |

### servicesxspf

Services of a bouquet as XSPF playlist.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `bName` |  | file name of the playlist |

### subservices

Subservices of the running service.

```xml
<e2servicelist>
	<e2service>
		<e2servicereference>1:0:16:12:4:85:C00000:0:0:0:</e2servicereference>
		<e2servicename>Sky Select</e2servicename>
	</e2service>
	<e2service>
		<e2servicereference>1:0:1:12:4:85:C00000:0:0:0::Sky Select</e2servicereference>
		<e2servicename>Sky Select</e2servicename>
	</e2service>
	<e2service>
		<e2servicereference>1:0:1:FB:3:85:C00000:12:4:0::389 - 10%3a15</e2servicereference>
		<e2servicename>389 - 10:15</e2servicename>
	</e2service>
	<e2service>
		<e2servicereference>1:0:1:14B:2:85:C00000:12:4:0::389 - 11%3a15</e2servicereference>
		<e2servicename>389 - 11:15</e2servicename>
	</e2service>
	<e2service>
		<e2servicereference>1:0:1:105:3:85:C00000:12:4:0::389 - 12%3a00</e2servicereference>
		<e2servicename>389 - 12:00</e2servicename>
	</e2service>
	<e2service>
		<e2servicereference>1:0:1:141:2:85:C00000:12:4:0::382 - 11%3a15</e2servicereference>
		<e2servicename>382 - 11:15</e2servicename>
	</e2service>
	<e2service>
		<e2servicereference>1:0:1:12D:3:85:C00000:12:4:0::385 - 12%3a30</e2servicereference>
		<e2servicename>385 - 12:30</e2servicename>
	</e2service>
	<e2service>
		<e2servicereference>1:0:1:137:2:85:C00000:12:4:0::379 - 10%3a30</e2servicereference>
		<e2servicename>379 - 10:30</e2servicename>
	</e2service>
</e2servicelist>
```

```json
{
    "services": [
        {
            "servicereference": "1:0:16:12:4:85:C00000:0:0:0:",
            "servicename": "\u0086Sky\u0087 \u0086Sel\u0087ect"
        },
        {
            "servicereference": "1:0:1:12:4:85:C00000:0:0:0::Sky Select",
            "servicename": "Sky Select"
        },
        {
            "servicereference": "1:0:1:FB:3:85:C00000:12:4:0::389 - 10%3a15",
            "servicename": "389 - 10:15"
        },
        {
            "servicereference": "1:0:1:14B:2:85:C00000:12:4:0::389 - 11%3a15",
            "servicename": "389 - 11:15"
        },
        {
            "servicereference": "1:0:1:105:3:85:C00000:12:4:0::389 - 12%3a00",
            "servicename": "389 - 12:00"
        },
        {
            "servicereference": "1:0:1:141:2:85:C00000:12:4:0::382 - 11%3a15",
            "servicename": "382 - 11:15"
        },
        {
            "servicereference": "1:0:1:12D:3:85:C00000:12:4:0::385 - 12%3a30",
            "servicename": "385 - 12:30"
        },
        {
            "servicereference": "1:0:1:137:2:85:C00000:12:4:0::379 - 10%3a30",
            "servicename": "379 - 10:30"
        }
    ]
}
```

### streamsubservices

Subservices of a service that is streamed.

| Parameter | Required | Description |
|---|---|---|
| `sRef` |  | service reference |

### getsatellites

Service references of the known satellites.

| Parameter | Required | Description |
|---|---|---|
| `stype` |  | `tv` (default) or `radio` |

```json
{
    "satellites": [
        {
            "name": "Terrestrisch - Kan\u00e4le",
            "service": "1:7:0:0:0:0:EEEE0000:0:0:0:(satellitePosition == 61166) && (type == 1) || (type == 17) || (type == 22) || (type == 25) || (type == 31) || (type == 134) || (type == 195) ORDER BY name:Terrestrisch - Kan\u00e4le"
        },
        {
            "name": "Terrestrisch - Neu",
            "service": "1:7:0:0:0:0:EEEE0000:0:0:0:(satellitePosition == 61166) && (flags == 64) && (type == 1) || (type == 17) || (type == 22) || (type == 25) || (type == 31) || (type == 134) || (type == 195) ORDER BY name:Terrestrisch - Neu"
        },
        {
            "name": "Astra 1KR\/1L\/1M\/1N (19.2E) - Kan\u00e4le",
            "service": "1:7:0:0:0:0:C00000:0:0:0:(satellitePosition == 192) && (type == 1) || (type == 17) || (type == 22) || (type == 25) || (type == 31) || (type == 134) || (type == 195) ORDER BY name:Astra 1KR\/1L\/1M\/1N (19.2E) - Kan\u00e4le"
        },
        {
            "name": "Astra 1KR\/1L\/1M\/1N (19.2E) - Neu",
            "service": "1:7:0:0:0:0:C00000:0:0:0:(satellitePosition == 192) && (flags == 64) && (type == 1) || (type == 17) || (type == 22) || (type == 25) || (type == 31) || (type == 134) || (type == 195) ORDER BY name:Astra 1KR\/1L\/1M\/1N (19.2E) - Neu"
        }
    ]
}
```

### servicelistplayable

Tells for each service of a bouquet if it can be played now.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference of the bouquet |
| `sRefPlaying` |  | service reference of the running service |
| `includeName` |  | adds the names of the services |

```xml
<e2servicelistplayable>
    <e2serviceplayable>
        <e2servicereference>1:0:19:283D:3FB:1:C00000:0:0:0:</e2servicereference>
        <e2isplayable>True</e2isplayable>
    </e2serviceplayable>
    ...
</e2servicelistplayable>
```

```json
{
    "services": [
        {
            "servicereference": "1:0:19:283D:3FB:1:C00000:0:0:0:",
            "isplayable": true
        },
        /* ... */
    ],
    "result": true
}
```

### serviceplayable

Tells if a service can be played now.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `sRefPlaying` |  | service reference of the running service |

```xml
<e2serviceplayable>
	<e2servicereference>1:0:19:283D:3FB:1:C00000:0:0:0:</e2servicereference>
	<e2isplayable>True</e2isplayable>
</e2serviceplayable>
```

```json
{
    "result": true,
    "service": {
        "servicereference": "1:0:19:283D:3FB:1:C00000:0:0:0:",
        "isplayable": true
    }
}
```

### parentcontrollist

Services of the parental control list.

```xml
<e2servicelist>
</e2servicelist>
```

```json
{
    "services": [],
    "type": "blacklist",
    "result": true
}
```

### getserviceref

Find the service reference of a service name.

| Parameter | Required | Description |
|---|---|---|
| `name` | yes | name of the service |
| `searchinBouquetsOnly` |  | `true` only searches in bouquets |
| `bRef` |  | service reference of the bouquet to search in |

### getpicon

Picon of a service as PNG image.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `path` |  | folder of the picons |
| `json` |  | `true` returns the path instead of the image |

### channels

Services of a bouquet with their current and next event. Only in `/api/`.

| Parameter | Required | Description |
|---|---|---|
| `id` |  | service reference of the bouquet, all services without it |
| `stype` |  | `tv` (default) or `radio` |

### servicelistreload

Reload service lists.

| Parameter | Required | Description |
|---|---|---|
| `mode` | yes | `0` lamedb and bouquets, `1` lamedb, `2` bouquets, `3` transponders, `4` parental control lists |

```xml
<e2simplexmlresult>
    <e2state>True</e2state>
    <e2statetext>reloaded both</e2statetext>
</e2simplexmlresult>
```

```json
{
    "message": "reloaded both",
    "result": true
}
```

## EPG

### epgbouquet

One event for each service of a bouquet, by default the current one.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `time` |  | Unix timestamp, returns the events at this time |
| `endTime` |  | minutes after `time`, for example `1440` for one day |

```xml
<e2eventlist>
	<e2event>
		<e2eventid>54307</e2eventid>
		<e2eventstart>1476281700</e2eventstart>
		<e2eventduration>2700</e2eventduration>
		<e2eventcurrenttime>1476282186</e2eventcurrenttime>
		<e2eventtitle>Lecker aufs Land - Eine kulinarische Reise (4/6)</e2eventtitle>
		<e2eventdescription>nach Hohenlohe zu Carmen Mack</e2eventdescription>
		<e2eventdescriptionextended>Carmen Mack ist auf dem elterlichen Hof groß geworden. Doch die Landwirtschaft im hohenlohischen Weikersholz zu übernehmen, kam ihr zunächst nicht in den Sinn. Sie machte eine Ausbildung zur pharmazeutisch-technischen Assistentin und wollte ihren eigenen Weg gehen. Doch mit ihrem Mann Michael, der als Speditionskaufmann arbeitete,  fasste sie sich ein Herz und führte den Betrieb, den Carmens Großvater gegründet hat, weiter. Diesen Schritt haben beide nicht bereut. Michael schulte zum Landwirtschaftsmeister um und die beiden bekamen vier Kinder.Produziert in HD</e2eventdescriptionextended>
		<e2eventservicereference>1:0:19:283D:3FB:1:C00000:0:0:0:</e2eventservicereference>
		<e2eventservicename>Das Erste HD</e2eventservicename>
	</e2event>
	<e2event>
		<e2eventid>16443</e2eventid>
		<e2eventstart>1476281400</e2eventstart>
		<e2eventduration>3000</e2eventduration>
		<e2eventcurrenttime>1476282186</e2eventcurrenttime>
		<e2eventtitle>SOKO Kitzbühel</e2eventtitle>
		<e2eventdescription>Die letzte Seilbahn</e2eventdescription>
		<e2eventdescriptionextended>Krimiserie, Österreich 2002Während einer Party wird eine Frau ermordet. Andreas ist vor Ort, hat in der Band seines besten Freundes Charly als Gitarrist ausgeholfen. Ausgerechnet Charly gerät unter Tatverdacht.Dazu kommt, dass die Mordwaffe als Andreas' Dienstpistole identifiziert wird. Für den jungen Kitzbüheler Kriminalisten und seine Kollegin Karin eine überaus heikle und sehr emotionsgeladene Situation.Darsteller:Karin Kofler - Kristina SprengerAndreas Blitz - Hans SiglGräfin Schönberg - Andrea L'ArrongeHannes Kofler - Heinz MarecekEva - Eva Maria MaroldKroisleitner - Ferry ÖllingerDr. Silvia Pfaundler - Anja StöhrWolfgang Zykan - Martin GruberUte Beck - Edita MalovicCharly Heinrich - Matthias KahlerJudith Gruber - Katharina QuastIrene Thaler - Pia BareschAnselm Müller - Gunther Gillianund andereRegie: Stefan KlischBuch/Autor: Martin AmbroschKamera: Christoph ChasséeMusik: Gerd SchullerHD-ProduktionAltersfreigabe: 6</e2eventdescriptionextended>
		<e2eventservicereference>1:0:19:2B66:3F3:1:C00000:0:0:0:</e2eventservicereference>
		<e2eventservicename>ZDF HD</e2eventservicename>
	</e2event>
	<!-- ... -->
</e2eventlist>
```

```json
{
    "events": [
        {
            "sname": "Das Erste HD",
            "title": "Lecker aufs Land - Eine kulinarische Reise (4\/6)",
            "begin_timestamp": 1476281700,
            "now_timestamp": 1476282301,
            "sref": "1:0:19:283D:3FB:1:C00000:0:0:0:",
            "id": 54307,
            "duration_sec": 2700,
            "shortdesc": "nach Hohenlohe zu Carmen Mack",
            "longdesc": "Carmen Mack ist auf dem elterlichen Hof gro\u00df geworden. Doch die Landwirtschaft im hohenlohischen Weikersholz zu \u00fcbernehmen, kam ihr zun\u00e4chst nicht in den Sinn. Sie machte eine Ausbildung zur pharmazeutisch-technischen Assistentin und wollte ihren eigenen Weg gehen. Doch mit ihrem Mann Michael, der als Speditionskaufmann arbeitete,  fasste sie sich ein Herz und f\u00fchrte den Betrieb, den Carmens Gro\u00dfvater gegr\u00fcndet hat, weiter. Diesen Schritt haben beide nicht bereut. Michael schulte zum Landwirtschaftsmeister um und die beiden bekamen vier Kinder.\u008aProduziert in HD"
        },
        {
            "sname": "ZDF HD",
            "title": "SOKO Kitzb\u00fchel",
            "begin_timestamp": 1476281400,
            "now_timestamp": 1476282301,
            "sref": "1:0:19:2B66:3F3:1:C00000:0:0:0:",
            "id": 16443,
            "duration_sec": 3000,
            "shortdesc": "Die letzte Seilbahn",
            "longdesc": "Krimiserie, \u00d6sterreich 2002\u008aW\u00e4hrend einer Party wird eine Frau ermordet. Andreas ist vor Ort, hat in der Band seines besten Freundes Charly als Gitarrist ausgeholfen. Ausgerechnet Charly ger\u00e4t unter Tatverdacht.\u008aDazu kommt, dass die Mordwaffe als Andreas' Dienstpistole identifiziert wird. F\u00fcr den jungen Kitzb\u00fcheler Kriminalisten und seine Kollegin Karin eine \u00fcberaus heikle und sehr emotionsgeladene Situation.\u008aDarsteller:\u008aKarin Kofler - Kristina Sprenger\u008aAndreas Blitz - Hans Sigl\u008aGr\u00e4fin Sch\u00f6nberg - Andrea L'Arronge\u008aHannes Kofler - Heinz Marecek\u008aEva - Eva Maria Marold\u008aKroisleitner - Ferry \u00d6llinger\u008aDr. Silvia Pfaundler - Anja St\u00f6hr\u008aWolfgang Zykan - Martin Gruber\u008aUte Beck - Edita Malovic\u008aCharly Heinrich - Matthias Kahler\u008aJudith Gruber - Katharina Quast\u008aIrene Thaler - Pia Baresch\u008aAnselm M\u00fcller - Gunther Gillian\u008aund andere\u008aRegie: Stefan Klisch\u008aBuch\/Autor: Martin Ambrosch\u008aKamera: Christoph Chass\u00e9e\u008aMusik: Gerd Schuller\u008aHD-Produktion\u008aAltersfreigabe: 6"
        },
        /* ... */
    ],
    "result": true
}
```

### epgmulti

Like `epgbouquet`, but with all events in the time range.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `time` |  | Unix timestamp of the first events |
| `endTime` |  | minutes after `time`, for example `1440` for one day |

### epgmultigz

Like `epgmulti`, for old clients.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `time` |  | see `epgmulti` |
| `endTime` |  | see `epgmulti` |

### epgxmltv

EPG of a bouquet in XMLTV format.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `lang` | yes | language of the EPG, for example `en` |
| `time` |  | see `epgmulti` |
| `endTime` |  | see `epgmulti` |

### epgnow

Current events of a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `showIsPlayable` |  | if set, tell for each service if it can be played now |
| `showstreamrelay` |  | `1` marks services that use the stream relay |

### epgnext

Next events of a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `showIsPlayable` |  | if set, tell for each service if it can be played now |
| `showstreamrelay` |  | `1` marks services that use the stream relay |

### epgnownext

Current and next events of a bouquet. The JSON answer also has information about the running service.

| Parameter | Required | Description |
|---|---|---|
| `bRef` | yes | service reference of the bouquet |
| `showIsPlayable` |  | if set, tell for each service if it can be played now |
| `showstreamrelay` |  | `1` marks services that use the stream relay |

```json
    "info": {
        "onid": 133,
        "txtpid": 32,
        "pmtpid": 97,
        "name": "NatGeo HD",
        "tsid": 13,
        "pcrpid": 511,
        "sid": 112,
        "namespace": 12582912,
        "height": 1080,
        "apid": 515,
        "width": 1920,
        "result": true,
        "aspect": 3,
        "provider": "SKY",
        "ref": "1:0:19:70:D:85:C00000:0:0:0:",
        "vpid": 511,
        "iswidescreen": true
    },
    "events": [
    /* ... like before */
    ],
    "return": true
}
```

### epgmultichannelnownext

Current and next events of several services, as text.

| Parameter | Required | Description |
|---|---|---|
| `sRefs` | yes | service references, separated by commas |

### epgsearch

Search events by title. With `eventid` and `sRef` it returns one event.

| Parameter | Required | Description |
|---|---|---|
| `search` |  | text to search for, required without `eventid` |
| `endtime` |  | currently ignored |
| `full` |  | if set, also search in the descriptions |
| `eventid` |  | event ID |
| `sRef` |  | service reference, required with `eventid` |
| `sref` |  | same as `sRef` |

### epgsearchrss

Search events by title, as RSS feed.

| Parameter | Required | Description |
|---|---|---|
| `search` | yes | text to search for |

### epgservice

Events of a service.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `time` |  | Unix timestamp of the first event |
| `endTime` |  | minutes after `time` |

### epgservicenow

Current event of a service.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |

### epgservicenext

Next event of a service.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |

### epgservicenownext

Current and next event of a service.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |

### epgsimilar

Events similar to the given one.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `eventid` | yes | event ID |

### event

One event with all details. Only as JSON.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `sref` |  | same as `sRef` |
| `idev` | yes | event ID |

```json
{
    "event": {
        "begin": 1477605300,
        "recording_margin_after": 5,
        "end": "00:35",
        "title": "ZDFzeit",
        "begin_str": "23:55",
        "sref": "1:0:19:2BA2:3F2:1:C00000:0:0:0:",
        "longdesc": "Dokumentation, Deutschland 2016\u008aMcDonald's ist der unangefochtene Marktf\u00fchrer auf dem deutschen Fastfood-Markt. Doch es kriselt: In welchen Bereichen ist der Platzhirsch noch super, und wo leistet er sich Schw\u00e4chen?\u008aNordsee verspricht frischen Fisch, KFC puren H\u00fchnchengeschmack, die meisten Filialen hat seit Kurzem Subway - und dann ist da noch Burger King, der angeschlagene Mitbewerber, der sich neu positionieren will. Wer schl\u00e4gt McDonald's? Das Fastfood-Duell.\u008aBuch\/Autor: Kathrin Dapper\u008aKamera: Andr\u00e9 G\u00f6tzmann, Bj\u00f6rn Schneider, Arun H\u00fcttemann\u008aHD-Produktion\u008aAltersfreigabe: 6",
        "shortdesc": "Wer schl\u00e4gt McDonald's? - Das gro\u00dfe Fastfood-Duell mit Nelson M\u00fcller",
        "recording_margin_before": 5,
        "duration": 2400,
        "id": 22658,
        "channel": "ZDFinfo HD"
    }
}
```

### getcurrent

Running service or movie with the current and next event.

### saveepg

Save the EPG cache to disk.

### loadepg

Load the EPG cache from disk.

## Control

### zap

Switch to a service.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `title` |  | name in the answer, default is the service reference |

```xml
<e2simplexmlresult>
	<e2state>True</e2state>
	<e2statetext>Active service is now '1:0:1:6F47:445:1:C00000:0:0:0:'</e2statetext>
</e2simplexmlresult>
```

```json
{
    "message": "Active service is now '1:0:1:6F47:445:1:C00000:0:0:0:'",
    "result": true
}
```

### remotecontrol

Press a key of the remote control, or enter text.

| Parameter | Required | Description |
|---|---|---|
| `command` | yes | key code, not needed with `text` |
| `type` |  | `long` for a long key press, `ascii` for a character |
| `rcu` |  | `standard`, `advanced` or `keyboard` |
| `text` |  | text to enter |

```xml
<e2remotecontrol>
	<e2result>True</e2result>
	<e2resulttext>RC command '11' has been issued</e2resulttext>
</e2remotecontrol>
```

```json
{
    "message": "RC command '11' has been issued",
    "result": true
}
```

### powerstate

Get or change the power state.

| Parameter | Required | Description |
|---|---|---|
| `newstate` |  | `0` toggle standby, `1` deep standby, `2` reboot, `3` restart enigma2, `4` wake up, `5` standby |
| `shift` |  | if set, wake up without switching on the TV, see `set_powerup_without_waking_tv` |

```xml
<e2powerstate>
	<e2instandby>
		false
	</e2instandby>
</e2powerstate>
```

```json
{
    "instandby": false,
    "result": true
}
```

### supports_powerup_without_waking_tv

Returns `true` if the image can wake up without switching on the TV. Only as JSON.

### set_powerup_without_waking_tv

The next wake up does not switch on the TV by HDMI-CEC. Only as JSON.

### vol

Get or change the volume.

| Parameter | Required | Description |
|---|---|---|
| `set` |  | `state` (default), `up`, `down`, `mute` (toggle) or `set` with a number, for example `set90` |

```xml
<e2volume>
	<e2result>True</e2result>
	<e2resulttext>Status</e2resulttext>
	<e2current>90</e2current>
	<e2ismuted>False</e2ismuted>
</e2volume>
```

```json
{
    "current": 90,
    "message": "Status",
    "result": true,
    "ismute": false
}
```

### getaudiotracks

Audio tracks of the running service.

```xml
<e2audiotracklist>
		<e2audiotrack>
			<e2audiotrackdescription>MPEG (stereo)</e2audiotrackdescription>
			<e2audiotrackid>0</e2audiotrackid>
			<e2audiotrackpid>5402</e2audiotrackpid>
			<e2audiotrackactive>False</e2audiotrackactive>
		</e2audiotrack>
		<e2audiotrack>
			<e2audiotrackdescription>Dolby Digital (Dolby Digital 2.0)</e2audiotrackdescription>
			<e2audiotrackid>1</e2audiotrackid>
			<e2audiotrackpid>5406</e2audiotrackpid>
			<e2audiotrackactive>True</e2audiotrackactive>
		</e2audiotrack>
</e2audiotracklist>
```

```json
{
    "tracklist": [
        {
            "active": false,
            "index": 0,
            "pid": 5402,
            "description": "MPEG (stereo)"
        },
        {
            "active": true,
            "index": 1,
            "pid": 5406,
            "description": "Dolby Digital (Dolby Digital 2.0)"
        }
    ],
    "result": true
}
```

### selectaudiotrack

Select an audio track.

| Parameter | Required | Description |
|---|---|---|
| `id` | yes | index of the track, see `getaudiotracks` |

```xml
<e2result>
	Success
</e2result>
```

```json
{
    "result": true
}
```

### getsubtitles

Subtitles of the running service.

```json
{
    "subtitlelist": [],
    "result": false
}
```

```json
{
    "subtitlelist": [
        {
            "lang": "deu",
            "pid": 5105,
            "page_nr": 1,
            "type": 0,
            "mag_nr": 1
        },
        {
            "lang": "und",
            "pid": 5104,
            "page_nr": 80,
            "type": 1,
            "mag_nr": 1
        },
        {
            "lang": "und",
            "pid": 5104,
            "page_nr": 153,
            "type": 1,
            "mag_nr": 7
        }
    ],
    "result": true
}
```

### getpid

PIDs of the running service. `/web/getpid` returns a stream address as text.

```json
{
    "apid": "203",
    "host": "vusolo4k",
    "ppid": "61",
    "vpid": "1ff"
}
```

### message

Show a message on the TV.

| Parameter | Required | Description |
|---|---|---|
| `text` | yes | text of the message |
| `type` | yes | `0` question (yes or no), `1` info, `2` warning, `3` error |
| `timeout` |  | seconds until the message is closed, default `-1` never |

```xml
<e2simplexmlresult>
    <e2state>True</e2state>
    <e2statetext>Nachricht erfolgreich verschickt!</e2statetext>
</e2simplexmlresult>
```

```json
{
    "message": "Nachricht erfolgreich verschickt!",
    "result": true
}
```

### messageanswer

Answer to the last question, or the default answer if nobody answered.

```xml
<e2simplexmlresult>
    <e2state>True</e2state>
    <e2statetext>Antwort lautet JA!</e2statetext>
</e2simplexmlresult>
```

```json
{
    "message": "Antwort lautet JA!",
    "result": true
}
```

## Timers

### timerlist

All timers.

```xml
<e2timerlist>
	<e2timer>
		<e2servicereference>1:0:19:EF74:3F9:1:C00000:0:0:0:</e2servicereference>
		<e2servicename>SAT.1 HD</e2servicename>
		<e2eit>39350</e2eit>
		<e2name>Navy CIS: L.A.</e2name>
		<e2description>Kein Rauch ohne Feuer, Crime-Serie, USA 2016</e2description>
		<e2descriptionextended>Ein Feuerwehrmann stirbt bei einem Brand in einer Fabrik. Seine Leiche wird in einem Spezial-Container gefunden, den das Verteidigungsministerium für die Aufbewahrung brisanter Dokumente nutzt. Da ein Überwachungsvideo Fragen zum Einsatz der Retter aufwirft, schleusen sich Sam und Callen undercover bei der Feuerwehr ein. Schon bald stoßen sie auf einige Ungereimtheiten in der Truppe und haben mit Brandermittler Hackett einen ersten Verdächtigen im Visier.

Regie: James Hanlon
Drehbuch: Andrew Bartels
Komponist: Jay Ferguson
Kamera: Victor Hammer

Darsteller:
Chris O'Donnell (Special Agent G. Callen)
 LL Cool J (Special Agent Sam Hanna)
Daniela Ruah (Special Agent Kensi Blye)
Linda Hunt (Henrietta "Hetty" Lange)
Eric Christian Olsen (Marty Deeks)
Barrett Foa (Eric Beale)
Renée Felice Smith (Nell Jones)
Miguel Ferrer (Owen Granger)
Steven Flynn (Arson Investigator Peter Hackett)</e2descriptionextended>
		<e2disabled>0</e2disabled>
		<e2timebegin>1476644933</e2timebegin>
		<e2timeend>1476649083</e2timeend>
		<e2duration>4150</e2duration>
		<e2startprepare>1476644913</e2startprepare>
		<e2justplay>0</e2justplay>
		<e2afterevent>3</e2afterevent>
		<e2location>None</e2location>
		<e2tags></e2tags>
		<e2logentries>[(1476254301, 15, 'record time changed, start prepare is now: Sun Oct 16 21:08:33 2016'), (1476254484, 501, '[AutoTimer] Warning, AutoTimer NCIS LA messed with a timer which might not belong to it.'), (1476254484, 501, '[AutoTimer] AutoTimer modified timer: Navy CIS: L.A. .'), (1476265663, 501, '[AutoTimer] Warning, AutoTimer NCIS LA messed with a timer which might not belong to it.'), (1476265663, 501, '[AutoTimer] AutoTimer modified timer: Navy CIS: L.A. .')]</e2logentries>
		<e2filename></e2filename>
		<e2backoff>0</e2backoff>
		<e2nextactivation></e2nextactivation>
		<e2firsttryprepare>True</e2firsttryprepare>
		<e2state>0</e2state>
		<e2repeated>0</e2repeated>
		<e2dontsave>0</e2dontsave>
		<e2cancled>False</e2cancled>
		<e2toggledisabled>1</e2toggledisabled>
		<e2toggledisabledimg>off</e2toggledisabledimg>
		<e2alwayszap>-1</e2alwayszap>
	</e2timer>
</e2timerlist>
```

```json
{
    "timers": [
        {
            "begin": 1476644933,
            "description": "Kein Rauch ohne Feuer, Crime-Serie, USA 2016",
            "tags": "",
            "firsttryprepare": true,
            "always_zap": -1,
            "toggledisabled": 1,
            "dontsave": 0,
            "backoff": 0,
            "disabled": 0,
            "asrefs": "",
            "repeated": 0,
            "servicename": "SAT.1 HD",
            "duration": 4150,
            "dirname": "None",
            "realend": "16.10.2016 22:18",
            "descriptionextended": "Ein Feuerwehrmann stirbt bei einem Brand in einer Fabrik. Seine Leiche wird in einem Spezial-Container gefunden, den das Verteidigungsministerium f\u00fcr die Aufbewahrung brisanter Dokumente nutzt. Da ein \u00dcberwachungsvideo Fragen zum Einsatz der Retter aufwirft, schleusen sich Sam und Callen undercover bei der Feuerwehr ein. Schon bald sto\u00dfen sie auf einige Ungereimtheiten in der Truppe und haben mit Brandermittler Hackett einen ersten Verd\u00e4chtigen im Visier.\n\nRegie: James Hanlon\nDrehbuch: Andrew Bartels\nKomponist: Jay Ferguson\nKamera: Victor Hammer\n\nDarsteller:\nChris O'Donnell (Special Agent G. Callen)\n LL Cool J (Special Agent Sam Hanna)\nDaniela Ruah (Special Agent Kensi Blye)\nLinda Hunt (Henrietta \"Hetty\" Lange)\nEric Christian Olsen (Marty Deeks)\nBarrett Foa (Eric Beale)\nRen\u00e9e Felice Smith (Nell Jones)\nMiguel Ferrer (Owen Granger)\nSteven Flynn (Arson Investigator Peter Hackett)",
            "name": "Navy CIS: L.A.",
            "startprepare": 1476644913,
            "realbegin": "16.10.2016 21:08",
            "end": 1476649083,
            "eit": 39350,
            "vpsplugin_overwrite": false,
            "afterevent": 3,
            "justplay": 0,
            "serviceref": "1:0:19:EF74:3F9:1:C00000:0:0:0:",
            "filename": null,
            "toggledisabledimg": "off",
            "state": 0,
            "logentries": [
                [
                    1476254301,
                    15,
                    "record time changed, start prepare is now: Sun Oct 16 21:08:33 2016"
                ],
                [
                    1476254484,
                    501,
                    "[AutoTimer] Warning, AutoTimer NCIS LA messed with a timer which might not belong to it."
                ],
                [
                    1476254484,
                    501,
                    "[AutoTimer] AutoTimer modified timer: Navy CIS: L.A. ."
                ],
                [
                    1476265663,
                    501,
                    "[AutoTimer] Warning, AutoTimer NCIS LA messed with a timer which might not belong to it."
                ],
                [
                    1476265663,
                    501,
                    "[AutoTimer] AutoTimer modified timer: Navy CIS: L.A. ."
                ]
            ],
            "nextactivation": null,
            "vpsplugin_time": -1,
            "cancelled": false,
            "vpsplugin_enabled": false
        }
    ],
    "result": true,
    "locations": [
        "\/media\/hdd\/movie\/",
        "\/media\/hdd1\/"
    ]
}
```

### timeradd

Add a timer.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `begin` | yes | start as Unix timestamp |
| `end` | yes | end as Unix timestamp |
| `name` | yes | name |
| `disabled` |  | `1` adds the timer switched off |
| `justplay` |  | `1` only zaps and does not record |
| `always_zap` |  | `1` zaps and records |
| `pipzap` |  | `1` zaps in picture in picture |
| `afterevent` |  | `0` nothing, `1` standby, `2` deep standby, `3` auto (default) |
| `dirname` |  | full path of the movie location |
| `tags` |  | tags, separated by spaces |
| `repeated` |  | days of a repeated timer, the sum of `1` Monday, `2` Tuesday, `4` Wednesday, `8` Thursday, `16` Friday, `32` Saturday, `64` Sunday |
| `description` |  | description |
| `recordingtype` |  | `normal`, `descrambled` or `scrambled` |
| `marginbefore` |  | minutes to start earlier |
| `marginafter` |  | minutes to stop later |
| `hasendtime` |  | `1` if a zap timer has an end time |
| `allow_duplicate` |  | `1` allows a timer for the same event twice |
| `vpsplugin_enabled` |  | `1` uses VPS |
| `vpsplugin_overwrite` |  | `1` lets VPS control the recording |
| `vpsplugin_time` |  | VPS time as Unix timestamp |
| `vps_pbox` |  | VPS setting of Partnerbox, `yes` or `yes_safe` |
| `returntimer` |  | `1` adds the timer to the answer |
| `eit` |  | event ID, searched in the EPG if it is missing |

### timeraddbyeventid

Add a timer for an event of the EPG.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `eventid` | yes | event ID |
| `justplay` |  | `1` only zaps and does not record |
| `always_zap` |  | `1` zaps and records |
| `pipzap` |  | `1` zaps in picture in picture |
| `afterevent` |  | `0` nothing, `1` standby, `2` deep standby, `3` auto (default) |
| `dirname` |  | full path of the movie location |
| `tags` |  | tags, separated by spaces |
| `recordingtype` |  | `normal`, `descrambled` or `scrambled` |
| `marginbefore` |  | minutes to start earlier |
| `marginafter` |  | minutes to stop later |
| `hasendtime` |  | `1` if a zap timer has an end time |
| `allow_duplicate` |  | `1` allows a timer for the same event twice |
| `vpsplugin_enabled` |  | `1` uses VPS |
| `vpsplugin_overwrite` |  | `1` lets VPS control the recording |
| `vpsplugin_time` |  | VPS time as Unix timestamp |
| `vps_pbox` |  | VPS setting of Partnerbox, `yes` or `yes_safe` |
| `returntimer` |  | `1` adds the timer to the answer |

### timerchange

Change a timer. The old values are needed to find it.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `begin` | yes | start as Unix timestamp |
| `end` | yes | end as Unix timestamp |
| `name` | yes | name |
| `channelOld` | yes | old service reference |
| `beginOld` | yes | old start |
| `endOld` | yes | old end |
| `disabled` |  | `1` adds the timer switched off |
| `justplay` |  | `1` only zaps and does not record |
| `always_zap` |  | `1` zaps and records |
| `pipzap` |  | `1` zaps in picture in picture |
| `afterevent` |  | `0` nothing, `1` standby, `2` deep standby, `3` auto (default) |
| `dirname` |  | full path of the movie location |
| `tags` |  | tags, separated by spaces |
| `repeated` |  | days of a repeated timer, the sum of `1` Monday, `2` Tuesday, `4` Wednesday, `8` Thursday, `16` Friday, `32` Saturday, `64` Sunday |
| `description` |  | description |
| `recordingtype` |  | `normal`, `descrambled` or `scrambled` |
| `marginbefore` |  | minutes to start earlier |
| `marginafter` |  | minutes to stop later |
| `hasendtime` |  | `1` if a zap timer has an end time |
| `allow_duplicate` |  | `1` allows a timer for the same event twice |
| `vpsplugin_enabled` |  | `1` uses VPS |
| `vpsplugin_overwrite` |  | `1` lets VPS control the recording |
| `vpsplugin_time` |  | VPS time as Unix timestamp |
| `vps_pbox` |  | VPS setting of Partnerbox, `yes` or `yes_safe` |
| `returntimer` |  | `1` adds the timer to the answer |

### timertogglestatus

Switch a timer on or off.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `begin` | yes | start as Unix timestamp |
| `end` | yes | end as Unix timestamp |

### timerdelete

Delete a timer.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `begin` | yes | start as Unix timestamp |
| `end` | yes | end as Unix timestamp |
| `eit` |  | event ID |

### timercleanup

Delete finished timers.

### timerlistwrite

Save the timers to disk.

### recordnow

Record the running service.

| Parameter | Required | Description |
|---|---|---|
| `infinite`, `undefinitely` |  | if set, record until it is stopped by the user, else until the end of the event |

### vpschannels

Channels of the VPS plugin.

### tvbrowser

Add, change or delete a timer, made for the program TV-Browser.

| Parameter | Required | Description |
|---|---|---|
| `command` | yes | `add`, `change` or `del` |
| `sRef` | yes | service reference |
| `syear`, `smonth`, `sday`, `shour`, `smin` | yes | start |
| `ehour`, `emin` | yes | end |
| `name` |  | name |
| `description` |  | description |
| `repeated` | yes | `0`, or the days of a repeated timer |
| `mo`, `tu`, `we`, `th`, `fr`, `sa`, `su`, `ms`, `mf` |  | days of a repeated timer |
| `disabled` |  | `1` adds the timer switched off |
| `justplay` |  | `1` only zaps |
| `afterevent` |  | see `timeradd` |
| `dirname` |  | full path of the movie location |
| `tags` |  | tags, separated by spaces |

### sleeptimer

Get or set the sleep timer.

| Parameter | Required | Description |
|---|---|---|
| `cmd` |  | `get` (default) or `set` |
| `enabled` |  | `True` or `False`, required to set it |
| `time` |  | minutes from `0` to `999`, required to switch it on |
| `action` |  | `standby` (default) or `shutdown` |

```xml
<e2sleeptimer>
	<e2enabled>False</e2enabled>
	<e2minutes>30</e2minutes>
	<e2action>shutdown</e2action>
	<e2text>SleepTimer deaktiviert</e2text>
</e2sleeptimer>
```

```json
{
    "action": "shutdown",
    "minutes": 30,
    "message": "SleepTimer deaktiviert",
    "enabled": false
}
```

### powertimer

Get the power timers, or add one if any parameter is set. Then all of them are required.

| Parameter | Required | Description |
|---|---|---|
| `start` |  | start |
| `end` |  | end |
| `timertype` |  | type of the timer, `0` to `8` |
| `repeated` |  | `1` repeats the timer |
| `afterevent` |  | `0` to `4` |
| `disabled` |  | `1` adds the timer switched off |

## Timeshift

### tsstart

Start timeshift.

### tsstop

Stop timeshift.

### tsstate

State of timeshift.

## Movies

### movielist

Movies of a folder.

| Parameter | Required | Description |
|---|---|---|
| `dirname` |  | full path of the folder, default is the movie location |
| `tag` |  | only movies with this tag |
| `sort` |  | `dated` newest first (default), `date`, `name` or `named` |
| `fields` |  | only return these details: `pos`, `desc` and `size`, for a faster answer |

```xml
<e2movielist>
	<e2movie>
		<e2servicereference>1:0:0:0:0:0:0:0:0:0:/media/hdd/movie/20161009 2215 - Pro7 MAXX HD - ran Football_ 5_ Spieltag NFL - Cincinnati Bengals at Dallas Cowboys.ts</e2servicereference>
		<e2title>ran Football: 5. Spieltag NFL - Cincinnati Bengals at Dallas Cowboys</e2title>
		<e2description>Sport, D 2016</e2description>
		<e2descriptionextended>Am fünften Spieltag der National Football League sind die Cincinnati Bengals bei den Dallas Cowboys in Texas zu Gast. Kommentiert wird die Begegnung von Florian Schmidt-Sommerfeld, der Experte im Studio ist Roman Motzkus.</e2descriptionextended>
		<e2servicename>Pro7 MAXX HD</e2servicename>
		<e2time>1476044100</e2time>
		<e2length>224:57</e2length>
		<e2tags></e2tags>
		<e2filename>/media/hdd/movie/20161009 2215 - Pro7 MAXX HD - ran Football_ 5_ Spieltag NFL - Cincinnati Bengals at Dallas Cowboys.ts</e2filename>
		<e2filesize>17298616396</e2filesize>
	</e2movie>
	<e2movie>
		<e2servicereference>1:0:0:0:0:0:0:0:0:0:/media/hdd/movie/20160711 1510 - SWR RP HD - Auf Schottlands Whisky-Routen.ts</e2servicereference>
		<e2title>Auf Schottlands Whisky-Routen</e2title>
		<e2description>Aus der Reihe "Länder - Menschen - Abenteuer"</e2description>
		<e2descriptionextended>Seit 1.000 Jahren brennt man überall in Europa geistige Getränke, Spirituosen, volkstümlich Schnaps genannt. Ob Wodka, Whisky, Obstbrand oder Absinth, Europas Essenzen und Destillate sind ein hochprozentiges Kulturerbe. In ihnen spiegeln sich Landschaft, Geschichte und Lebensart einer Region. - Whisky ist mehr als gebranntes Gerstenmalz, er ist der Stolz der Schotten. Wie die meisten Spirituosen wurde schottischer Whisky zunächst als Medizin verwendet. Heute ist er das hochprozentige Genussmittel mit dem besten Ruf weltweit und beschert den Schotten einen Exportumsatz von jährlich sechs Milliarden Euro.Produziert in HD</e2descriptionextended>
		<e2servicename>SWR RP HD</e2servicename>
		<e2time>1468242600</e2time>
		<e2length>54:59</e2length>
		<e2tags></e2tags>
		<e2filename>/media/hdd/movie/20160711 1510 - SWR RP HD - Auf Schottlands Whisky-Routen.ts</e2filename>
		<e2filesize>5856274072</e2filesize>
	</e2movie>
	<!-- ... -->
</e2movielist>
```

```json
{
    "directory": "\/media\/hdd\/movie\/",
    "movies": [
        {
            "filename_stripped": "20161009 2215 - Pro7 MAXX HD - ran Football_ 5_ Spieltag NFL - Cincinnati Bengals at Dallas Cowboys.ts",
            "description": "Sport, D 2016",
            "tags": "",
            "serviceref": "1:0:0:0:0:0:0:0:0:0:\/media\/hdd\/movie\/20161009 2215 - Pro7 MAXX HD - ran Football_ 5_ Spieltag NFL - Cincinnati Bengals at Dallas Cowboys.ts",
            "filename": "\/media\/hdd\/movie\/20161009 2215 - Pro7 MAXX HD - ran Football_ 5_ Spieltag NFL - Cincinnati Bengals at Dallas Cowboys.ts",
            "eventname": "ran Football: 5. Spieltag NFL - Cincinnati Bengals at Dallas Cowboys",
            "length": "224:57",
            "servicename": "Pro7 MAXX HD",
            "begintime": "9.10., 22:15",
            "lastseen": 0,
            "fullname": "1:0:0:0:0:0:0:0:0:0:\/media\/hdd\/movie\/20161009 2215 - Pro7 MAXX HD - ran Football_ 5_ Spieltag NFL - Cincinnati Bengals at Dallas Cowboys.ts",
            "recordingtime": 1476044100,
            "descriptionExtended": "Am f\u00fcnften Spieltag der National Football League sind die Cincinnati Bengals bei den Dallas Cowboys in Texas zu Gast. Kommentiert wird die Begegnung von Florian Schmidt-Sommerfeld, der Experte im Studio ist Roman Motzkus.",
            "filesize": 17298616396
        },
        {
            "filename_stripped": "20160711 1510 - SWR RP HD - Auf Schottlands Whisky-Routen.ts",
            "description": "Aus der Reihe \"L\u00e4nder - Menschen - Abenteuer\"",
            "tags": "",
            "serviceref": "1:0:0:0:0:0:0:0:0:0:\/media\/hdd\/movie\/20160711 1510 - SWR RP HD - Auf Schottlands Whisky-Routen.ts",
            "filename": "\/media\/hdd\/movie\/20160711 1510 - SWR RP HD - Auf Schottlands Whisky-Routen.ts",
            "eventname": "Auf Schottlands Whisky-Routen",
            "length": "54:59",
            "servicename": "SWR RP HD",
            "begintime": "11.7., 15:10",
            "lastseen": 0,
            "fullname": "1:0:0:0:0:0:0:0:0:0:\/media\/hdd\/movie\/20160711 1510 - SWR RP HD - Auf Schottlands Whisky-Routen.ts",
            "recordingtime": 1468242600,
            "descriptionExtended": "Seit 1.000 Jahren brennt man \u00fcberall in Europa geistige Getr\u00e4nke, Spirituosen, volkst\u00fcmlich Schnaps genannt. Ob Wodka, Whisky, Obstbrand oder Absinth, Europas Essenzen und Destillate sind ein hochprozentiges Kulturerbe. In ihnen spiegeln sich Landschaft, Geschichte und Lebensart einer Region. - Whisky ist mehr als gebranntes Gerstenmalz, er ist der Stolz der Schotten. Wie die meisten Spirituosen wurde schottischer Whisky zun\u00e4chst als Medizin verwendet. Heute ist er das hochprozentige Genussmittel mit dem besten Ruf weltweit und beschert den Schotten einen Exportumsatz von j\u00e4hrlich sechs Milliarden Euro.\u008aProduziert in HD",
            "filesize": 5856274072
        }
    ],
    "bookmarks": [
        "Diverse",
        "Dokumentationen",
        "Filme",
        "Musik",
        "Serien",
        "Sport"
    ]
}
```

### fullmovielist

Movies of all movie locations. Like `movielist`, with `locations` instead of `bookmarks`.

### movielisthtml

Like `movielist`, as HTML page.

| Parameter | Required | Description |
|---|---|---|
| `dirname` |  | see `movielist` |
| `tag` |  | see `movielist` |

### movielistm3u

Like `movielist`, as M3U playlist.

| Parameter | Required | Description |
|---|---|---|
| `dirname` |  | see `movielist` |
| `tag` |  | see `movielist` |

### movielistrss

Like `movielist`, as RSS feed.

| Parameter | Required | Description |
|---|---|---|
| `dirname` |  | see `movielist` |
| `tag` |  | see `movielist` |

### moviedetails

Details of a movie.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference of the movie, `sref` works, too |
| `sref` |  | same as `sRef` |

### movieinfo

Get or change tags, title, description and cuts of a movie. Without `sRef` it returns all known tags.

| Parameter | Required | Description |
|---|---|---|
| `sRef` |  | service reference of the movie |
| `sref` |  | same as `sRef` |
| `addtag` |  | tags to add, separated by commas |
| `deltag` |  | tags to remove, separated by commas |
| `title` |  | new title |
| `desc` |  | new description |
| `cuts` |  | new cuts |

### movietags

Add or remove a tag. Deprecated, use `movieinfo`.

| Parameter | Required | Description |
|---|---|---|
| `sRef` |  | service reference of the movie |
| `sref` |  | same as `sRef` |
| `add` |  | tag to add |
| `del` |  | tag to remove |

### gettags

All known tags of movies.

### moviedelete

Delete a movie.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference of the movie, `sref` works, too |
| `force` |  | if set, delete it instead of moving it to the trash can |

### moviemove

Move a movie.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference of the movie, `sref` works, too |
| `dirname` | yes | new folder |

### moviecopy

Copy a movie.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference of the movie, `sref` works, too |
| `dirname` | yes | folder of the copy |

### movierename

Rename a movie.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference of the movie, `sref` works, too |
| `newname` | yes | new name |

### movieresumepoint

Set the position where the playback of a movie continues.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference of the movie, `sref` works, too |
| `sref` |  | same as `sRef` |
| `resumepoint` | yes | position in seconds |

### getlocations

Movie locations.

```xml
<e2locations>
	<e2location>/media/hdd/movie/</e2location>
	<e2location>/media/hdd1/</e2location>
</e2locations>
```

```json
{
    "result": true,
    "locations": [
        "/media/hdd/movie/",
        "/media/hdd1/"
    ]
}
```

### getcurrlocation

Current movie location.

```xml
<e2locations>
	<e2location>/media/hdd/movie/</e2location>
</e2locations>
```

```json
{
    "result": true,
    "location": "/media/hdd/movie/"
}
```

### addlocation

Add a movie location.

| Parameter | Required | Description |
|---|---|---|
| `dirname` | yes | path of the location |
| `createFolder` |  | `1` creates the folder |

```xml
<e2simplexmlresult>
    <e2state>False</e2state>
    <e2statetext>Path '/media/hdd/newdir' does not exist</e2statetext>
</e2simplexmlresult>
```

```json
{
    "message": "Path '/media/hdd/newdir' does not exist",
    "result": false
}
```

### removelocation

Remove a movie location.

| Parameter | Required | Description |
|---|---|---|
| `dirname` | yes | path of the location |
| `removeFolder` |  | `1` deletes the folder, too |

```xml
<e2simplexmlresult>
    <e2state>True</e2state>
    <e2statetext>Location '/media/hdd/newdir' removed succesfully</e2statetext>
</e2simplexmlresult>
```

```xml
<e2simplexmlresult>
    <e2state>False</e2state>
    <e2statetext>Location '/media/hdd/newdir' does not exist</e2statetext>
</e2simplexmlresult>
```

```json
{
    "message": "Location '/media/hdd/newdir' removed succesfully",
    "result": true
}
```

```json
{
    "message": "Location '/media/hdd/newdir' does not exist",
    "result": false
}
```

## Streams

### streamm3u

M3U playlist to stream a service.

| Parameter | Required | Description |
|---|---|---|
| `ref` |  | service reference |
| `name` |  | name in the playlist |
| `device` |  | `phone` uses transcoding |
| `port` |  | streaming port |
| `fname` |  | file name of the playlist |

### streamnewm3u

Like `streamm3u`, for boxes with the TranscodingSettings plugin.

| Parameter | Required | Description |
|---|---|---|
| `ref` |  | service reference |
| `name` |  | name in the playlist |
| `device` |  | `phone` uses transcoding |
| `port` |  | streaming port |
| `fname` |  | file name of the playlist |

### streamhlsm3u

Redirects to the HLS stream of a service.

| Parameter | Required | Description |
|---|---|---|
| `ref` |  | service reference |
| `name` |  | name in the playlist |
| `zap` |  | if set, switch to the service first |

### streamcurrentm3u

M3U playlist to stream the running service.

| Parameter | Required | Description |
|---|---|---|
| `name` |  | name in the playlist |
| `device` |  | `phone` uses transcoding |
| `port` |  | streaming port |
| `fname` |  | file name of the playlist |

### videom3u

Like `streamm3u`, with another file name.

| Parameter | Required | Description |
|---|---|---|
| `ref` |  | service reference |
| `name` |  | name in the playlist |
| `device` |  | `phone` uses transcoding |
| `port` |  | streaming port |
| `fname` |  | file name of the playlist |

### tsm3u

M3U playlist to stream a movie.

| Parameter | Required | Description |
|---|---|---|
| `file` | yes | file name of the movie |
| `device` |  | `phone` uses transcoding |
| `port` |  | streaming port |
| `position` |  | start position |
| `fname` |  | file name of the playlist |

## Media player

### mediaplayeradd

Add a file to the playlist.

| Parameter | Required | Description |
|---|---|---|
| `file` | yes | service reference or file name |

### mediaplayerplay

Play a file.

| Parameter | Required | Description |
|---|---|---|
| `file` | yes | service reference or file name |
| `root` |  | `playlist` if the file is already in the playlist |

### mediaplayercmd

Control the media player.

| Parameter | Required | Description |
|---|---|---|
| `command` | yes | `play`, `pause`, `stop`, `next`, `previous`, `shuffle`, `clear` or `exit` |

```xml
<e2simplexmlresult>
    <e2state>True</e2state>
    <e2statetext>Command 'play' executed</e2statetext>
</e2simplexmlresult>
```

```json
{
    "message": "Command 'play' executed",
    "result": true
}
```

### mediaplayercurrent

Information about the current title.

```json
{
    "message": "Mediaplayer not active",
    "result": false
}
```

### mediaplayerlist

Files of a folder.

| Parameter | Required | Description |
|---|---|---|
| `path` |  | path of the folder |
| `types` |  | types of the files |

### mediaplayerfindfile

Find files in a folder and its subfolders.

| Parameter | Required | Description |
|---|---|---|
| `path` |  | path of the folder, default `/media/` |
| `pattern` |  | pattern of the name, default `*.*` |

### mediaplayerremove

Remove a file from the playlist.

| Parameter | Required | Description |
|---|---|---|
| `file` | yes | service reference or file name |

### mediaplayerload

Load a playlist.

| Parameter | Required | Description |
|---|---|---|
| `filename` | yes | file name of the playlist |

### mediaplayerwrite

Save the playlist.

| Parameter | Required | Description |
|---|---|---|
| `filename` | yes | file name of the playlist |

## Settings

### settings

All settings of enigma2.

```xml
<e2settings>
	<e2setting>
		<e2settingname>config.keyboard.keymap</e2settingname>
		<e2settingvalue>dream-de.kmap</e2settingvalue>
	</e2setting>
	<e2setting>
		<e2settingname>config.misc.rcused</e2settingname>
		<e2settingvalue>0</e2settingvalue>
	</e2setting>
    <!-- ... -->
</e2settings>
```

```json
{
    "result": true,
    "settings": [
        [
            "config.keyboard.keymap",
            "dream-de.kmap"
        ],
        [
            "config.misc.rcused",
            "0"
        ],
        /* ... */
    ]
}
```

### config

Sections of the settings. `/api/config/<section>` returns the settings of one section.

### saveconfig

Change a setting and save it. Only as POST request.

| Parameter | Required | Description |
|---|---|---|
| `key` | yes | configuration key, for example `config.usage.setup_level` |
| `value` | yes | new value |

### updateconfig

Change a setting without saving it. Only as POST request.

| Parameter | Required | Description |
|---|---|---|
| `key` | yes | configuration key, for example `config.usage.setup_level` |
| `value` | yes | new value |

### saveconfigbatch

Change and save several settings. Only as POST request.

| Parameter | Required | Description |
|---|---|---|
| `keys` | yes | JSON object with configuration keys and values |
| `section` |  | section of the settings the keys belong to |

### cancelconfigbatch

Discard changes of several settings. Only as POST request.

| Parameter | Required | Description |
|---|---|---|
| `keys` | yes | JSON object with configuration keys and values |
| `section` |  | section of the settings the keys belong to |

## Bouquet editor

### bouqueteditor/getservices

Bouquets, or services of a bouquet, with information for the editor.

| Parameter | Required | Description |
|---|---|---|
| `sRef` |  | service reference of the bouquet, TV bouquets without it |
| `picon` |  | `1` adds the address of the picon |

### bouqueteditor/addbouquet

Add a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `name` | yes | name |
| `mode` |  | `0` TV (default), `1` radio |

### bouqueteditor/removebouquet

Delete a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` | yes | service reference of the bouquet |
| `mode` |  | `0` TV (default), `1` radio |

### bouqueteditor/movebouquet

Move a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` | yes | service reference of the bouquet |
| `mode` |  | `0` TV (default), `1` radio |
| `position` | yes | new position |

### bouqueteditor/addservicetobouquet

Add a service to a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` | yes | service reference of the bouquet |
| `sRef` | yes | service reference |
| `sRefBefore` |  | insert it before this service, else at the end |
| `sRefUrl` |  | address of a stream, instead of `sRef` |
| `Name` |  | name, required with `sRefUrl` |
| `SubName` |  | second name |

### bouqueteditor/addmarkertobouquet

Add a marker to a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` | yes | service reference of the bouquet |
| `Name` |  | text of the marker |
| `sRefBefore` |  | insert it before this service, else at the end |
| `SP` |  | if set, add a spacer instead of a marker |

### bouqueteditor/addprovidertobouquetlist

Add all services of a provider as new bouquet.

| Parameter | Required | Description |
|---|---|---|
| `sProviderRef` | yes | service reference of the provider |
| `mode` |  | `0` TV (default), `1` radio |

### bouqueteditor/addservicetoalternative

Add an alternative to a service.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` | yes | service reference of the bouquet |
| `sCurrentRef` | yes | service that gets the alternative |
| `sRef` | yes | service reference |
| `mode` |  | `0` TV (default), `1` radio |

### bouqueteditor/moveservice

Move a service in a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` | yes | service reference of the bouquet |
| `sRef` | yes | service reference |
| `mode` |  | `0` TV (default), `1` radio |
| `position` | yes | new position |

### bouqueteditor/removeservice

Remove a service from a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` | yes | service reference of the bouquet |
| `sRef` | yes | service reference |

### bouqueteditor/renameservice

Rename a service or a bouquet.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` |  | service reference of the bouquet, not needed to rename a bouquet |
| `sRef` | yes | service reference |
| `newName` | yes | new name |
| `sRefBefore` |  | service after the renamed one |
| `mode` |  | `0` TV (default), `1` radio |

### bouqueteditor/removealternativeservices

Remove all alternatives of a service.

| Parameter | Required | Description |
|---|---|---|
| `sBouquetRef` | yes | service reference of the bouquet |
| `sRef` | yes | service reference |

### bouqueteditor/togglelock

Lock or unlock a service with the parental control.

| Parameter | Required | Description |
|---|---|---|
| `sRef` | yes | service reference |
| `password` |  | PIN of the parental control |

### bouqueteditor/getprotectionsettings

Settings of the parental control.

### bouqueteditor/backup

Save all bouquets to a file in `/tmp`.

| Parameter | Required | Description |
|---|---|---|
| `Filename` | yes | file name of the backup |

### bouqueteditor/restore

Restore all bouquets from a backup.

| Parameter | Required | Description |
|---|---|---|
| `Filename` | yes | file name of the backup |

## Files, screenshots and system

### /file

Download a file, get a playlist for it or list a folder.

| Parameter | Required | Description |
|---|---|---|
| `file` |  | full path of the file |
| `action` |  | `download` (default) or `stream` for an M3U playlist |
| `name` |  | name in the playlist |
| `dir` |  | path of the folder to list, instead of `file` |
| `pattern` |  | pattern of the file names, default `*` |
| `nofiles` |  | if set, only list folders |

### /grab

Screenshot.

| Parameter | Required | Description |
|---|---|---|
| `format` |  | `jpg` (default), `png` or `bmp` |
| `r` |  | width of the image, for example `720` |
| `mode` |  | `osd` only menus, `video` only video, `pip` picture in picture, `lcd` display of the box; default is everything |

### /picon/

Picons by file name, for example `/picon/1_0_19_283D_3FB_1_C00000_0_0_0.png`. See `getpicon` to find one.

### /multiboot/get

Slots of a multiboot box.

### /multiboot/set

Restart with another slot.

| Parameter | Required | Description |
|---|---|---|
| `slot` | yes | number of the slot |
| `bootcode` |  | boot code |

### /scripts/execute

Run a script of `/usr/script`. The output is sent as server-sent events while it runs.

| Parameter | Required | Description |
|---|---|---|
| `script` | yes | file name of the script |

### external

Plugins with an own web interface.

```xml
<e2webifexternals>
	<e2webifexternal>
		<e2path>webradiofs</e2path>
		<e2name>webradioFS</e2name>
		<e2externalversion>14.53</e2externalversion>
	</e2webifexternal>
</e2webifexternals>
```

### pluginlistread

Read the list of plugins again.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<e2simplexmlresult>
	<e2state>True</e2state>
	<e2statetext>List of Plugins has been read</e2statetext>
</e2simplexmlresult>
```

```json
{
    "message": "List of Plugins has been read",
    "result": true
}
```

### restarttwisted

Restart the web server, there is no answer.

## Web interface

### setwebconfig

Change one setting of the web interface, for example `/api/setwebconfig?responsive_enabled=true`. Only the first known parameter is used.

| Parameter | Required | Description |
|---|---|---|
| `minmovielist`, `mintimerlist`, `minepglist`, `compacttimerlist`, `compactepglist`, `rcu_full_view`, `epgsearch_full`, `epgsearch_only_bq`, `nownext_columns`, `responsive_enabled`, `showpicons`, `showchanneldetails`, `showiptvchannelsinselection`, `screenshotchannelname`, `showallpackages`, `showepghistory`, `zapstream`, `screenshot_high_resolution`, `screenshot_refresh_auto` |  | `true` or `false` |
| `moviedb`, `smallremote`, `theme`, `transcoding_mode` |  | text |
| `mepgmode`, `screenshot_refresh_time` |  | number |

### setmoviesort

Sort order of the movie page.

| Parameter | Required | Description |
|---|---|---|
| `nsort` | yes | see `sort` of `movielist` |

### setthememode

Light or dark theme of the modern interface.

| Parameter | Required | Description |
|---|---|---|
| `themeMode` | yes | name of the mode |

### setskincolor

Color of the modern interface.

| Parameter | Required | Description |
|---|---|---|
| `skincolor` | yes | name of the color |

### collapsemenu

Close a part of the menu in the classic interface.

| Parameter | Required | Description |
|---|---|---|
| `name` | yes | name of the part |

### expandmenu

Open a part of the menu in the classic interface.

| Parameter | Required | Description |
|---|---|---|
| `name` | yes | name of the part |

### css

Style sheet with the chosen theme.

### strings

Texts of the web interface in the language of the box. Only in `/api/`.
