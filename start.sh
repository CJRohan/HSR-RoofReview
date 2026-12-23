#!/bin/bash
set -eu
if ! curl -fsS http://127.0.0.1:5555/ >/dev/null 2>&1; then
  nohup python app.py > /tmp/roof-review.log 2>&1 </dev/null &
fi
