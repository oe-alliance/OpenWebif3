# <p align="center">OpenWebif 3 for Enigma2 (E²) ![GitHub repo size](https://img.shields.io/github/repo-size/oe-alliance/OpenWebif3.svg)</p>

**enigma2-plugin-extensions-openwebif**

OpenWebif is an open source browser-based interface for Enigma2-based set-top boxes (STBs).

This is the repository for OpenWebif 3, which is still in development.
Version 2.x is here -> https://github.com/oe-alliance/OpenWebif
The templates use Jinja2 instead of Cheetah and the modern interface uses Bootstrap 5 without jQuery.

## Github status
[![Build](https://github.com/oe-alliance/OpenWebif3/actions/workflows/build.yml/badge.svg)](https://github.com/oe-alliance/OpenWebif3/actions/workflows/build.yml)
[![Compile](https://github.com/oe-alliance/OpenWebif3/actions/workflows/compile.yml/badge.svg)](https://github.com/oe-alliance/OpenWebif3/actions/workflows/compile.yml)
[![Browser test](https://github.com/oe-alliance/OpenWebif3/actions/workflows/browser-test.yml/badge.svg)](https://github.com/oe-alliance/OpenWebif3/actions/workflows/browser-test.yml)
[![Ruff Status](https://github.com/oe-alliance/OpenWebif3/actions/workflows/ruff.yml/badge.svg)](https://github.com/oe-alliance/OpenWebif3/actions/workflows/ruff.yml)
[![Lint Status](https://github.com/oe-alliance/OpenWebif3/actions/workflows/pylint.yml/badge.svg)](https://github.com/oe-alliance/OpenWebif3/actions/workflows/pylint.yml)
[![AUTOTAG](https://github.com/oe-alliance/OpenWebif3/actions/workflows/autotag.yml/badge.svg)](https://github.com/oe-alliance/OpenWebif3/actions/workflows/autotag.yml)

[![Plugin Version](https://img.shields.io/github/v/tag/oe-alliance/OpenWebif3?label=Latest%20Version&color=darkviolet)](https://github.com/oe-alliance/OpenWebif3/tags)
[![Latest Release](https://img.shields.io/github/release-date/oe-alliance/OpenWebif3?label=From&color=darkviolet)](https://github.com/oe-alliance/OpenWebif3/releases/latest)
[![Github last commit](https://img.shields.io/github/last-commit/oe-alliance/OpenWebif3)](https://github.com/oe-alliance/OpenWebif3)
[![GitHub Activity](https://img.shields.io/github/commit-activity/y/oe-alliance/OpenWebif3.svg?label=commits)](https://github.com/oe-alliance/OpenWebif3/commits)
[![GitHub Activity](https://img.shields.io/github/commit-activity/m/oe-alliance/OpenWebif3.svg?label=commits)](https://github.com/oe-alliance/OpenWebif3/commits)

## Screenshots
### Modern interface
| TV | EPG |
|---|---|
| ![TV](screenshots/modern-tv.png) | ![EPG](screenshots/modern-epg.png) |

| Timers | Dark theme |
|---|---|
| ![Timers](screenshots/modern-timers.png) | ![Dark theme](screenshots/modern-dark.png) |

<img src="screenshots/modern-phone.png" alt="TV on a phone" width="260">

### Classic interface
| TV | EPG | Timers |
|---|---|---|
| ![TV](screenshots/classic-tv.png) | ![EPG](screenshots/classic-epg.png) | ![Timers](screenshots/classic-timers.png) |

## Usage
To find out how to access it from your browser, go to OpenWebif's configuration via your receiver's Plugins page. You'll see the `http...` address to use at the bottom.

## Documentation
The [API documentation](doc/API.md) describes all requests that apps and scripts can use.

`python3 doc/build_api.py` creates a page with search from it (`doc/build/html/index.html`).
It also checks that every endpoint and parameter in the code is documented.

## Found a Problem / Issue / Bug / Missing Feature?
First, check whether it's [already been logged](https://github.com/oe-alliance/OpenWebif3/issues).

Otherwise, feel free to log a new issue or request.

** **Always try the most recent build first to see if this solves the issue!** **

If that doesn't help, please provide as much information as possible!

You'll need to enable the `Debug | Display Tracebacks in browser` setting, either:
- through `OpenWebif configuration`, which can be found via your receiver's `Plugins` page

or 

- by adding the line `config.OpenWebif.displayTracebacks=true` to your receiver's `/etc/enigma2/settings` file

Along with the information on the steps you took that caused the issue, the following will be very useful:
- whether the issue is constant or intermittent
- if it has just recently started happening (perhaps after an update)
- screenshots - a picture really is worth a thousand words!
- whether the issue happens on just one or several browsers
  - try with a mainstream browser (Brave / Chrome / Firefox / Safari / Edge)
  - try disabling browser extensions & plugins
- if you've installed any plugins which could be related to the issue

** **Note that the more detail we get, the sooner we'll be able to investigate!** **

We have limited free time and often only have one configuration at our disposable, so...

If possible, even more helpful details to include are:
- device type and OS (Mac OS / Windows / Android / Apple ...)
- OS or device version (Monterey / Win10 / Android 11 / iOS12 ...)
- browser (Brave / Chrome / Firefox / Safari / Edge ...)

## Want to Help Translate OpenWebif?
Feel free to [contribute to the Weblate project](https://hosted.weblate.org/engage/e2openplugin-OpenWebif/).

---

## Custom SSL Certificate

If you want to use your own certificate, then replace both `/etc/enigma2/key.pem` and `/etc/enigma2/cert.pem` with your own key and cert, in PEM format.

Restart Enigma2 after replacing those files.

### Using your own CA

You can also put the ca cert as `/etc/enigma2/ca.pem` and enable HTTPS Client Cert auth in settings you can even login using Client certs signed by the same CA auth.

It doesn't bypass the password login yet and you should of course use your own CA, because else any client with a key signed by that CA auth can login, as there is no option to limit access to certain users (yet, and probably newer will be).

See also [E2OpenPlugins #215](https://github.com/E2OpenPlugins/e2openplugin-OpenWebif/issues/215)

### Problems with a custom Certificate

Creating key and cert is beyond the scope of this readme.
I found [Ivan Ristić's openssl cookbook](https://www.feistyduck.com/books/openssl-cookbook/) helpful.

FWIW, an `ecparam` `secp384r1` key and a `ecdsa-with-SHA256` cert with 4 SAN worked just fine on the following;

```bash
root@vuduo4kse:~# date ; cat /etc/os-release 
Wed Nov 29 22:58:24 CET 2023
ID=openbh
NAME="openbh"
VERSION="5.1"
VERSION_ID=5.1
PRETTY_NAME="openbh 5.1"
```

---

## Development Information

See what's been happening, check out the [OpenWebif changelog](CHANGES.md)

### Dependencies
The following additional packages need to be installed:  
_(dependencies should be handled by using ipkg/opkg packages)_

    python3-pprint
    python3-jinja2
    python3-json
    python3-unixadmin
    python3-misc
    python3-twisted-web
    python3-pyopenssl
    python3-compression
    python3-ipaddress


### File Paths ###
The OpenWebif plugin's files are located on the enigma2 box at `/usr/lib/enigma2/python/Plugins/Extensions/OpenWebif`

The page templates are Jinja2 files (`.j2`) in `controllers/views/`. They are compiled
on first use and a changed file is reloaded on the next request, no compile step and no restart is needed.

---

### Updating Assets
Find out how to [make changes to OpenWebif's JS & CSS assets](sourcefiles/README.md).

## Translation status

[![Translation status](https://hosted.weblate.org/widgets/e2openplugin-OpenWebif/-/e2openplugin-OpenWebif/open-graph.png)](https://hosted.weblate.org/engage/e2openplugin-OpenWebif/)

---

### 📜 License Information [![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](https://www.gnu.org/licenses/gpl-3.0)

This is free software; you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation

This plugin is released under GPLv3. See [LICENSE](LICENSE) for full details.

<img width="120" height="58" alt="GPLv3_Logo svg" src="https://github.com/user-attachments/assets/67d32b0a-2a44-4fa9-a972-202daf28808e" />

---

### 🤝 Contributing & Contact

OpenWebif is created by users for users and we welcome every contribution. There are no highly paid developers. There are only users who have seen a problem and done their best to fix it. This means OpenWebif will always need the contributions of users like you. How can you get involved?

For questions or feedback, feel free and please open an issue or contribute with a Pull Request!

Pull requests are very welcome for:
- **Coding:** Developers can help by fixing a bug, adding new features, Integration improvements, Feature enhancements
- **Localization:** Translate into your native language.
- **Helping users:** Our support process relies on enthusiastic contributors like you to help others.

Your contribution is very welcome! Follow these steps:

1. 🍴 Fork this repository
2. 🔄 Create a branch for your feature
3. 💻 Make your changes
4. ✅ Commit using conventional messages
5. 📤 Push to your branch
6. 🔍 Open a Pull Request

Enjoy and help us improve it today. :)

### 🚨 Disclaimer

The project author is not responsible for how this software is used by others. It is not intended to be used for accessing or distributing copyrighted materials without authorization.
Users are solely responsible for determining the legality of their actions.

This repository has no control over the streams, links, or the legality of the content provided by the different hosts (including all mirror sites). It is the end user's responsibility to ensure the legal use of these streams, and we strongly recommend verifying that the content complies with all applicable laws, including copyright laws and regulations of your countrys jurisdiction before use.

---

### 🤝 Contributing Details

For detailed contributing guidelines including testing procedures and AI policy, please see [CONTRIBUTING.md](https://github.com/oe-alliance-plugins/.github/blob/main/docs/CONTRIBUTING.md).

---

⭐️ If you find this plugin useful, please give it a star on GitHub!
Thanks! ❤️ 💞 💖 ❤️‍🔥 💗
