##########################################################################
# OpenWebif: Jinja2 template rendering
##########################################################################
# Copyright (C) 2026 jbleyel and E2OpenPlugins
#
# This program is free software; you can redistribute it and/or modify it
# under the terms of the GNU General Public License as published by
# the Free Software Foundation; either version 3 of the License, or
# (at your option) any later version.
##########################################################################

# Templates (*.j2) are compiled on first use and cached. A changed file is
# reloaded on the next request, no build step is needed.

import builtins
from importlib import import_module
import time

from jinja2 import ChainableUndefined, Environment, FileSystemLoader, Undefined

from .defaults import VIEWS_PATH


def autoCall(value):  # Cheetah calls a callable placeholder value.
	return value() if callable(value) and not isinstance(value, Undefined) else value


def finalize(value):  # Cheetah prints None as an empty string.
	value = autoCall(value)
	return "" if value is None else value


def webSafe(value):  # Same as the Cheetah WebSafe filter, only & < > are escaped.
	value = autoCall(value)
	return "" if value is None else str(value).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def tryCall(default, function, *args):  # Replacement for the Cheetah "#try ... #except".
	try:
		return function(*args)
	except Exception:
		return default


def gettext(text):  # The enigma2 translation function from builtins.
	return builtins._(text)


def pyImport(module, *names):  # Replacement for the Cheetah "#from module import names".
	module = import_module(module)
	values = tuple(getattr(module, x) for x in names)
	return values[0] if len(values) == 1 else values


environment = Environment(
	loader=FileSystemLoader(VIEWS_PATH),
	auto_reload=True,
	finalize=finalize,
	keep_trailing_newline=True,
	lstrip_blocks=True,
	trim_blocks=True,
	undefined=ChainableUndefined
)
environment.filters["websafe"] = webSafe
environment.globals.update({x.__name__: x for x in (abs, all, any, bool, chr, divmod, enumerate, float, hex, int, isinstance, len, list, max, min, ord, repr, reversed, round, sorted, str, sum, tuple, zip)})
environment.globals.update(_=gettext, pyimport=pyImport, time=time, trycall=tryCall)


def renderTemplate(name, args):
	return environment.get_template(name).render(args)
