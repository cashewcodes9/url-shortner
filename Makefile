.DEFAULT_GOAL := help

.PHONY: help install setup dev build start prod \
        db-up db-down db-migrate db-migrate-deploy db-generate db-studio \
        lint lint-fix format format-check typecheck \
        test test-watch test-coverage

help: ## Show this help
	@echo "Available commands:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-18s\033[0m %s\n", $$1, $$2}'

install: ## Install dependencies (runs `prisma generate` via postinstall)
	yarn install

setup: install db-up db-migrate ## First-time setup: install deps, start Postgres, run migrations

## --- App ---

dev: ## Start the app in watch mode (tsx)
	yarn dev

build: ## Compile TypeScript to dist/
	yarn build

start: ## Run the app with tsx (no watch)
	yarn start

prod: build ## Compile then run the app from dist/
	yarn prod

## --- Database ---

db-up: ## Start Postgres via Docker Compose (dev + test databases)
	yarn db:up

db-down: ## Stop the Postgres container
	yarn db:down

db-migrate: ## Create/apply Prisma migrations against DATABASE_URL
	yarn db:migrate

db-migrate-deploy: ## Apply committed migrations (no schema diffing)
	yarn db:migrate:deploy

db-generate: ## Regenerate the Prisma client
	yarn db:generate

db-studio: ## Open Prisma Studio to browse data
	yarn db:studio

## --- Quality ---

lint: ## Run ESLint
	yarn lint

lint-fix: ## Run ESLint with auto-fix
	yarn lint:fix

format: ## Format all files with Prettier
	yarn format

format-check: ## Check formatting without writing
	yarn format:check

typecheck: ## Type-check without emitting files
	yarn typecheck

## --- Testing ---

test: ## Run all tests (unit + integration + e2e); requires db-up
	yarn test

test-watch: ## Run tests in watch mode
	yarn test:watch

test-coverage: ## Run tests with coverage report
	yarn test:coverage
