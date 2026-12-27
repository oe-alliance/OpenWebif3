# libfaketime breaks time.sleep(): Python waits for an absolute time and libfaketime shifts it, too.
import select
import time


def sleep(seconds):
	select.select([], [], [], seconds)


time.sleep = sleep
