---
date: 2026-12-20 12:00:00 +0100
title: Boring deploys for a small research tool
description: A small Docker setup and CI configuration for easy deployment.
topic: DevOps
published: true
---

Small internal tools are often deployed by hand. Someone logs into a server, pulls the code, compiles a few things, restarts the web server and hopes. It works until the one person who knows the steps is on holiday.

One tool I worked on was a good example: a Python web app, a couple of C++ components that have to be compiled, and a database that must survive every upgrade. This is the setup I ended up with.

## One image that contains everything

The Dockerfile has two stages. The first compiles the C++ components; the second is the runtime, and copies only the compiled results. Stripped down to its shape, it looks like this:

```dockerfile
# stage 1: compile the native components
FROM debian:stable-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends build-essential
COPY native/ /build/native/
RUN make -C /build/native

# stage 2: the runtime gets the app and the compiled results, nothing else
FROM python:3-slim AS runtime
COPY app/ /srv/app/
COPY --from=build /build/native/bin/ /srv/app/bin/
```

The compiler never reaches production, and the runtime image is smaller. More importantly, the image is now the single definition of "what the app needs". There is no list of steps in someone's head.

## Keep data and configuration outside the image

An image should be replaceable at any time. Two things must not be replaced with it:

| What | Where it lives | How it gets in |
| --- | --- | --- |
| Application data and the database | a directory on the host | mounted as a volume |
| Server-specific configuration | a file on the host | mounted read-only |

On first start, a small entrypoint script creates the database if the volume is empty and runs migrations if it is not. Upgrading the app then means: start the new image on the same volume. The data stay where they were.

> If deleting the container would lose something, it does not belong in the container.

## Three stages in CI

The pipeline is `build -> test -> deploy`.

1. **Build** the image once and tag it with the commit hash. That tag never moves, so "what is running" always has an exact answer.
2. **Test** the same image twice. Unit tests run *inside* it, because it already contains the compiled tools and dependencies. A smoke test starts the container, waits for it to answer, and checks two things: the web server serves the frontend, and a health-check endpoint answers with the expected response. After that comes the full test suite run.
3. **Deploy** is a manual button, and only for tagged versions that are already merged into `main`. The job pulls the tested image and replaces the running container.

<aside class="article-callout">
  <p><strong>The smoke test is the important one.</strong> Unit tests prove the code works. The smoke test proves the <em>image</em> works: web server config, file permissions, database setup. Those are often things that break when migrating from another machine.</p>
</aside>

## Restarts without a babysitter

On the server, the container runs with Podman and a systemd unit (a Quadlet file), so it starts on boot and restarts if it crashes. Logs go to the journal like any other service. Nobody needs to remember a `docker run` command with five flags.

## What "boring" bought us

- **Deploys are a button,** and a failed test stops them before they reach anyone.
- **Rollbacks are a tag:** deploy the previous image, the data volume is untouched.
- **New developers** build and run the same image locally that production runs.

## Issue?

The only issue I found while I was learning was the simplicity of the commands. It does not seem like an issue, but an advantage, until you have to write it from memory. It sounds silly, but when you tell someone you know how to write a Dockerfile and then sit in awkward silence as both of you stare at a blank file, then you will remember this article :D

None of this needs Kubernetes, a platform team or a big budget. A two-stage Dockerfile, two volumes and a three-stage pipeline are enough to make deploying a small tool the least interesting part of the week.
