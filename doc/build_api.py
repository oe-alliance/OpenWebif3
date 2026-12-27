#!/usr/bin/env python3
# Creates the API documentation as one HTML page from API.md. Only needs Python.
#
# python3 doc/build_api.py          check API.md and write build/html/index.html
# python3 doc/build_api.py --check  only check that API.md and the controllers match

import ast
from html import escape
from pathlib import Path
import re
import sys

DOC = Path(__file__).resolve().parent
PLUGIN = DOC.parent / "plugin"
CONTROLLERS = PLUGIN / "controllers"
OUTPUT = DOC / "build" / "html" / "index.html"
SOURCE_URL = "https://github.com/oe-alliance/OpenWebif3"

# Controller and class: prefix of the headings in API.md
SOURCES = {
	("web.py", "WebController"): "",
	("web.py", "ApiController"): "",
	("BQE.py", "BQEWebController"): "bouqueteditor/",
}
LANGUAGES = {"xml": "XML", "json": "JSON", "text": "Text", "bash": "Shell"}


# Check API.md against the code

def getParameters(function, functions, seen):  # Names of all URL parameters a function reads, also in the functions it calls.
	if function.name in seen:
		return set()
	seen.add(function.name)
	names = set()
	for node in ast.walk(function):
		if isinstance(node, ast.Call):
			name = node.func.attr if isinstance(node.func, ast.Attribute) else getattr(node.func, "id", "")
			if name in ("getUrlArg", "testMandatoryArguments") and len(node.args) > 1:
				names.update(x.value for x in ast.walk(node.args[1]) if isinstance(x, ast.Constant))
			elif name == "buildCommand" and isinstance(node.args[0], ast.Constant):
				names.update(node.args[0].value.split(","))
			elif name in functions and not name.startswith("_"):
				names |= getParameters(functions[name], functions, seen)
		elif isinstance(node, ast.Subscript) and ast.unparse(node.value) == "request.args" and isinstance(node.slice, ast.Constant):
			names.add(node.slice.value)
		elif isinstance(node, ast.Compare) and isinstance(node.left, ast.Constant) and "request.args" in ast.unparse(node):
			names.add(node.left.value)
	return {x.decode() if isinstance(x, bytes) else x for x in names if x}


def getEndpoints():
	endpoints = {}
	helpers = set()
	for (filename, classname), prefix in SOURCES.items():
		tree = ast.parse((CONTROLLERS / filename).read_text(encoding="utf-8"))
		controller = next(x for x in tree.body if isinstance(x, ast.ClassDef) and x.name == classname)
		functions = {x.name: x for x in controller.body if isinstance(x, ast.FunctionDef)}
		for name, function in functions.items():
			if name.startswith("P_"):
				endpoints[prefix + name.removeprefix("P_")] = getParameters(function, functions, set())
			elif name.startswith("_") and name != "__init__":  # Used by several endpoints, not all of them need every parameter.
				helpers |= getParameters(function, functions, set())
	return endpoints, helpers


def check(sections):
	documented = {x["name"]: {y.strip("` ") for row in x["rows"] for y in row[0].split(",")} for x in sections if x["name"]}
	endpoints, helpers = getEndpoints()
	errors = [f"{x}: not in API.md" for x in endpoints.keys() - documented.keys()]
	errors += [f"{x}: in API.md, but there is no such endpoint" for x, y in documented.items() if x not in endpoints and "/" not in x]
	for name, parameters in endpoints.items():
		missing = parameters - documented.get(name, parameters)
		if missing:
			errors.append(f"{name}: parameters not in API.md: {', '.join(sorted(missing))}")
	errors += [f"{x}: parameter not in API.md" for x in helpers - set().union(*documented.values())]
	return sorted(errors)


# Markdown, only what API.md uses

def inline(text):
	parts = re.split(r"(`[^`]+`)", text)
	for index, part in enumerate(parts):
		if part.startswith("`") and len(part) > 2:
			parts[index] = f"<code>{escape(part[1:-1], quote=False)}</code>"
		else:
			part = escape(part, quote=False)
			part = re.sub(r"\[([^\]]+)\]\(([^)\s]+)\)", r'<a href="\2">\1</a>', part)
			parts[index] = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", part)
	return "".join(parts)


def highlight(code, language):
	code = escape(code, quote=False)
	if language == "json":
		return re.sub(r'("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null|-?\d+(?:\.\d+)?)\b', lambda x: f'<b>{x[1]}</b>{x[2]}' if x[2] else f"<i>{x[1]}</i>" if x[1] else f"<em>{x[3]}</em>", code)
	if language == "xml":
		return re.sub(r"(&lt;[/?]?)([\w:-]+)(.*?)([/?]?&gt;)", r"\1<b>\2</b>\3\4", code)
	return code


def anchor(text):  # Same as on GitHub, so links work in both.
	return re.sub(r"[^\w\- ]", "", text.lower()).replace(" ", "-")


