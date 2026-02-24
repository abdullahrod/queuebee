#!/bin/sh
# Allow TCP connections from any host (for host machine connecting to Docker)
echo "host all all 0.0.0.0/0 trust" >> "$PGDATA/pg_hba.conf"
echo "host all all ::/0 trust" >> "$PGDATA/pg_hba.conf"
