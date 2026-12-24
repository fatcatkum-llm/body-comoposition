#!/usr/bin/env python3
"""Build bundled anatomy GLB assets from BodyParts3D 3.0 and Open3DModel."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import trimesh

ROOT = Path(__file__).resolve().parents[1]
BP3D_OBJ = Path("/tmp/bp3d3/obj/BodyParts3D_3.0_obj_99")
BP3D_PARTS = Path("/tmp/bp3d/parts_list_3_e.txt")
BP3D_COMPOSITE = Path("/tmp/bp3d3/composite_parts.txt")
OPEN3D_UPPER = Path("/tmp/open3d/upper/upper-limb.obj")
OPEN3D_LOWER = Path("/tmp/open3d/lower/lower-limb.obj")
OUT_DIR = ROOT / "public" / "models"

MUSCLE_SOURCES: dict[str, list[str]] = {
    "upper-trapezius": ["descending part of left trapezius", "descending part of right trapezius"],
    "middle-trapezius": ["transverse part of left trapezius", "transverse part of right trapezius"],
    "lower-trapezius": ["ascending part of left trapezius", "ascending part of right trapezius"],
    "sternocleidomastoid": ["left sternocleidomastoid", "right sternocleidomastoid"],
    "levator-scapulae": ["left levator scapulae", "right levator scapulae"],
    "scalenes": [
        "left scalenus anterior",
        "right scalenus anterior",
        "left scalenus medius",
        "right scalenus medius",
        "left scalenus posterior",
        "right scalenus posterior",
    ],
    "deep-cervical-flexors": [
        "left longus capitis",
        "right longus capitis",
        "superior oblique part of left longus colli",
        "superior oblique part of right longus colli",
        "vertical intermediate part of left longus colli",
        "vertical intermediate part of right longus colli",
        "inferior oblique part of left longus colli",
        "inferior oblique part of right longus colli",
    ],
    "anterior-deltoid": ["clavicular part of left deltoid", "clavicular part of right deltoid"],
    "middle-deltoid": ["acromial part of left deltoid", "acromial part of right deltoid"],
    "posterior-deltoid": ["spinal part of left deltoid", "spinal part of right deltoid"],
    "pectoralis-major": [
        "clavicular part of left pectoralis major",
        "clavicular part of right pectoralis major",
        "sternocostal part of left pectoralis major",
        "sternocostal part of right pectoralis major",
        "abdominal part of left pectoralis major",
        "abdominal part of right pectoralis major",
    ],
    "pectoralis-minor": ["left pectoralis minor", "right pectoralis minor"],
    "latissimus-dorsi": ["left latissimus dorsi", "right latissimus dorsi"],
    "teres-major": ["left teres major", "right teres major"],
    "rhomboids": [
        "left rhomboid major",
        "right rhomboid major",
        "left rhomboid minor",
        "right rhomboid minor",
    ],
    "serratus-anterior": ["left serratus anterior", "right serratus anterior"],
    "supraspinatus": ["left supraspinatus", "right supraspinatus"],
    "infraspinatus": ["left infraspinatus muscle", "right infraspinatus muscle"],
    "teres-minor": ["left teres minor", "right teres minor"],
    "subscapularis": ["left subscapularis", "right subscapularis"],
    "biceps-brachii": [
        "long head of left biceps brachii",
        "long head of right biceps brachii",
        "short head of left biceps brachii",
        "short head of right biceps brachii",
    ],
    "triceps-brachii": [
        "long head of left triceps brachii",
        "long head of right triceps brachii",
        "lateral head of left triceps brachii",
        "lateral head of right triceps brachii",
        "medial head of left triceps brachii",
        "medial head of right triceps brachii",
    ],
    "forearm-flexors": [
        "left flexor carpi radialis",
        "right flexor carpi radialis",
        "humeral head of left flexor carpi ulnaris",
        "humeral head of right flexor carpi ulnaris",
        "ulnar head of left flexor carpi ulnaris",
        "ulnar head of right flexor carpi ulnaris",
        "humeroulnar head of left flexor digitorum superficialis",
        "humeroulnar head of right flexor digitorum superficialis",
        "radial head of left flexor digitorum superficialis",
        "radial head of right flexor digitorum superficialis",
        "left flexor digitorum profundus",
        "right flexor digitorum profundus",
    ],
    "forearm-extensors": [
        "left extensor carpi radialis longus",
        "right extensor carpi radialis longus",
        "left extensor carpi radialis brevis",
        "right extensor carpi radialis brevis",
        "left extensor carpi ulnaris",
        "right extensor carpi ulnaris",
        "left extensor digitorum",
        "right extensor digitorum",
    ],
    "rectus-abdominis": ["left rectus abdominis", "right rectus abdominis"],
    "external-oblique": ["left external oblique", "right external oblique"],
    "internal-oblique": ["left internal oblique", "right internal oblique"],
    "transverse-abdominis": ["left transversus abdominis", "right transversus abdominis"],
    "erector-spinae": [
        "left iliocostalis lumborum",
        "right iliocostalis lumborum",
        "left iliocostalis thoracis",
        "right iliocostalis thoracis",
        "left iliocostalis cervicis",
        "right iliocostalis cervicis",
        "left longissimus thoracis",
        "right longissimus thoracis",
        "left longissimus cervicis",
        "right longissimus cervicis",
        "left longissimus capitis",
        "right longissimus capitis",
        "left spinalis thoracis",
        "right spinalis thoracis",
    ],
    "quadratus-lumborum": ["left quadratus lumborum", "right quadratus lumborum"],
    "multifidus": ["left multifidus", "right multifidus"],
    "gluteus-maximus": ["left gluteus maximus", "right gluteus maximus"],
    "gluteus-medius": ["left gluteus medius", "right gluteus medius"],
    "gluteus-minimus": ["left gluteus minimus", "right gluteus minimus"],
    "tensor-fasciae-latae": ["left tensor fasciae latae", "right tensor fasciae latae"],
    "piriformis": ["left piriformis", "right piriformis"],
    "iliopsoas": ["left iliacus", "right iliacus", "left psoas major", "right psoas major"],
    "adductors": [
        "left adductor magnus",
        "right adductor magnus",
        "left adductor longus",
        "right adductor longus",
        "left adductor brevis",
        "right adductor brevis",
        "left pectineus",
        "right pectineus",
        "left gracilis",
        "right gracilis",
    ],
    "hip-external-rotators": [
        "left gemellus superior",
        "right gemellus superior",
        "left gemellus inferior",
        "right gemellus inferior",
        "left obturator internus",
        "right obturator internus",
        "left obturator externus",
        "right obturator externus",
        "left quadratus femoris",
        "right quadratus femoris",
    ],
    "rectus-femoris": ["left rectus femoris", "right rectus femoris"],
    "vastus-lateralis": ["left vastus lateralis", "right vastus lateralis"],
    "vastus-medialis": ["left vastus medialis", "right vastus medialis"],
    "vastus-intermedius": ["left vastus intermedius", "right vastus intermedius"],
    "biceps-femoris": [
        "long head of left biceps femoris",
        "long head of right biceps femoris",
        "short head of left biceps femoris",
        "short head of right biceps femoris",
    ],
    "semitendinosus": ["left semitendinosus", "right semitendinosus"],
    "semimembranosus": ["left semimembranosus", "right semimembranosus"],
    "gastrocnemius": [
        "medial head of left gastrocnemius",
        "medial head of right gastrocnemius",
        "lateral head of left gastrocnemius",
        "lateral head of right gastrocnemius",
    ],
    "soleus": ["left soleus", "right soleus"],
    "tibialis-anterior": ["left tibialis anterior", "right tibialis anterior"],
    "tibialis-posterior": ["left tibialis posterior", "right tibialis posterior"],
    "peroneals": [
        "left fibularis longus",
        "right fibularis longus",
        "left fibularis brevis",
        "right fibularis brevis",
        "left fibularis tertius",
        "right fibularis tertius",
    ],
}

DEEP_MUSCLES = {
    "levator-scapulae",
    "scalenes",
    "deep-cervical-flexors",
    "pectoralis-minor",
    "rhomboids",
    "supraspinatus",
    "infraspinatus",
    "teres-minor",
    "subscapularis",
    "internal-oblique",
    "transverse-abdominis",
    "quadratus-lumborum",
    "multifidus",
    "gluteus-minimus",
    "piriformis",
    "iliopsoas",
    "hip-external-rotators",
    "vastus-intermedius",
    "semimembranosus",
    "soleus",
    "tibialis-posterior",
}


def load_parts() -> dict[str, str]:
    mapping: dict[str, str] = {}
    for line in BP3D_PARTS.read_text().splitlines()[1:]:
        if not line.strip():
            continue
        fid, name = line.split("\t", 1)
        mapping[name.strip().lower()] = fid.strip()
    return mapping


def load_composites() -> dict[str, list[str]]:
    groups: dict[str, list[str]] = {}
    for line in BP3D_COMPOSITE.read_text().splitlines()[1:]:
        parts = line.split("\t")
        if len(parts) < 3:
            continue
        groups.setdefault(parts[0], []).append(parts[2])
    return groups


def bp3d_to_scene(mesh: trimesh.Trimesh) -> trimesh.Trimesh:
    # BodyParts3D is millimetres, Z-up, +Y posterior, +X anatomical left.
    # Scene is metres, Y-up, +Z anterior, +X anatomical left.
    verts = mesh.vertices.copy()
    converted = np.column_stack((verts[:, 0] / 1000.0, verts[:, 2] / 1000.0, -verts[:, 1] / 1000.0))
    mesh = mesh.copy()
    mesh.vertices = converted
    return mesh


def load_bp3d(fid: str) -> trimesh.Trimesh | None:
    path = BP3D_OBJ / f"{fid}.obj"
    if not path.exists():
        return None
    loaded = trimesh.load(path, force="mesh", process=False)
    if not isinstance(loaded, trimesh.Trimesh) or loaded.vertices.size == 0:
        return None
    return bp3d_to_scene(loaded)


def concat(meshes: list[trimesh.Trimesh]) -> trimesh.Trimesh | None:
    valid = [m for m in meshes if m is not None and len(m.faces) > 0]
    if not valid:
        return None
    if len(valid) == 1:
        return valid[0]
    return trimesh.util.concatenate(valid)


def decimate(mesh: trimesh.Trimesh, target_faces: int) -> trimesh.Trimesh:
    if len(mesh.faces) <= target_faces:
        mesh.remove_unreferenced_vertices()
        return mesh
    try:
        simplified = mesh.simplify_quadric_decimation(face_count=target_faces)
        if isinstance(simplified, trimesh.Trimesh) and len(simplified.faces) > 0:
            simplified.remove_unreferenced_vertices()
            return simplified
    except Exception as exc:  # noqa: BLE001
        print(f"  decimate fallback: {exc}")
    return mesh


def parse_obj_groups(path: Path) -> dict[str, trimesh.Trimesh]:
    vertices: list[list[float]] = []
    groups: dict[str, list[list[int]]] = {}
    current = "default"
    groups[current] = []
    with path.open(errors="replace") as handle:
        for raw in handle:
            line = raw.strip()
            if line.startswith("o ") or line.startswith("g "):
                current = line[2:].strip()
                groups.setdefault(current, [])
            elif line.startswith("v "):
                _, x, y, z = line.split()[:4]
                vertices.append([float(x), float(y), float(z)])
            elif line.startswith("f "):
                idx = []
                for token in line.split()[1:]:
                    idx.append(int(token.split("/")[0]) - 1)
                if len(idx) >= 3:
                    for i in range(1, len(idx) - 1):
                        groups[current].append([idx[0], idx[i], idx[i + 1]])
    verts = np.asarray(vertices, dtype=np.float64)
    meshes: dict[str, trimesh.Trimesh] = {}
    for name, faces in groups.items():
        if not faces:
            continue
        mesh = trimesh.Trimesh(vertices=verts, faces=np.asarray(faces), process=False)
        mesh.remove_unreferenced_vertices()
        meshes[name] = mesh
    return meshes


def mirror_x(mesh: trimesh.Trimesh) -> trimesh.Trimesh:
    mirrored = mesh.copy()
    mirrored.vertices[:, 0] *= -1.0
    mirrored.faces = mirrored.faces[:, ::-1]
    return mirrored


def centroid(mesh: trimesh.Trimesh) -> np.ndarray:
    return mesh.vertices.mean(axis=0)


def add_structure(
    scene: trimesh.Scene,
    manifest: list[dict],
    mesh: trimesh.Trimesh | None,
    *,
    sid: str,
    name: str,
    system: str,
    layer: str,
    faces: int,
    notes: str,
    region: str,
) -> None:
    if mesh is None:
        print(f"MISSING {sid} ({name})")
        return
    mesh = decimate(mesh, faces)
    mesh.metadata["name"] = sid
    scene.add_geometry(mesh, geom_name=sid, node_name=sid)
    manifest.append(
        {
            "id": sid,
            "name": name,
            "system": system,
            "layer": layer,
            "region": region,
            "notes": notes,
        }
    )
    print(f"  {sid}: {len(mesh.faces)} faces")


def vertebra_centers(parts: dict[str, str]) -> list[np.ndarray]:
    names = []
    for i, label in enumerate(
        ["atlas", "axis"]
        + [f"{n} cervical vertebra" for n in ["third", "fourth", "fifth", "sixth", "seventh"]]
        + [
            f"{n} thoracic vertebra"
            for n in [
                "first",
                "second",
                "third",
                "fourth",
                "fifth",
                "sixth",
                "seventh",
                "eighth",
                "ninth",
                "tenth",
                "eleventh",
                "twelfth",
            ]
        ]
        + [
            f"{n} lumbar vertebra"
            for n in ["first", "second", "third", "fourth", "fifth"]
        ],
        start=1,
    ):
        names.append(label)
        _ = i
    centers = []
    for name in names:
        fid = parts.get(name)
        if not fid:
            continue
        mesh = load_bp3d(fid)
        if mesh is not None:
            centers.append(centroid(mesh))
    centers.sort(key=lambda c: -c[1])
    return centers


def spinal_cord_mesh(parts: dict[str, str]) -> trimesh.Trimesh | None:
    centers = vertebra_centers(parts)
    if len(centers) < 4:
        return load_bp3d(parts.get("central canal of spinal cord", "FMA78497"))
    points = np.asarray(centers)
    points[:, 2] -= 0.012
    return tube_along(points, 0.0065)


MUSCLE_LABELS = {
    "upper-trapezius": "Upper Trapezius",
    "middle-trapezius": "Middle Trapezius",
    "lower-trapezius": "Lower Trapezius",
    "sternocleidomastoid": "Sternocleidomastoid",
    "levator-scapulae": "Levator Scapulae",
    "scalenes": "Scalenes",
    "deep-cervical-flexors": "Deep Cervical Flexors",
    "anterior-deltoid": "Anterior Deltoid",
    "middle-deltoid": "Middle Deltoid",
    "posterior-deltoid": "Posterior Deltoid",
    "pectoralis-major": "Pectoralis Major",
    "pectoralis-minor": "Pectoralis Minor",
    "latissimus-dorsi": "Latissimus Dorsi",
    "teres-major": "Teres Major",
    "rhomboids": "Rhomboids",
    "serratus-anterior": "Serratus Anterior",
    "supraspinatus": "Supraspinatus",
    "infraspinatus": "Infraspinatus",
    "teres-minor": "Teres Minor",
    "subscapularis": "Subscapularis",
    "biceps-brachii": "Biceps Brachii",
    "triceps-brachii": "Triceps Brachii",
    "forearm-flexors": "Forearm Flexors",
    "forearm-extensors": "Forearm Extensors",
    "rectus-abdominis": "Rectus Abdominis",
    "external-oblique": "External Oblique",
    "internal-oblique": "Internal Oblique",
    "transverse-abdominis": "Transverse Abdominis",
    "erector-spinae": "Erector Spinae",
    "quadratus-lumborum": "Quadratus Lumborum",
    "multifidus": "Multifidus",
    "gluteus-maximus": "Gluteus Maximus",
    "gluteus-medius": "Gluteus Medius",
    "gluteus-minimus": "Gluteus Minimus",
    "tensor-fasciae-latae": "Tensor Fasciae Latae",
    "piriformis": "Piriformis",
    "iliopsoas": "Iliopsoas",
    "adductors": "Adductors",
    "hip-external-rotators": "Hip External Rotators",
    "rectus-femoris": "Rectus Femoris",
    "vastus-lateralis": "Vastus Lateralis",
    "vastus-medialis": "Vastus Medialis",
    "vastus-intermedius": "Vastus Intermedius",
    "biceps-femoris": "Biceps Femoris",
    "semitendinosus": "Semitendinosus",
    "semimembranosus": "Semimembranosus",
    "gastrocnemius": "Gastrocnemius",
    "soleus": "Soleus",
    "tibialis-anterior": "Tibialis Anterior",
    "tibialis-posterior": "Tibialis Posterior",
    "peroneals": "Peroneals",
}


def bone_notes(label: str) -> str:
    specific = {
        "Frontal Bone": "Forms the forehead and roof of the orbits. Landmark: glabella and supraorbital margin.",
        "Occipital Bone": "Posterior skull. Landmark: external occipital protuberance, a common upper trapezius origin.",
        "Mandible": "Lower jaw. Landmark: angle and ramus for masseter attachment.",
        "Left Clavicle": "S-shaped strut between sternum and acromion. Landmark: conoid tubercle.",
        "Right Clavicle": "S-shaped strut between sternum and acromion. Landmark: conoid tubercle.",
        "Left Scapula": "Shoulder blade. Landmarks: spine, acromion, coracoid, glenoid, and inferior angle.",
        "Right Scapula": "Shoulder blade. Landmarks: spine, acromion, coracoid, glenoid, and inferior angle.",
        "Left Humerus": "Arm bone. Landmarks: greater tubercle, surgical neck, and medial/lateral epicondyles.",
        "Right Humerus": "Arm bone. Landmarks: greater tubercle, surgical neck, and medial/lateral epicondyles.",
        "Left Hip Bone": "Ilium, ischium, and pubis. Landmarks: ASIS, iliac crest, and ischial tuberosity.",
        "Right Hip Bone": "Ilium, ischium, and pubis. Landmarks: ASIS, iliac crest, and ischial tuberosity.",
        "Sacrum": "Fused sacral vertebrae. Landmark: sacral hiatus and posterior sacral foramina.",
        "Left Femur": "Thigh bone. Landmarks: greater trochanter, linea aspera, and femoral condyles.",
        "Right Femur": "Thigh bone. Landmarks: greater trochanter, linea aspera, and femoral condyles.",
        "Left Patella": "Sesamoid in the quadriceps tendon; anterior knee landmark.",
        "Right Patella": "Sesamoid in the quadriceps tendon; anterior knee landmark.",
        "Left Tibia": "Medial leg bone. Landmarks: tibial tuberosity and medial malleolus.",
        "Right Tibia": "Medial leg bone. Landmarks: tibial tuberosity and medial malleolus.",
        "Left Fibula": "Lateral leg bone. Landmark: fibular head, where the common fibular nerve winds.",
        "Right Fibula": "Lateral leg bone. Landmark: fibular head, where the common fibular nerve winds.",
        "Manubrium": "Upper sternum. Landmark: jugular notch and sternoclavicular joints.",
        "Sternum Body": "Middle sternum; rib and pectoralis major attachment.",
        "Xiphoid Process": "Inferior sternal tip and linea alba landmark.",
        "Atlas": "C1 vertebra; supports the skull and allows nodding.",
        "Axis": "C2 vertebra. Landmark: dens, the pivot for head rotation.",
    }
    if label in specific:
        return specific[label]
    if "Vertebra" in label or "vertebra" in label:
        return f"{label} of the vertebral column. Landmarks include the body, pedicles, laminae, and spinous process."
    if "Rib" in label:
        return f"{label} of the thoracic cage, protecting the lungs and attaching intercostal muscles."
    if "Hand" in label:
        return f"{label}: carpals, metacarpals, and phalanges used for grip and fine motor control."
    if "Foot" in label:
        return f"{label}: tarsals, metatarsals, and phalanges that form the arches of the foot."
    return f"{label} is part of the skeletal system and provides attachment and protection for surrounding soft tissues."


def thoracolumbar_fascia_mesh(scene: trimesh.Scene) -> trimesh.Trimesh | None:
    names = [
        "bone-seventh-thoracic-vertebra",
        "bone-eighth-thoracic-vertebra",
        "bone-ninth-thoracic-vertebra",
        "bone-tenth-thoracic-vertebra",
        "bone-eleventh-thoracic-vertebra",
        "bone-twelfth-thoracic-vertebra",
        "bone-first-lumbar-vertebra",
        "bone-second-lumbar-vertebra",
        "bone-third-lumbar-vertebra",
        "bone-fourth-lumbar-vertebra",
        "bone-fifth-lumbar-vertebra",
        "bone-sacrum",
    ]
    centers = []
    for name in names:
        geom = scene.geometry.get(name)
        if geom is not None:
            centers.append(geom.centroid)
    if len(centers) < 4:
        return None
    centers = sorted(centers, key=lambda c: -c[1])
    rows = []
    for index, center in enumerate(centers):
        t = index / max(len(centers) - 1, 1)
        half_width = 0.055 + 0.055 * np.sin(np.pi * min(t * 1.15, 1.0))
        z = center[2] - 0.058
        rows.append(
            [
                [center[0] - half_width, center[1], z],
                [center[0], center[1], z - 0.004],
                [center[0] + half_width, center[1], z],
            ]
        )
    vertices = np.asarray(rows, dtype=np.float64).reshape(-1, 3)
    faces = []
    cols = 3
    for r in range(len(rows) - 1):
        for c in range(cols - 1):
            a = r * cols + c
            b = a + 1
            d = (r + 1) * cols + c
            e = d + 1
            faces.append([a, d, b])
            faces.append([b, d, e])
    mesh = trimesh.Trimesh(vertices=vertices, faces=np.asarray(faces), process=False)
    # Give the sheet a little thickness so it remains visible from both sides.
    thickened = mesh.copy()
    thickened.vertices = thickened.vertices + np.array([0.0, 0.0, -0.003])
    thickened.faces = thickened.faces[:, ::-1]
    return concat([mesh, thickened])


def tube_along(points: np.ndarray, radius: float) -> trimesh.Trimesh:
    meshes = []
    for a, b in zip(points[:-1], points[1:]):
        direction = b - a
        length = float(np.linalg.norm(direction))
        if length < 1e-5:
            continue
        cyl = trimesh.creation.cylinder(radius=radius, height=length, sections=10)
        direction = direction / length
        z = np.array([0.0, 0.0, 1.0])
        axis = np.cross(z, direction)
        dot = float(np.clip(np.dot(z, direction), -1.0, 1.0))
        if np.linalg.norm(axis) < 1e-6:
            rot = np.eye(4) if dot > 0 else trimesh.transformations.rotation_matrix(np.pi, [1, 0, 0])
        else:
            angle = float(np.arccos(dot))
            rot = trimesh.transformations.rotation_matrix(angle, axis)
        cyl.apply_transform(rot)
        cyl.apply_translation((a + b) / 2.0)
        meshes.append(cyl)
    return concat(meshes)  # type: ignore[return-value]


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    parts = load_parts()
    composites = load_composites()
    scene = trimesh.Scene()
    manifest: list[dict] = []

    print("Loading muscles...")
    for muscle_id, names in MUSCLE_SOURCES.items():
        meshes = []
        for name in names:
            fid = parts.get(name.lower())
            if not fid:
                print(f"  no part id for {name}")
                continue
            meshes.append(load_bp3d(fid))
        layer = "deep" if muscle_id in DEEP_MUSCLES else "superficial"
        add_structure(
            scene,
            manifest,
            concat(meshes),
            sid=muscle_id,
            name=MUSCLE_LABELS.get(muscle_id, muscle_id),
            system="muscle",
            layer=layer,
            faces=7000,
            notes="NASM CES study muscle. Open the journal for origin, insertion, action, and corrective notes.",
            region="NASM CES Muscles",
        )

    print("Loading skin, connective tissue, bones, organs, vessels...")
    add_structure(
        scene,
        manifest,
        load_bp3d(parts["skin"]),
        sid="skin-body",
        name="Skin / Body Surface",
        system="skin",
        layer="skin",
        faces=28000,
        notes="Outer body surface. Fade this layer to inspect muscles and deeper systems.",
        region="Body Surface",
    )

    connective = [
        ("ct-achilles-l", "Left Calcaneal (Achilles) Tendon", "left calcaneal tendon", "Connects gastrocnemius and soleus to the calcaneus; plantarflexes the ankle."),
        ("ct-achilles-r", "Right Calcaneal (Achilles) Tendon", "right calcaneal tendon", "Connects gastrocnemius and soleus to the calcaneus; plantarflexes the ankle."),
        ("ct-it-l", "Left Iliotibial Tract", "left iliotibial tract", "Lateral thigh fascia tensioned by TFL and gluteus maximus; often discussed with Pronation Distortion Syndrome."),
        ("ct-it-r", "Right Iliotibial Tract", "right iliotibial tract", "Lateral thigh fascia tensioned by TFL and gluteus maximus; often discussed with Pronation Distortion Syndrome."),
    ]
    for sid, name, key, notes in connective:
        fid = parts.get(key)
        add_structure(
            scene,
            manifest,
            load_bp3d(fid) if fid else None,
            sid=sid,
            name=name,
            system="connective",
            layer="connective",
            faces=3500,
            notes=notes,
            region="Connective Tissue",
        )

    bone_specs: list[tuple[str, str, str]] = []
    bone_keywords = [
        ("frontal bone", "Frontal Bone"),
        ("occipital bone", "Occipital Bone"),
        ("sphenoid bone", "Sphenoid Bone"),
        ("ethmoid", "Ethmoid"),
        ("mandible", "Mandible"),
        ("left parietal bone", "Left Parietal Bone"),
        ("right parietal bone", "Right Parietal Bone"),
        ("left temporal bone", "Left Temporal Bone"),
        ("right temporal bone", "Right Temporal Bone"),
        ("left maxilla", "Left Maxilla"),
        ("right maxilla", "Right Maxilla"),
        ("left zygomatic bone", "Left Zygomatic Bone"),
        ("right zygomatic bone", "Right Zygomatic Bone"),
        ("left clavicle", "Left Clavicle"),
        ("right clavicle", "Right Clavicle"),
        ("left scapula", "Left Scapula"),
        ("right scapula", "Right Scapula"),
        ("left humerus", "Left Humerus"),
        ("right humerus", "Right Humerus"),
        ("left radius", "Left Radius"),
        ("right radius", "Right Radius"),
        ("left ulna", "Left Ulna"),
        ("right ulna", "Right Ulna"),
        ("left hip bone", "Left Hip Bone"),
        ("right hip bone", "Right Hip Bone"),
        ("sacrum", "Sacrum"),
        ("left femur", "Left Femur"),
        ("right femur", "Right Femur"),
        ("left patella", "Left Patella"),
        ("right patella", "Right Patella"),
        ("left tibia", "Left Tibia"),
        ("right tibia", "Right Tibia"),
        ("left fibula", "Left Fibula"),
        ("right fibula", "Right Fibula"),
        ("body of sternum", "Sternum Body"),
        ("manubrium", "Manubrium"),
        ("xiphoid process", "Xiphoid Process"),
    ]
    for key, label in bone_keywords:
        bone_specs.append((f"bone-{key.replace(' ', '-')}", label, key))

    vertebra_names = [
        "atlas",
        "axis",
        "third cervical vertebra",
        "fourth cervical vertebra",
        "fifth cervical vertebra",
        "sixth cervical vertebra",
        "seventh cervical vertebra",
        "first thoracic vertebra",
        "second thoracic vertebra",
        "third thoracic vertebra",
        "fourth thoracic vertebra",
        "fifth thoracic vertebra",
        "sixth thoracic vertebra",
        "seventh thoracic vertebra",
        "eighth thoracic vertebra",
        "ninth thoracic vertebra",
        "tenth thoracic vertebra",
        "eleventh thoracic vertebra",
        "twelfth thoracic vertebra",
        "first lumbar vertebra",
        "second lumbar vertebra",
        "third lumbar vertebra",
        "fourth lumbar vertebra",
        "fifth lumbar vertebra",
    ]
    for name in vertebra_names:
        bone_specs.append((f"bone-{name.replace(' ', '-')}", name.title(), name))

    for side in ("left", "right"):
        for n, ordinal in enumerate(
            ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"],
            start=1,
        ):
            key = f"{ordinal} rib" if False else f"{side} {ordinal} rib"
            # parts list may use "left first rib"
            bone_specs.append((f"bone-{side}-rib-{n}", f"{side.title()} Rib {n}", key))

    for sid, label, key in bone_specs:
        fid = parts.get(key)
        add_structure(
            scene,
            manifest,
            load_bp3d(fid) if fid else None,
            sid=sid,
            name=label,
            system="skeleton",
            layer="skeleton",
            faces=2500,
            notes=bone_notes(label),
            region="Skeletal System",
        )

    def merge_named(predicate) -> trimesh.Trimesh | None:
        meshes = []
        for name, fid in parts.items():
            if predicate(name):
                meshes.append(load_bp3d(fid))
        return concat(meshes)

    add_structure(
        scene,
        manifest,
        merge_named(lambda n: n.startswith("left ") and any(k in n for k in ["metacarpal", "phalanx of left hand", "carpal", "scaphoid", "lunate", "triquetrum", "pisiform", "trapezium", "trapezoid", "capitate", "hamate"]) and "foot" not in n),
        sid="bone-left-hand",
        name="Left Hand Bones",
        system="skeleton",
        layer="skeleton",
        faces=4000,
        notes="Carpals, metacarpals, and phalanges of the left hand.",
        region="Skeletal System",
    )
    add_structure(
        scene,
        manifest,
        merge_named(lambda n: n.startswith("right ") and any(k in n for k in ["metacarpal", "phalanx of right hand", "carpal", "scaphoid", "lunate", "triquetrum", "pisiform", "trapezium", "trapezoid", "capitate", "hamate"]) and "foot" not in n),
        sid="bone-right-hand",
        name="Right Hand Bones",
        system="skeleton",
        layer="skeleton",
        faces=4000,
        notes="Carpals, metacarpals, and phalanges of the right hand.",
        region="Skeletal System",
    )
    add_structure(
        scene,
        manifest,
        merge_named(lambda n: ("foot" in n or "metatarsal" in n or "calcaneus" in n or "talus" in n or "navicular" in n or "cuneiform" in n or "cuboid" in n) and ("left" in n) and "muscle" not in n and "artery" not in n),
        sid="bone-left-foot",
        name="Left Foot Bones",
        system="skeleton",
        layer="skeleton",
        faces=4000,
        notes="Tarsals, metatarsals, and phalanges of the left foot.",
        region="Skeletal System",
    )
    add_structure(
        scene,
        manifest,
        merge_named(lambda n: ("foot" in n or "metatarsal" in n or "calcaneus" in n or "talus" in n or "navicular" in n or "cuneiform" in n or "cuboid" in n) and ("right" in n) and "muscle" not in n and "artery" not in n),
        sid="bone-right-foot",
        name="Right Foot Bones",
        system="skeleton",
        layer="skeleton",
        faces=4000,
        notes="Tarsals, metatarsals, and phalanges of the right foot.",
        region="Skeletal System",
    )

    def load_composite_or_file(fid: str) -> trimesh.Trimesh | None:
        direct = load_bp3d(fid)
        if direct is not None:
            return direct
        meshes = [load_bp3d(child) for child in composites.get(fid, [])]
        return concat(meshes)

    organs = [
        ("organ-brain", "Brain", "FMA50801", "Central nervous system organ for sensation, movement planning, and cognition."),
        ("organ-heart", "Heart", "FMA7274", "Muscular pump that drives pulmonary and systemic circulation."),
        ("organ-liver", "Liver", "FMA7197", "Largest internal organ; metabolic, detoxification, and bile production roles."),
        ("organ-stomach", "Stomach", parts.get("stomach", "FMA7148"), "Digestive organ that stores and mixes food before the small intestine."),
        ("organ-left-lung", "Left Lung", "FMA7310", "Left lung with upper and lower lobes; primary organ of respiration."),
        ("organ-right-lung", "Right Lung", "FMA7309", "Right lung with upper, middle, and lower lobes; primary organ of respiration."),
        ("organ-trachea", "Trachea", parts.get("trachea", "FMA7394"), "Airway connecting the larynx to the main bronchi."),
        ("organ-left-kidney", "Left Kidney", parts.get("left kidney", "FMA7205"), "Filters blood and regulates fluid and electrolyte balance."),
        ("organ-right-kidney", "Right Kidney", parts.get("right kidney", "FMA7204"), "Filters blood and regulates fluid and electrolyte balance."),
        ("organ-small-intestine", "Small Intestine", parts.get("small intestine", "FMA7200"), "Primary site of nutrient absorption."),
        ("organ-large-intestine", "Large Intestine", parts.get("large intestine", "FMA7201"), "Absorbs water and forms stool; includes the colon."),
    ]
    # fix stomach/trachea ids from parts map
    organs = [
        (sid, name, parts.get(name.lower(), fid) if not str(fid).startswith("FMA") else fid, notes)
        for sid, name, fid, notes in organs
    ]
    organs[3] = ("organ-stomach", "Stomach", parts.get("stomach", "FMA7148"), organs[3][3])
    organs[6] = ("organ-trachea", "Trachea", parts.get("trachea", "FMA7394"), organs[6][3])

    for sid, name, fid, notes in organs:
        add_structure(
            scene,
            manifest,
            load_composite_or_file(fid),
            sid=sid,
            name=name,
            system="organs",
            layer="organs",
            faces=9000 if "heart" in sid or "brain" in sid else 6000,
            notes=notes,
            region="Internal Organs",
        )

    vessels = [
        ("vessel-ascending-aorta", "Ascending Aorta", "ascending aorta", "artery", "Carries oxygenated blood from the left ventricle."),
        ("vessel-aortic-arch", "Aortic Arch", "arch of aorta", "artery", "Arching segment that gives off the brachiocephalic, left carotid, and left subclavian arteries."),
        ("vessel-descending-aorta", "Descending Aorta", "descending aorta", "artery", "Continuation of the aortic arch through the thorax toward the abdomen; BodyParts3D supplies this as the descending aorta."),
        ("vessel-svc", "Superior Vena Cava", "superior vena cava", "vein", "Returns venous blood from the upper body to the right atrium."),
        ("vessel-ivc", "Inferior Vena Cava", "inferior vena cava", "vein", "Returns venous blood from the lower body to the right atrium."),
        ("vessel-carotid-l", "Left Common Carotid Artery", "left common carotid artery", "artery", "Supplies the left head and neck."),
        ("vessel-carotid-r", "Right Common Carotid Artery", "right common carotid artery", "artery", "Supplies the right head and neck."),
        ("vessel-subclavian-l", "Left Subclavian Artery", "left subclavian artery", "artery", "Supplies the left upper limb and contributes to vertebral circulation."),
        ("vessel-subclavian-r", "Right Subclavian Artery", "right subclavian artery", "artery", "Supplies the right upper limb and contributes to vertebral circulation."),
        ("vessel-subclavian-vein-l", "Left Subclavian Vein", "left subclavian vein", "vein", "Drains the left upper limb toward the brachiocephalic vein."),
        ("vessel-subclavian-vein-r", "Right Subclavian Vein", "right subclavian vein", "vein", "Drains the right upper limb toward the brachiocephalic vein."),
    ]
    for sid, name, key, kind, notes in vessels:
        fid = parts.get(key)
        add_structure(
            scene,
            manifest,
            load_bp3d(fid) if fid else None,
            sid=sid,
            name=name,
            system="cardiovascular",
            layer="cardiovascular",
            faces=2500,
            notes=notes + (" Arterial structure." if kind == "artery" else " Venous structure."),
            region="Cardiovascular System",
        )

    print("Aligning Open3DModel nerves and limb structures...")
    upper = parse_obj_groups(OPEN3D_UPPER)
    lower = parse_obj_groups(OPEN3D_LOWER)
    bp_femur = load_bp3d(parts["right femur"])
    od_femur = lower.get("Femur.r")
    if bp_femur is None or od_femur is None:
        raise RuntimeError("Could not align Open3DModel: missing femur")
    translation = centroid(bp_femur) - centroid(od_femur)
    print("  alignment translation", translation)

    def aligned(mesh: trimesh.Trimesh) -> trimesh.Trimesh:
        out = mesh.copy()
        out.apply_translation(translation)
        return out

    open3d_items = [
        ("nerve-sciatic", "Sciatic Nerve", lower, "Sciatic_nerve.r", "Largest nerve; L4–S3 roots. CES relevance: piriformis and posterior hip entrapment context."),
        ("nerve-femoral", "Femoral Nerve", lower, "Femoral_nerve.r", "Lumbar plexus nerve to the anterior thigh; hip-flexor and quadriceps innervation."),
        ("nerve-tibial", "Tibial Nerve", lower, "Tibial_nerve.r", "Terminal branch of the sciatic nerve through the popliteal fossa and tarsal tunnel."),
        ("nerve-common-fibular", "Common Fibular (Peroneal) Nerve", lower, "Common_fibular_nerve.r", "Winds around the fibular neck; vulnerable to compression and relevant to foot-drop patterns."),
        ("nerve-median", "Median Nerve", upper, "Median_nerve.r", "Innervates most forearm flexors and thenar muscles; carpal tunnel context."),
        ("nerve-ulnar", "Ulnar Nerve", upper, "Ulnar_nerve.r", "Passes behind the medial epicondyle; innervates most intrinsic hand muscles."),
        ("nerve-radial", "Radial Nerve", upper, "Radial_nerve.r", "Innervates triceps and wrist/finger extensors; spiral groove of the humerus."),
        ("vessel-femoral-artery", "Femoral Artery", lower, "Femoral_artery.r", "Main arterial supply to the lower limb."),
        ("vessel-femoral-vein", "Femoral Vein", lower, "Femoral_vein.r", "Deep venous return from the lower limb alongside the femoral artery."),
        ("vessel-brachial-artery", "Brachial Artery", upper, "Brachial_artery.r", "Continuation of the axillary artery in the arm."),
        ("vessel-brachial-vein", "Brachial / Deep Arm Veins", upper, "Deep_veins_of_the_arm.r", "Deep venous return from the arm, accompanying the brachial artery."),
        ("ct-patellar-ligament", "Patellar Ligament / Tendon", lower, "Quadriceps_common_tendon_and_patellar_ligament.r", "Connects the quadriceps and patella to the tibial tuberosity."),
        ("ct-plantar-fascia", "Plantar Fascia / Aponeurosis", lower, "Plantar_aponeurosis.r", "Supports the medial longitudinal arch; relevant to foot pronation."),
        ("ct-fascia-lata", "Fascia Lata", lower, "Fascia_lata.r", "Deep fascia of the thigh continuous with the iliotibial tract."),
    ]

    plexus_names = [
        "Superior_trunk_of_brachial_plexus.r",
        "Middle_trunk_of_brachial_plexus.r",
        "Inferior_trunk_of_brachial_plexus.r",
        "Lateral_cord_of_brachial_plexus.r",
        "Medial_cord_of_brachial_plexus.r",
        "Posterior_cord_of_brachial_plexus.r",
        "Anterior_divisions_of_brachial_plexus.r",
        "Posterior_divisions_of_brachial_plexus.r",
    ]
    plexus_meshes = [aligned(upper[n]) for n in plexus_names if n in upper]
    plexus_meshes += [mirror_x(aligned(upper[n])) for n in plexus_names if n in upper]
    add_structure(
        scene,
        manifest,
        concat(plexus_meshes),
        sid="nerve-brachial-plexus",
        name="Brachial Plexus",
        system="nervous",
        layer="nervous",
        faces=8000,
        notes="C5–T1 network supplying the upper limb. Relevant to thoracic outlet and neck/shoulder CES screening.",
        region="Nervous System",
    )

    for sid, name, source, key, notes in open3d_items:
        mesh_r = source.get(key)
        if mesh_r is None:
            print(f"MISSING open3d {key}")
            continue
        both = concat([aligned(mesh_r), mirror_x(aligned(mesh_r))])
        system = "nervous" if sid.startswith("nerve-") else "cardiovascular" if sid.startswith("vessel-") else "connective"
        notes = notes + (" Venous structure." if "vein" in sid else " Arterial structure." if sid.startswith("vessel-") else "")
        add_structure(
            scene,
            manifest,
            both,
            sid=sid,
            name=name,
            system=system,
            layer=system if system != "connective" else "connective",
            faces=4000,
            notes=notes,
            region={"nervous": "Nervous System", "cardiovascular": "Cardiovascular System", "connective": "Connective Tissue"}[system],
        )

    add_structure(
        scene,
        manifest,
        spinal_cord_mesh(parts),
        sid="nerve-spinal-cord",
        name="Spinal Cord",
        system="nervous",
        layer="nervous",
        faces=4000,
        notes="Continuation of the brainstem through the vertebral canal; carries motor and sensory pathways.",
        region="Nervous System",
    )

    add_structure(
        scene,
        manifest,
        thoracolumbar_fascia_mesh(scene),
        sid="ct-thoracolumbar-fascia",
        name="Thoracolumbar Fascia",
        system="connective",
        layer="connective",
        faces=2000,
        notes="Diamond-shaped posterior fascial sheet linking the latissimus dorsi, gluteus maximus, and deep spinal muscles. Often discussed with lumbar stability in CES screening.",
        region="Connective Tissue",
    )

    # Center model on X/Z and place feet on the ground.
    bounds = scene.bounds
    offset = np.array(
        [
            -(bounds[0][0] + bounds[1][0]) / 2.0,
            -bounds[0][1],
            -(bounds[0][2] + bounds[1][2]) / 2.0,
        ]
    )
    scene.apply_translation(offset)

    glb_path = OUT_DIR / "anatomy.glb"
    scene.export(glb_path)
    (OUT_DIR / "anatomy-manifest.json").write_text(json.dumps({"structures": manifest, "offset": offset.tolist()}, indent=2))
    catalog_path = ROOT / "src" / "data" / "anatomyCatalog.ts"
    catalog_path.write_text(
        "import type { AnatomyStructure } from '../types'\n\n"
        "export const ANATOMY_STRUCTURES: AnatomyStructure[] = "
        + json.dumps(manifest, indent=2)
        + "\n"
    )
    print(f"Wrote {glb_path} ({glb_path.stat().st_size / 1e6:.1f} MB), {len(manifest)} structures")


if __name__ == "__main__":
    main()
