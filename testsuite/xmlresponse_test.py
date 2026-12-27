#!/usr/bin/env python3
# Checks that the XML of /web/... and /bouqueteditor/web/... stays exactly the same. No box is needed.
# The expected XML in data/xmlresponses.json was created with the former templates.

import sys
from importlib.util import module_from_spec, spec_from_file_location
from json import load
from os import environ
from pathlib import Path
from time import tzset
import unittest
from xml.etree import ElementTree

TESTSUITE = Path(__file__).resolve().parent

sys.dont_write_bytecode = True
environ["TZ"] = "Europe/Berlin"  # The times in epgxmltv depend on it.
tzset()

# Loaded as a file, the package needs enigma2.
spec = spec_from_file_location("xmlresponse", TESTSUITE.parent / "plugin/controllers/xmlresponse.py")
xmlresponse = module_from_spec(spec)
spec.loader.exec_module(xmlresponse)

with open(TESTSUITE / "data/xmlresponses.json", encoding="UTF-8") as fd:
	SAMPLES = load(fd)


class XMLResponseTest(unittest.TestCase):
	maxDiff = None

	def testAllHaveSamples(self):
		self.assertEqual(set(SAMPLES), set(xmlresponse.XML_RESPONSES))

	def testSamples(self):
		for name, sample in SAMPLES.items():
			with self.subTest(name):
				self.assertEqual(xmlresponse.XML_RESPONSES[name](sample["data"]), sample["xml"])

	def testErrors(self):  # Missing parameters
		for name, response in xmlresponse.XML_RESPONSES.items():
			if name not in ("about", "getcurrent"):  # They have no parameters.
				with self.subTest(name):
					ElementTree.fromstring(response({"result": False, "message": "error"}))


if __name__ == "__main__":
	unittest.main()
