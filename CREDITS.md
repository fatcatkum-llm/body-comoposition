# Credits and licenses

This viewer bundles locally hosted anatomy meshes. Keep these credits with any redistribution of the GLB files or screenshots of the models.

## Male model (`public/models/anatomy.glb`)

BodyParts3D 3.0
- Source: The Database Center for Life Science, BodyParts3D / Anatomography
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
- Used for skin, NASM CES muscles, most bones, organs, and central vessels
- Citation: BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International

Open3DModel / AnatomyTOOL
- Source: Open3DModel upper-limb and lower-limb models
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)
- Used for peripheral nerves, femoral and brachial vessels, patellar ligament, plantar fascia, and fascia lata
- Derivative meshes that come from Open3DModel remain under CC BY-SA 4.0

## Female model (`public/models/anatomy-female.glb`)

ClassTodo / open-anatomy-3d `female.glb`
- Source: https://classtodo.com/models/anatomy/female.glb
- Credits: https://classtodo.com/models/anatomy/CREDITS.md
- License: Creative Commons Attribution 4.0 International (CC BY 4.0)
- Used for the female skin surface, including female body contour, pelvis and thorax proportions, and breast contour
- Also used for the female hand bones, foot bones, and breast / mammary meshes so those structures match the female skin
- Upstream sources named by ClassTodo / open-anatomy-3d: BodyParts3D 4.0 © DBCLS (CC BY 4.0), Human Reference Atlas united female organs (CC BY 4.0), and MakeHuman hm08 skin (CC0 1.0)
- Changes made here: the female skin was combined with individually selectable CES muscle meshes and shared atlas structures fitted to the female skeleton

Marrow Atlas female organs
- Source: https://marrow-atlas.netlify.app/downloads/ (`female-organs`)
- License: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)
- Used for solid female lungs, uterus, cervix, ovaries, uterine tubes, and vagina
- Changes made here: the organ set was scaled and aligned to the ClassTodo female torso, then exported with the rest of the female atlas
- Because these meshes are CC BY-SA 4.0, redistributed female organ derivatives remain under CC BY-SA 4.0

BodyParts3D / Open3DModel male atlas, warped onto the female body
- The 51 NASM CES muscles, bones, vessels, nerves, and connective tissues keep the same study IDs as the male model
- Those fitted meshes inherit the male-model licenses above (CC BY 4.0 and CC BY-SA 4.0)

This educational viewer is not affiliated with NASM, Zygote Body, BodyParts3D, Open3DModel, ClassTodo, open-anatomy-3d, Marrow Atlas, HuBMAP, or MakeHuman.
