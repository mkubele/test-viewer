#!/bin/sh
set -e

# Fix permissions on the data directory (volume may be owned by root)
chown -R nodejs:nodejs /app/data

# Drop to non-root user and run the application
exec su-exec nodejs node src/index.js
