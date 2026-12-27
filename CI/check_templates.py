#!/usr/bin/env python3
# Compile all Jinja2 templates (*.j2) to find syntax errors.

from pathlib import Path
import sys

from jinja2 import Environment, FileSystemLoader

views = Path(__file__).resolve().parent.parent / "plugin" / "controllers" / "views"
environment = Environment(loader=FileSystemLoader(str(views)), lstrip_blocks=True, trim_blocks=True)
environment.filters["websafe"] = str
errors = 0
templates = sorted(views.rglob("*.j2"))
for template in templates:
	name = str(template.relative_to(views))
	try:
		environment.get_template(name)
	except Exception as error:
		errors += 1
		print(f"{name}:{getattr(error, 'lineno', '?')}: {error}")
print(f"{len(templates)} templates checked, {errors} errors")
sys.exit(1 if errors else 0)
