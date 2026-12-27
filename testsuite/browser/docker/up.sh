#!/bin/bash
# Starts the box. Its clock always starts at the same time, so the expected results stay valid.
set -e
docker compose build
START=1797361800  # 2026-12-15 20:10:00 in Berlin, see also NOW in box.mjs.
FAKE_OFFSET=$(printf '%+d' $((START - $(date +%s))))
export FAKE_OFFSET
exec docker compose up --detach --wait --force-recreate "$@"