def parse(text):  # A list of sections, one for each heading.
	sections = []
	lines = iter(text.splitlines())
	paragraph = []
	section = {}

	def flush():
		if paragraph:
			section["html"].append(f"<p>{inline(' '.join(paragraph))}</p>")
			paragraph.clear()

	for line in lines:
		if heading := re.match(r"(#+) (.*)", line):
			if section:
				flush()
			level = len(heading[1])
			section = {"level": level, "title": heading[2], "name": heading[2] if level == 3 else "", "rows": [], "html": [], "search": ""}
			sections.append(section)
		elif line.startswith("```"):
			flush()
			language = line[3:]
			code = []
			while (line := next(lines)) != "```":
				code.append(line)
			block = f"<pre><code>{highlight(chr(10).join(code), language)}</code></pre>"
			title = f"{LANGUAGES[language]} example" if section["level"] == 3 else ""
			section["html"].append(f"<details><summary>{title}</summary>{block}</details>" if title else block)
		elif line.startswith("|"):
			flush()
			head = [x.strip() for x in line.strip("|").split("|")]
			next(lines)
			rows = []
			while (line := next(lines, "")).startswith("|"):
				rows.append([x.strip() for x in line.strip("|").split("|")])
			section["rows"] += rows
			body = "".join(f"<tr>{''.join(f'<td>{inline(x)}</td>' for x in row)}</tr>" for row in rows)
			section["html"].append(f"<div class=\"table\"><table><thead><tr>{''.join(f'<th>{x}</th>' for x in head)}</tr></thead><tbody>{body}</tbody></table></div>")
		elif line.startswith("* "):
			flush()
			items = [line[2:]]
			while (line := next(lines, "")).startswith("* "):
				items.append(line[2:])
			section["html"].append(f"<ul>{''.join(f'<li>{inline(x)}</li>' for x in items)}</ul>")
		elif line.strip():
			paragraph.append(line.strip())
		else:
			flush()
	flush()
	return sections


# The page

def getXMLNames():  # Endpoints with an answer in /web/...
	tree = ast.parse((CONTROLLERS / "xmlresponse.py").read_text(encoding="utf-8"))
	table = next(x.value for x in tree.body if isinstance(x, ast.Assign) and x.targets[0].id == "XML_RESPONSES")
	names = {y.value for x in ast.walk(table) if isinstance(x, ast.Dict) for y in x.keys if isinstance(y, ast.Constant)}
	names |= {y.value for x in ast.walk(table) if isinstance(x, ast.Call) and ast.unparse(x.func) == "dict.fromkeys" for y in x.args[0].elts}
	return names


def getPaths(name, xmlNames):
	if name.startswith("bouqueteditor/"):
		command = name.removeprefix("bouqueteditor/")
		return [("JSON", f"/bouqueteditor/api/{command}"), ("XML", f"/bouqueteditor/web/{command}")]
	if "/" in name:
		return [("", name)]
	paths = [("JSON", f"/api/{name}")]
	if name in xmlNames:
		paths.append(("XML", f"/web/{name}"))
	elif name in ("streamm3u", "streamnewm3u", "streamhlsm3u", "streamcurrentm3u", "tsm3u", "videom3u"):
		paths = [("M3U", f"/web/{name.removesuffix('m3u')}.m3u")]
	elif (CONTROLLERS / "views" / "web" / f"{name}.j2").exists():
		dotted = {"servicesm3u": "services.m3u", "servicesxspf": "services.xspf"}.get(name, name)
		paths.append((next((x for x in ("M3U", "XSPF", "RSS", "HTML", "CSS") if name.endswith(x.lower())), "Text"), f"/web/{dotted}"))
	return paths


def createPage(sections):
	version = re.search(r'__version__ = "([^"]+)"', (PLUGIN / "__init__.py").read_text(encoding="utf-8"))[1]
	xmlNames = getXMLNames()
	navigation = []
	content = []
	for section in sections[1:]:
		key = anchor(section["title"])
		body = "".join(section["html"])
		title = escape(section["title"], quote=False)
		if section["name"]:
			paths = "".join(f'<li><span class="format">{x}</span><code>{escape(y)}</code></li>' for x, y in getPaths(section["name"], xmlNames))
			search = escape(f"{section['name']} {re.sub('<[^>]+>', ' ', section['html'][0] if section['html'] else '')} {' '.join(x[0] for x in section['rows'])}".lower())
			navigation.append(f'<li><a href="#{key}">{title}</a></li>')
			content.append(f'<article id="{key}" data-search="{search}"><h3><a href="#{key}">{title}</a></h3><ul class="paths">{paths}</ul>{body}</article>')
		else:
			navigation.append(f'</ul><h2><a href="#{key}">{title}</a></h2><ul>')
			content.append(f'</section><section><h2 id="{key}">{title}</h2>{body}')
	page = (DOC / "template.html").read_text(encoding="utf-8")
	values = {
		"title": escape(sections[0]["title"]),
		"intro": "".join(sections[0]["html"]),
		"version": version,
		"source": SOURCE_URL,
		"navigation": f"<ul>{''.join(navigation)}</ul>".replace("<ul></ul>", ""),
		"content": f"<section>{''.join(content)}</section>".replace("<section></section>", "")
	}
	for key, value in values.items():
		page = page.replace(f"{{{{{key}}}}}", value)
	return page


def main():
	sections = parse((DOC / "API.md").read_text(encoding="utf-8"))
	errors = check(sections)
	for error in errors:
		print(error)
	print(f"{sum(1 for x in sections if x['name'])} endpoints checked, {len(errors)} errors")
	if errors:
		return 1
	if "--check" not in sys.argv:
		OUTPUT.parent.mkdir(parents=True, exist_ok=True)
		OUTPUT.write_text(createPage(sections), encoding="utf-8")
		print(f"{OUTPUT.relative_to(DOC.parent)} written")
	return 0


if __name__ == "__main__":
	sys.exit(main())
