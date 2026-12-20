---
date: 2026-12-20 11:00:00 +0100
title: "Shaders for artists: values and planes"
description: Two short fragment shaders that simplify values of object, into a few flat values and a few flat planes.
topic: Graphics programming
published: true
---

Anyone who has studied portrait drawing knows the two big simplifications. First the **values**: squint at a head and it falls into light, half-tone and shadow. Then the **planes**: the front of the forehead, the side of the cheek, the underside of the jaw, each a flat surface facing one direction. Get these right and the drawing looks solid; get them wrong and no amount of detail will save it.

Artists practise this with value sketches and plaster planes-of-the-head models such as the Asaro head. With a few lines of shader code you can get the same studies from *any* 3D model, and change the light in real time. My reference app, [Referencer](https://github.com/ganostuz/Referencer), has a shader editor that recompiles a model's fragment shader when you press F5, so you can try these live.

![A classical head reduced to three flat values: light, half-tone and shadow](/assets/img/writing/igea-notan.jpg)

*A public 3D scan of a classical head (Igea), drawn with the three-value shader from this article.*

## Why normal shading hides the big shapes

A fragment shader decides the colour of every pixel. For lighting it uses the surface **normal**, the direction the surface faces at that point, and compares it with the direction of the light. On a smooth model the normal changes a little from pixel to pixel, so the light changes gradually too.

![The same head with ordinary smooth shading](/assets/img/writing/igea-smooth.jpg)

*The same scan with ordinary smooth shading.*

That is realistic, but it is exactly what makes a reference hard to study: the big shapes are hidden behind soft gradients and shiny highlights. Both techniques below remove information on purpose.

## Technique 1: reduce the light to three values

The first shader keeps the model as it is and only changes how light is turned into colour. Instead of a smooth gradient, every pixel is sorted into one of three values:

```glsl
const vec3 LIGHT_VALUE  = vec3(0.92, 0.88, 0.80);
const vec3 HALF_VALUE   = vec3(0.55, 0.50, 0.46);
const vec3 SHADOW_VALUE = vec3(0.16, 0.15, 0.17);

vec3 n = normalize(Normal);
vec3 l = normalize(light.position - FragPos);
float d = dot(n, l);   // 1 = facing the light, 0 = edge-on, below 0 = turned away

vec3 color = d > 0.55 ? LIGHT_VALUE : (d > 0.05 ? HALF_VALUE : SHADOW_VALUE);
```

`dot(n, l)` measures how directly the surface faces the light. Two thresholds cut that range into three bands, the same decision an artist makes in a notan or three-value sketch: *is this part in the light, turning away, or in shadow?* The two numbers are worth playing with. Moving the first one changes how much of the form counts as fully lit.

On a detailed scan this already reads well, and it shows how the shadow shapes, not the outlines, describe the face. But small details such as the hair and the damage on the cheek still break into many tiny patches, because every bump has its own normal. For more sophisticated approach we could compute some kind of score for each plane and head as whole, but this way it would go outside of competence of shaders and will require additional programming. 

## Technique 2: simplify the mesh, then shade each triangle flat

To see planes rather than values, the model itself has to become simpler. The scan below was reduced to about 3,000 triangles with quadric mesh simplification, and drawn with a shader that ignores the stored normals completely:

```glsl
// one normal per triangle, rebuilt from screen-space derivatives
vec3 n = normalize(cross(dFdx(FragPos), dFdy(FragPos)));
```

`dFdx` and `dFdy` give the change in position between neighbouring pixels. Their cross product is perpendicular to the triangle the pixel lies on, so every triangle gets exactly one normal and one flat value.

![The same head simplified to about 3,000 flat-shaded triangles](/assets/img/writing/igea-lowpoly.jpg)

*The scan simplified to about 3,000 triangles, one flat value per triangle.*

Now the triangles *are* the planes. The brow ridge, the side plane of the nose and the turn of the cheek each read as a few flat facets, much like a sculptor's simplification. This is the better approach for studying form: the simplification happens in the geometry, so the planes stay put when you move the light.

<aside class="article-callout">
  <p><strong>Try it:</strong> the triangle count is the coarseness control. On this head, 3,000 triangles keeps the eyes, nose and mouth readable; at 800 the face dissolves into blocks. Smoother, simpler heads hold up at lower counts.</p>
</aside>

## Using them as study tools

- **Move the light.** In the value shader the shadow shapes change; in the low-poly version you see which planes turn into shadow first. This is the exercise these models were made for.
- **Squint test without squinting.** Both views show what you are trying to see when you squint at a reference.
- **Compare with the smooth version.** Switching between shaders shows how much of a face's form is carried by a few values and a few large planes.

For shaders that suit your case, you can visit [ShaderToy](https://www.shadertoy.com/) for inspiration or simply ask your favourite AI model. And of course, you can always use classical approaches like the [Asaro head](https://sketchfab.com/3d-models/asaro-head-9d26548182f8465a8e97371a9170561e).

