# CES Anatomy Journal

Interactive 3D anatomy viewer and learning journal for the National Academy of Sports Medicine (NASM) Corrective Exercise Specialist (CES) course.

The app is inspired by Zygote Body: orbit a self-contained 3D human, fade anatomical layers, and click structures to study them. The NASM CES muscular system and learning journal remain the primary study experience. A built-in journal tracks Not Started / In Progress / Learned status, confidence, notes, and date-stamped entries.

## Features

- 360° orbit, zoom, pan, and camera presets (Anterior, Posterior, Left Lateral, Right Lateral, Upper Body, Lower Body, Reset View)
- Zygote-style layer controls with visibility toggles and opacity sliders for Skin / Body Surface, Superficial Muscles, Deep Muscles, Connective Tissue / Tendons & Ligaments, Skeletal System, Internal Organs, Cardiovascular System, and Nervous System
- Individually selectable muscle meshes covering NASM CES regions from the cervical spine to the foot, plus clickable bones, organs, vessels, nerves, and connective tissues
- Search and filter with a quick focus on NASM CES Muscles or All Anatomy Systems
- Anatomy, Learning Progress, and NASM CES Distortion view modes (Upper Crossed, Lower Crossed, Pronation Distortion)
- Per-muscle origin, insertion, action, Overhead Squat Assessment compensations, and the 4-step Corrective Exercise Continuum
- Local persistence with Export JSON / Import JSON backup
- Flashcard “Test Yourself” mode

A Male / Female toggle switches the 3D body. Anatomy meshes are bundled locally from BodyParts3D 3.0 (CC BY 4.0), Open3DModel (CC BY-SA 4.0), ClassTodo / open-anatomy-3d female skin, hands, feet, and breasts (CC BY 4.0), and Marrow Atlas female organs (CC BY-SA 4.0). See `CREDITS.md` and `public/models/ATTRIBUTION.txt`.

This is an original educational study aid. It is not affiliated with NASM or Zygote Body, and it is not a substitute for official course materials.

## Run locally

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run preview
```

## GitHub Pages

The production site is published at [https://fatcatkum-llm.github.io/body-comoposition/](https://fatcatkum-llm.github.io/body-comoposition/).

Pushes to `main` run `.github/workflows/deploy-pages.yml`, which builds the Vite app with `base: '/body-comoposition/'` and deploys `dist/` to GitHub Pages. Local `npm run dev` and `npm run build` keep `base: '/'`.

## Rebuild anatomy assets

Source OBJ archives are not stored in this repository. After placing BodyParts3D 3.0 and Open3DModel files in the paths expected by the script:

```bash
python3 scripts/build_anatomy_assets.py
python3 scripts/build_female_anatomy.py
```
