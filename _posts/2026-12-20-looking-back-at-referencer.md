---
date: 2026-12-20 10:00:00 +0100
title: Looking back at Referencer
description: What my secondary-school C++ and OpenGL project taught me, and what I would do differently today.
topic: Graphics programming
published: true
---

For my secondary-school final project I built [Referencer](https://github.com/ganostuz/Referencer), a desktop app for artists that keeps 2D reference images and 3D models in one workspace. It is written in C++20 with OpenGL, GLFW, Dear ImGui and Assimp, and it has a live shader editor where you can rewrite how a model is lit and press F5 to see the result.

I recently came back to it to tidy it up for this portfolio. Reading your own code years later is humbling, and also useful: the bugs are a very honest record of what I did not know yet.

![Referencer with 2D paintings, a 3D bust, light settings and the shader editor open](/assets/img/writing/referencer-workspace.jpg)

## What still holds up

**The idea.** Reference-board apps handle images well, and 3D viewers handle models well, but I wanted both side by side, with control over light and material. That combination is still the reason the project exists.

**Doing the hard parts myself.** I wrote the renderer, the model loading pipeline and the viewport system instead of hiding behind an engine. It took longer, but it is why I understand what a model matrix or a framebuffer actually is.

## Bugs that taught me something

### Who owns this object?

Viewports were created with `new` and stored as raw pointers in a list. When a viewport was closed, it was removed from the list but never deleted. Every closed viewport leaked its textures and buffers. The base class also had no virtual destructor, so even a `delete` would not have cleaned up a 3D viewport properly.

> Every `new` needs an owner who will say `delete`. If you cannot name the owner, you have a leak.

Today I would use `std::unique_ptr` from the start and never think about it again.

### Shortcuts that fire while you type

`H` hides a viewport and `Delete` removes it. Which is great, until you rename a layer called "Head" and the viewport disappears on the first letter. Dear ImGui tells you when a text field is active (`WantTextInput`); the shortcuts simply never asked.

### Checking the wrong thing

After linking a shader program, the code checked whether it *compiled*, using the shader function on a program object:

```cpp
glGetShaderiv(m_programID, GL_COMPILE_STATUS, &success);   // before
glGetProgramiv(m_programID, GL_LINK_STATUS, &success);     // after
```

OpenGL does not complain loudly about this kind of mistake. It just quietly reports an error code nobody reads, and the link errors that the shader editor should have shown were invisible.

### Caches outlive what they cache

Uniform locations were cached by name, which is a good idea. But after the shader editor recompiled a program, the cache still held locations from the *old* program. One line, `cache.clear()` after relinking, fixed it. Any cache needs an answer to "when does this become invalid?"

### Matrix order matters

Scaling a model made it drift away from the centre of the screen, because the transformations were applied in the wrong order. Translate to the origin first, then scale, then move into place. I knew the rule from school; I just had not felt it yet.

## What I would do differently

- **Use package managers instead of copying libraries into the repository.** I vendored Assimp and libcurl so that anyone could build without installing dependencies. In practice it made the repository huge and the libraries outdated. Asking for `glfw`, `assimp` and `curl` from the system is simpler for everyone.
- **Write a few tests for the non-graphics parts.** File formats and settings are easy to test, and they are where silent bugs hide.
- **Turn on every warning and the OpenGL debug output** from day one.

## Why keep it

Referencer is no longer maintained, and that is fine. It is the project where I learned that software is mostly about state: who owns it, when it changes, and who needs to know.
