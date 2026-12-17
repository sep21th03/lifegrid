# Autumn Serenity preview - plan
Output: ../autumn-serenity-preview.html (build.sh concatenates parts)
Parts: 01_head.html (css+html), 02_ui.js, 03_core.js (renderer, noise, sky, terrain, lights),
04_water.js (CPU height-field ripple sim -> RGBA8 tex, planar reflection RT, refraction RT, water shader),
05_trees.js (maple: bark tubes + real maple-leaf instanced geometry), 06_life.js (falling/floating leaves, koi, rocks, grass),
07_main.js (input, loop, quality, HW bridge).
Palette: forest #1D2925, lake #344E48, orange #C66A37, gold #DDB36C, red #963F30, ivory #F3E6D0.
Interaction: tap/drag on canvas = ripples; fast vertical flick = scroll; tree tap = shake; fish flee on tap.
