CONFIG=docker-compose.local.yml
PROJECT=portfolio
COMPOSE=docker compose --file $(CONFIG) --project-name $(PROJECT)
MANAGE=python manage.py


ifeq (shell, $(firstword $(MAKECMDGOALS)))
  RUN_ARGS := $(lastword $(MAKECMDGOALS))
  $(eval $(RUN_ARGS):;@:)
endif


.PHONY: up
up: export DOCKER_BUILDKIT := 1
up: export COMPOSE_BAKE := true
up: export COMPOSE_DOCKER_CLI_BUILD=1
up:
	$(COMPOSE) up -d --remove-orphans

.PHONY: stop
stop:
	$(COMPOSE) stop

.PHONY: rebuild
rebuild: export DOCKER_BUILDKIT := 1
rebuild: export COMPOSE_BAKE := true
rebuild: export COMPOSE_DOCKER_CLI_BUILD=1
rebuild:
	$(COMPOSE) down
	$(COMPOSE) pull --include-deps --ignore-buildable
	$(COMPOSE) build

.PHONY: shell
shell:
	$(COMPOSE) exec $(RUN_ARGS) /bin/bash

.PHONY: run
run:
	$(MANAGE) runserver 0.0.0.0:8000

.PHONY: assets
assets:
	$(COMPOSE) run --rm assets
