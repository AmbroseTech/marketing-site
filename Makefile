.PHONY: up down test lint typecheck build migrate seed

up:
	docker compose up -d --build

down:
	docker compose down

test:
	pnpm test:coverage

lint:
	pnpm lint

typecheck:
	pnpm typecheck

build:
	pnpm build

migrate:
	pnpm db:migrate

seed:
	pnpm db:seed
