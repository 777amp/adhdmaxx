# Standard tooling only: npm, Git, Expo.
set shell := ["bash", "-euo", "pipefail", "-c"]

default:
    @just --list

install:
    npm install

start:
    npm run start

go:
    npm run start:go

dev-client:
    npm run start:dev-client

check:
    npm run check

format:
    npm run format

typecheck:
    npm run typecheck

doctor:
    npm run doctor

sync:
    bash scripts/sync.sh
