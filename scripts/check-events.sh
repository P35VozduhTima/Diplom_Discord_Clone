#!/bin/sh
set -e
diff -u backend/src/realtime/events.ts frontend/src/api/events.ts
