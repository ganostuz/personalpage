---
title: Boring deploys for a small research tool
description: Little docker setup and CI configuration for easy deployment.
topic: DevOps
published: true
---

Small internal tools are often deployed by hand. Someone logs into a server, pulls the code, compiles a few things, restarts Apache and hopes. It works until the one person who knows the steps is on holiday.

The annotation tool I work on at Lexical Computing was a good example: a Python web app behind Apache, plus two C++ programs for tagging and lemmatization that have to be compiled, plus a SQLite database that must survive every upgrade. This is the setup I ended up with. 

## One image that contains everything

The Dockerfile has two stages. The first compiles the C++ tools; the second is the runtime, and copies only the compiled results:

```dockerfile
FROM debian:trixie-slim AS build
WORKDIR /build
RUN apt-get update && apt-get install -y --no-install-recommends build-essential
COPY ./modules ./modules
RUN make -C ./modules/RFTagger/src && make -C ./modules/lib/cstlemma/src

FROM python:3.14-slim AS runtime
RUN apt-get update && apt-get install -y --no-install-recommends apache2 sqlite3
COPY ./web ./web
COPY --from=build /build/modules ./modules
```

The compiler never reaches production, and the runtime image is smaller. More importantly, the image is now the single definition of "what the app needs". There is no list of steps in someone's head.

## Keep data and configuration outside the image

An image should be replaceable at any time. Two things must not be replaced with it:

| What | Where it lives | How it gets in |
| --- | --- | --- |
| Annotation data and the database | a directory on the host | mounted as a volume |
| `config.py` with server-specific settings | a file on the host | mounted read-only |

On first start, a small entrypoint script creates the database if the volume is empty and runs migrations if it is not. Upgrading the app then means: start the new image on the same volume. The data stay where they were.

> If deleting the container would lose something, it does not belong in the container.

## Three stages in CI

The pipeline is `build → test → deploy`.

1. **Build** the image once and tag it with the commit hash. That tag never moves, so "what is running" always has an exact answer.
2. **Test** the same image twice. Unit tests run *inside* it, because it already contains the compiled tools and dependencies. A smoke test starts the container, waits for it to answer, and checks two things: Apache serves the frontend, and the login endpoint rejects a fake account with a proper error. After that comes the full test suite run.
3. **Deploy** is a manual button, and only for tagged versions that are already merged into `main`. The job pulls the tested image and replaces the running container.

<aside class="article-callout">
  <p><strong>The smoke test is the important one.</strong> Unit tests prove the code works. The smoke test proves the <em>image</em> works: Apache config, file permissions, db setup. Those are often things that break when migrating from another machine.</p>
</aside>

## Restarts without a babysitter

On the server, the container runs with Podman and a systemd unit (a Quadlet file), so it starts on boot and restarts if it crashes. Logs go to the journal like any other service. Nobody needs to remember a `docker run` command with five flags.

## What "boring" bought us

- **Deploys are a button,** and a failed test stops them before they reach anyone.
- **Rollbacks are a tag:** deploy the previous image, the data volume is untouched.
- **New developers** build and run the same image locally that production runs.

## Issue?

Only issue I found while I was learning was simplicity of commands. It does not seem like issue, but advantage, until you have to write it from memory. It sounds silly, but when you tell someonce you know how to write dockerfile and then sit in awkward silence as both of you stare at blank file, than you will remember this article:D .

None of this needs Kubernetes, a platform team or a big budget. A two-stage Dockerfile, two volumes and a three-stage pipeline are enough to make deploying a small tool the least interesting part of the week.
