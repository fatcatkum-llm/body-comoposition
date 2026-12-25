#!/usr/bin/env python3
"""Build anatomy-female.glb for the CES Anatomy Journal.

The female body uses:
- ClassTodo / open-anatomy-3d female.glb (CC BY 4.0) for the female skin surface
- The existing male anatomy.glb atlas, warped onto female skeletal landmarks so
  all 51 NASM CES muscles and the shared bones, vessels, nerves, and connective
  tissues keep the same selectable IDs
- Marrow Atlas female-organs (CC BY-SA 4.0) for solid lungs and mammary /
  reproductive organs

Source GLBs are downloaded into /tmp/female-anatomy-src when missing.
"""

from __future__ import annotations

import json
import subprocess
import urllib.request
from pathlib import Path

import numpy as np
import trimesh
from scipy.interpolate import RBFInterpolator
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
SRC = Path("/tmp/female-anatomy-src")
OUT_GLB = ROOT / "public" / "models" / "anatomy-female.glb"
OUT_MANIFEST = ROOT / "public" / "models" / "anatomy-female-manifest.json"
MALE_GLB = ROOT / "public" / "models" / "anatomy.glb"
MALE_MANIFEST = ROOT / "public" / "models" / "anatomy-manifest.json"

DOWNLOADS = {
    "classtodo-female.glb": "https://classtodo.com/models/anatomy/female.glb",
    "marrow-female-organs.glb": "https://marrow-atlas.netlify.app/assets/models/female-organs.lo.b62a625bbd.glb",
}

CES_MUSCLES = [
    "upper-trapezius",
    "middle-trapezius",
    "lower-trapezius",
    "sternocleidomastoid",
    "levator-scapulae",
    "scalenes",
    "deep-cervical-flexors",
    "anterior-deltoid",
    "middle-deltoid",
    "posterior-deltoid",
    "pectoralis-major",
    "pectoralis-minor",
    "latissimus-dorsi",
    "teres-major",
    "rhomboids",
    "serratus-anterior",
    "supraspinatus",
    "infraspinatus",
    "teres-minor",
    "subscapularis",
    "biceps-brachii",
    "triceps-brachii",
    "forearm-flexors",
    "forearm-extensors",
    "rectus-abdominis",
    "external-oblique",
    "internal-oblique",
    "transverse-abdominis",
    "erector-spinae",
    "quadratus-lumborum",
    "multifidus",
    "gluteus-maximus",
    "gluteus-medius",
    "gluteus-minimus",
    "tensor-fasciae-latae",
    "piriformis",
    "iliopsoas",
    "adductors",
    "hip-external-rotators",
    "rectus-femoris",
    "vastus-lateralis",
    "vastus-medialis",
    "vastus-intermedius",
    "biceps-femoris",
    "semitendinosus",
    "semimembranosus",
    "gastrocnemius",
    "soleus",
    "tibialis-anterior",
    "tibialis-posterior",
    "peroneals",
]

FEMALE_EXTRA_META = {
    "organ-uterus": (
        "Uterus",
        "organs",
        "organs",
        "Internal Organs",
        "Female reproductive organ that houses and nourishes a developing fetus.",
    ),
    "organ-ovary-left": (
        "Left Ovary",
        "organs",
        "organs",
        "Internal Organs",
        "Female gonad that produces oocytes and reproductive hormones.",
    ),
    "organ-ovary-right": (
        "Right Ovary",
        "organs",
        "organs",
        "Internal Organs",
        "Female gonad that produces oocytes and reproductive hormones.",
    ),
    "organ-fallopian-tubes": (
        "Uterine Tubes",
        "organs",
        "organs",
        "Internal Organs",
        "Paired tubes that transport oocytes from the ovaries toward the uterus.",
    ),
    "organ-vagina": (
        "Vagina",
        "organs",
        "organs",
        "Internal Organs",
        "Muscular canal connecting the cervix with the external genitals.",
    ),
    "organ-bladder": (
        "Urinary Bladder",
        "organs",
        "organs",
        "Internal Organs",
        "Pelvic reservoir for urine, sitting anterior to the uterus.",
    ),
    "organ-breast-left": (
        "Left Breast / Mammary Tissue",
        "organs",
        "organs",
        "Internal Organs",
        "Female mammary gland and breast tissue of the left chest.",
    ),
    "organ-breast-right": (
        "Right Breast / Mammary Tissue",
        "organs",
        "organs",
        "Internal Organs",
        "Female mammary gland and breast tissue of the right chest.",
    ),
}


def download(name: str, url: str) -> Path:
    SRC.mkdir(parents=True, exist_ok=True)
    dest = SRC / name
    if dest.exists() and dest.stat().st_size > 1000:
        return dest
    print(f"download {url}")
    urllib.request.urlretrieve(url, dest)
    return dest


def gltf_transform(*args: str) -> None:
    subprocess.check_call(["npx", "--yes", "@gltf-transform/cli", *args])


def decode_glb(src: Path, dest: Path) -> Path:
    decoded = dest.with_suffix(".decoded.glb")
    gltf_transform("copy", str(src), str(decoded))
    gltf_transform("dequantize", str(decoded), str(dest))
    return dest


def load_world_meshes(path: Path) -> dict[str, trimesh.Trimesh]:
    scene = trimesh.load(path, force="scene")
    meshes: dict[str, trimesh.Trimesh] = {}
    for node_name in scene.graph.nodes_geometry:
        transform, geom_name = scene.graph[node_name]
        mesh = scene.geometry[geom_name].copy()
        mesh.apply_transform(transform)
        mesh.remove_unreferenced_vertices()
        key = geom_name
        if key in meshes:
            meshes[key] = trimesh.util.concatenate([meshes[key], mesh])
        else:
            meshes[key] = mesh
    return meshes


def concat(meshes: list[trimesh.Trimesh | None]) -> trimesh.Trimesh | None:
    valid = [m for m in meshes if m is not None and len(m.faces) > 0]
    if not valid:
        return None
    if len(valid) == 1:
        return valid[0]
    return trimesh.util.concatenate(valid)


def clean_mesh(mesh: trimesh.Trimesh) -> trimesh.Trimesh:
    mesh = mesh.copy()
    mesh.remove_unreferenced_vertices()
    mesh.update_faces(mesh.unique_faces())
    mesh.remove_unreferenced_vertices()
    if len(mesh.faces) == 0:
        return mesh
    mesh.fix_normals()
    return mesh


def endpoint_pair(mesh: trimesh.Trimesh, toward_point: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    vertices = np.asarray(mesh.vertices)
    dist = np.linalg.norm(vertices - toward_point, axis=1)
    count = max(8, len(vertices) // 50)
    near = vertices[np.argpartition(dist, count)[:count]].mean(axis=0)
    far = vertices[np.argpartition(-dist, count)[:count]].mean(axis=0)
    return near, far


def extreme(mesh: trimesh.Trimesh, axis: int, which: str) -> np.ndarray:
    vertices = np.asarray(mesh.vertices)
    index = int(np.argmax(vertices[:, axis]) if which == "max" else np.argmin(vertices[:, axis]))
    return vertices[index]


def landmark_pairs(
    male: dict[str, trimesh.Trimesh],
    female: dict[str, trimesh.Trimesh],
) -> tuple[np.ndarray, np.ndarray]:
    pairs_m: list[np.ndarray] = []
    pairs_f: list[np.ndarray] = []

    def add(src: np.ndarray, dst: np.ndarray) -> None:
        pairs_m.append(np.asarray(src, dtype=np.float64))
        pairs_f.append(np.asarray(dst, dtype=np.float64))

    male_skull = concat(
        [
            male[k]
            for k in male
            if k.startswith("bone-")
            and any(
                token in k
                for token in (
                    "frontal",
                    "parietal",
                    "occipital",
                    "temporal",
                    "sphenoid",
                    "ethmoid",
                    "maxilla",
                    "zygomatic",
                )
            )
        ]
    )
    male_pelvis = concat(
        [male[k] for k in ("bone-left-hip-bone", "bone-right-hip-bone", "bone-sacrum") if k in male]
    )
    male_ribs = concat([male[k] for k in male if "rib-" in k])
    male_sternum = concat(
        [male[k] for k in ("bone-body-of-sternum", "bone-manubrium", "bone-xiphoid-process") if k in male]
    )
    male_cspine = concat(
        [male[k] for k in male if "cervical" in k or k in ("bone-atlas", "bone-axis")]
    )
    male_tspine = concat([male[k] for k in male if "thoracic-vertebra" in k])
    male_lspine = concat([male[k] for k in male if "lumbar-vertebra" in k])
    male_forearm = {
        "l": concat([male.get("bone-left-radius"), male.get("bone-left-ulna")]),
        "r": concat([male.get("bone-right-radius"), male.get("bone-right-ulna")]),
    }
    male_leg = {
        "l": concat([male.get("bone-left-tibia"), male.get("bone-left-fibula")]),
        "r": concat([male.get("bone-right-tibia"), male.get("bone-right-fibula")]),
    }
    female_ribs = concat([female.get("ribs_l"), female.get("ribs_r")])

    assert male_skull and male_pelvis and male_ribs and male_sternum
    assert male_cspine and male_tspine and male_lspine and female_ribs

    for side, male_humerus, female_humerus, male_scapula, female_scapula, male_hand, female_hand in (
        (
            "l",
            male["bone-left-humerus"],
            female["humerus_l"],
            male["bone-left-scapula"],
            female["scapula_l"],
            male["bone-left-hand"],
            female["hand_l"],
        ),
        (
            "r",
            male["bone-right-humerus"],
            female["humerus_r"],
            male["bone-right-scapula"],
            female["scapula_r"],
            male["bone-right-hand"],
            female["hand_r"],
        ),
    ):
        male_shoulder, male_elbow = endpoint_pair(male_humerus, male_scapula.centroid)
        female_shoulder, female_elbow = endpoint_pair(female_humerus, female_scapula.centroid)
        add(male_shoulder, female_shoulder)
        add(male_elbow, female_elbow)
        add(male_humerus.centroid, female_humerus.centroid)
        _, male_wrist = endpoint_pair(male_forearm[side], male_elbow)
        _, female_wrist = endpoint_pair(female[f"forearm_{side}"], female_elbow)
        add(male_wrist, female_wrist)
        add(male_forearm[side].centroid, female[f"forearm_{side}"].centroid)
        add(male_hand.centroid, female_hand.centroid)
        male_hand_v = np.asarray(male_hand.vertices)
        female_hand_v = np.asarray(female_hand.vertices)
        add(
            male_hand_v[np.linalg.norm(male_hand_v - male_wrist, axis=1).argmax()],
            female_hand_v[np.linalg.norm(female_hand_v - female_wrist, axis=1).argmax()],
        )

    for side, male_femur, female_femur, male_foot, female_foot in (
        ("l", male["bone-left-femur"], female["femur_l"], male["bone-left-foot"], female["foot_l"]),
        ("r", male["bone-right-femur"], female["femur_r"], male["bone-right-foot"], female["foot_r"]),
    ):
        male_hip, male_knee = endpoint_pair(male_femur, male_pelvis.centroid)
        female_hip, female_knee = endpoint_pair(female_femur, female["pelvis"].centroid)
        add(male_hip, female_hip)
        add(male_knee, female_knee)
        add(male_femur.centroid, female_femur.centroid)
        _, male_ankle = endpoint_pair(male_leg[side], male_knee)
        _, female_ankle = endpoint_pair(female[f"lower_leg_{side}"], female_knee)
        add(male_ankle, female_ankle)
        add(male_leg[side].centroid, female[f"lower_leg_{side}"].centroid)
        add(male_foot.centroid, female_foot.centroid)
        male_foot_v = np.asarray(male_foot.vertices)
        female_foot_v = np.asarray(female_foot.vertices)
        add(
            male_foot_v[np.linalg.norm(male_foot_v - male_ankle, axis=1).argmax()],
            female_foot_v[np.linalg.norm(female_foot_v - female_ankle, axis=1).argmax()],
        )

    add(male_skull.centroid, female["skull"].centroid)
    add(extreme(male_skull, 1, "max"), extreme(female["skull"], 1, "max"))
    add(male["bone-mandible"].centroid, female["mandible"].centroid)
    add(male_pelvis.centroid, female["pelvis"].centroid)
    add(extreme(male_pelvis, 0, "max"), extreme(female["pelvis"], 0, "max"))
    add(extreme(male_pelvis, 0, "min"), extreme(female["pelvis"], 0, "min"))
    add(male_ribs.centroid, female_ribs.centroid)
    add(extreme(male_ribs, 0, "max"), extreme(female_ribs, 0, "max"))
    add(extreme(male_ribs, 0, "min"), extreme(female_ribs, 0, "min"))
    add(extreme(male_ribs, 2, "max"), extreme(female_ribs, 2, "max"))
    add(extreme(male_ribs, 2, "min"), extreme(female_ribs, 2, "min"))
    add(male_sternum.centroid, female["sternum"].centroid)
    for male_spine, female_spine in (
        (male_cspine, female["spine_cervical"]),
        (male_tspine, female["spine_thoracic"]),
        (male_lspine, female["spine_lumbar"]),
    ):
        add(male_spine.centroid, female_spine.centroid)
        add(extreme(male_spine, 1, "max"), extreme(female_spine, 1, "max"))
        add(extreme(male_spine, 1, "min"), extreme(female_spine, 1, "min"))
    for male_key, female_key in (
        ("bone-left-clavicle", "clavicle_l"),
        ("bone-right-clavicle", "clavicle_r"),
        ("bone-left-scapula", "scapula_l"),
        ("bone-right-scapula", "scapula_r"),
        ("bone-left-patella", "patella_l"),
        ("bone-right-patella", "patella_r"),
    ):
        add(male[male_key].centroid, female[female_key].centroid)

    src = np.asarray(pairs_m, dtype=np.float64)
    dst = np.asarray(pairs_f, dtype=np.float64)
    rounded = np.round(src, 4)
    _, unique_idx = np.unique(rounded, axis=0, return_index=True)
    unique_idx.sort()
    return src[unique_idx], dst[unique_idx]


def make_warp(src: np.ndarray, dst: np.ndarray):
    rbf = RBFInterpolator(src, dst, kernel="thin_plate_spline", smoothing=0.001)

    def warp_mesh(mesh: trimesh.Trimesh) -> trimesh.Trimesh:
        out = mesh.copy()
        out.vertices = rbf(np.asarray(mesh.vertices, dtype=np.float64))
        return clean_mesh(out)

    return warp_mesh


def side_masks(vertices: np.ndarray) -> list[np.ndarray]:
    if vertices[:, 0].min() < -0.025 and vertices[:, 0].max() > 0.025:
        right = vertices[:, 0] < 0
        return [~right, right]
    return [np.ones(len(vertices), dtype=bool)]


def contain_in_skin(
    mesh: trimesh.Trimesh,
    skin: trimesh.Trimesh,
    inset: float = 0.0032,
) -> trimesh.Trimesh:
    vertices = np.asarray(mesh.vertices, dtype=np.float64).copy()
    signed = trimesh.proximity.signed_distance(skin, vertices)
    if not np.any(signed < inset):
        return mesh

    for mask in side_masks(vertices):
        side_idx = np.nonzero(mask)[0]
        if len(side_idx) == 0:
            continue
        side_signed = signed[side_idx]
        outside_local = side_signed < inset
        if not np.any(outside_local):
            continue
        inside_pts = vertices[side_idx][side_signed >= inset]
        target = inside_pts.mean(axis=0) if len(inside_pts) >= 8 else vertices[side_idx].mean(axis=0)
        outside_idx = side_idx[outside_local]
        start = vertices[outside_idx]
        # Pull far outliers toward the local muscle interior first so later
        # surface snaps cannot jump across a thin gap such as the thighs.
        far = signed[outside_idx] < -0.012
        if np.any(far):
            start[far] = start[far] * 0.22 + target * 0.78
            vertices[outside_idx] = start
        lo = np.zeros(len(outside_idx))
        hi = np.ones(len(outside_idx))
        best = start.copy()
        found = np.zeros(len(outside_idx), dtype=bool)
        for _ in range(12):
            mid = 0.5 * (lo + hi)
            query = start * (1.0 - mid)[:, None] + target * mid[:, None]
            sample = trimesh.proximity.signed_distance(skin, query)
            ok = sample >= inset
            best[ok] = query[ok]
            found[ok] = True
            hi[ok] = mid[ok]
            lo[~ok] = mid[~ok]
        leftover = ~found
        if np.any(leftover):
            closest, _, triangle_id = skin.nearest.on_surface(best[leftover])
            normals = skin.face_normals[triangle_id]
            best[leftover] = closest - normals * inset
        vertices[outside_idx] = best

    out = mesh.copy()
    out.vertices = vertices
    return clean_mesh(out)


def clip_faces_below_y(mesh: trimesh.Trimesh, min_y: float) -> trimesh.Trimesh:
    vertices = np.asarray(mesh.vertices)
    face_min = vertices[mesh.faces][:, :, 1].min(axis=1)
    keep = np.nonzero(face_min >= min_y)[0]
    if len(keep) == 0 or len(keep) == len(mesh.faces):
        return mesh
    sub = mesh.submesh([keep], append=True)
    if isinstance(sub, list):
        sub = concat(sub)
    return clean_mesh(sub)


def snap_outside_skin(
    mesh: trimesh.Trimesh,
    skin: trimesh.Trimesh,
    inset: float = 0.0022,
) -> trimesh.Trimesh:
    vertices = np.asarray(mesh.vertices, dtype=np.float64).copy()
    signed = trimesh.proximity.signed_distance(skin, vertices)
    outside = signed < inset
    if not np.any(outside):
        return mesh
    closest, _, triangle_id = skin.nearest.on_surface(vertices[outside])
    vertices[outside] = closest - skin.face_normals[triangle_id] * inset
    out = mesh.copy()
    out.vertices = vertices
    return clean_mesh(out)


def clip_faces_to_bones(
    mesh: trimesh.Trimesh,
    bones: list[trimesh.Trimesh],
    max_dist: float,
) -> trimesh.Trimesh:
    points = np.vstack([np.asarray(bone.vertices) for bone in bones])
    tree = cKDTree(points)
    dist, _ = tree.query(mesh.triangles_center)
    keep = np.nonzero(dist <= max_dist)[0]
    if len(keep) == 0 or len(keep) == len(mesh.faces):
        return mesh
    sub = mesh.submesh([keep], append=True)
    if isinstance(sub, list):
        sub = concat(sub)
    return clean_mesh(sub)


def align_marrow_to_female(
    marrow_organs: dict[str, trimesh.Trimesh],
    female: dict[str, trimesh.Trimesh],
) -> dict[str, trimesh.Trimesh]:
    src_pts = []
    dst_pts = []
    pairs = [
        ("liver@f", "liver"),
        ("uterus@f", "uterus"),
        ("kidney.l@f", "kidney_l"),
        ("kidney.r@f", "kidney_r"),
        ("trachea@f", "trachea"),
        ("colon@f", "colon"),
    ]
    for src_name, dst_name in pairs:
        if src_name in marrow_organs and dst_name in female:
            src_pts.append(marrow_organs[src_name].centroid)
            dst_pts.append(female[dst_name].centroid)
    src = np.asarray(src_pts)
    dst = np.asarray(dst_pts)
    src_c = src.mean(axis=0)
    dst_c = dst.mean(axis=0)
    src_span = np.linalg.norm(src - src_c, axis=1).mean()
    dst_span = np.linalg.norm(dst - dst_c, axis=1).mean()
    scale = float(dst_span / max(src_span, 1e-6))
    print(f"marrow organ align scale={scale:.4f}")

    aligned = {}
    for name, mesh in marrow_organs.items():
        out = mesh.copy()
        out.vertices = (np.asarray(out.vertices) - src_c) * scale + dst_c
        aligned[name] = out
    return aligned


def split_lungs(lungs: trimesh.Trimesh) -> tuple[trimesh.Trimesh, trimesh.Trimesh]:
    centers = lungs.triangles_center
    left_idx = np.nonzero(centers[:, 0] >= 0)[0]
    right_idx = np.nonzero(centers[:, 0] < 0)[0]
    left = lungs.submesh([left_idx], append=True)
    right = lungs.submesh([right_idx], append=True)
    if isinstance(left, list):
        left = concat(left)
    if isinstance(right, list):
        right = concat(right)
    return clean_mesh(left), clean_mesh(right)


def main() -> None:
    classtodo = download("classtodo-female.glb", DOWNLOADS["classtodo-female.glb"])
    marrow_organs_src = download("marrow-female-organs.glb", DOWNLOADS["marrow-female-organs.glb"])

    female_plain = SRC / "classtodo-female-plain.glb"
    marrow_plain = SRC / "marrow-female-organs-plain.glb"
    if not female_plain.exists():
        decode_glb(classtodo, female_plain)
    if not marrow_plain.exists():
        decode_glb(marrow_organs_src, marrow_plain)

    print("load meshes")
    female = load_world_meshes(female_plain)
    male = load_world_meshes(MALE_GLB)
    marrow = align_marrow_to_female(load_world_meshes(marrow_plain), female)

    print("fit warp")
    src, dst = landmark_pairs(male, female)
    print("landmarks", len(src))
    warp = make_warp(src, dst)
    warped_male = {name: warp(mesh) for name, mesh in male.items()}

    skin = clean_mesh(female["skin"])
    assembled: dict[str, trimesh.Trimesh] = {"skin-body": skin}

    print("contain muscles")
    for muscle_id in CES_MUSCLES:
        mesh = warped_male.get(muscle_id)
        if mesh is None:
            raise SystemExit(f"missing male muscle {muscle_id}")
        assembled[muscle_id] = contain_in_skin(mesh, skin)
        print(f"  {muscle_id}: {len(assembled[muscle_id].faces)} faces")

    arm_bones = [
        warped_male[name]
        for name in (
            "bone-left-radius",
            "bone-left-ulna",
            "bone-left-hand",
            "bone-right-radius",
            "bone-right-ulna",
            "bone-right-hand",
        )
        if name in warped_male
    ]
    for muscle_id in ("forearm-flexors", "forearm-extensors"):
        assembled[muscle_id] = clip_faces_to_bones(assembled[muscle_id], arm_bones, 0.016)
        assembled[muscle_id] = contain_in_skin(assembled[muscle_id], skin)

    print("warp remaining atlas structures")
    skip = set(CES_MUSCLES) | {"skin-body", "organ-left-lung", "organ-right-lung"}
    for name, mesh in warped_male.items():
        if name in skip:
            continue
        assembled[name] = mesh

    print("contain remaining atlas structures")
    for name, mesh in list(assembled.items()):
        if name == "skin-body" or name in CES_MUSCLES:
            continue
        if name.startswith("organ-"):
            continue
        assembled[name] = contain_in_skin(mesh, skin, inset=0.0028)

    if "lungs@f" in marrow:
        left, right = split_lungs(marrow["lungs@f"])
        assembled["organ-left-lung"] = contain_in_skin(left, skin, inset=0.004)
        assembled["organ-right-lung"] = contain_in_skin(right, skin, inset=0.004)

    # ClassTodo breasts, hands, and feet share the female skin coordinate frame.
    if "breast_l" in female:
        assembled["organ-breast-left"] = snap_outside_skin(clean_mesh(female["breast_l"]), skin)
    if "breast_r" in female:
        assembled["organ-breast-right"] = snap_outside_skin(clean_mesh(female["breast_r"]), skin)
    if "hand_l" in female:
        assembled["bone-left-hand"] = snap_outside_skin(clean_mesh(female["hand_l"]), skin)
    if "hand_r" in female:
        assembled["bone-right-hand"] = snap_outside_skin(clean_mesh(female["hand_r"]), skin)
    if "foot_l" in female:
        assembled["bone-left-foot"] = snap_outside_skin(clean_mesh(female["foot_l"]), skin)
    if "foot_r" in female:
        assembled["bone-right-foot"] = snap_outside_skin(clean_mesh(female["foot_r"]), skin)

    if "uterus@f" in marrow:
        uterus = marrow["uterus@f"]
        if "cervix@f" in marrow:
            uterus = concat([uterus, marrow["cervix@f"]])
        assembled["organ-uterus"] = clean_mesh(uterus)
    if "ovary.l@f" in marrow:
        assembled["organ-ovary-left"] = clean_mesh(marrow["ovary.l@f"])
    if "ovary.r@f" in marrow:
        assembled["organ-ovary-right"] = clean_mesh(marrow["ovary.r@f"])
    tubes = concat([marrow[k] for k in ("uterine-tube.l@f", "uterine-tube.r@f") if k in marrow])
    if tubes is not None:
        assembled["organ-fallopian-tubes"] = clean_mesh(tubes)
    if "vagina@f" in marrow:
        assembled["organ-vagina"] = clean_mesh(marrow["vagina@f"])
    if "bladder" in female:
        assembled["organ-bladder"] = clean_mesh(female["bladder"])
    elif "bladder@f" in marrow:
        assembled["organ-bladder"] = clean_mesh(marrow["bladder@f"])

    min_y = float(assembled["skin-body"].bounds[0, 1])
    if abs(min_y) > 1e-6:
        for mesh in assembled.values():
            mesh.vertices[:, 1] -= min_y

    # Distal male tendons warp into thin spikes on the narrower female wrists and ankles.
    for muscle_id in ("forearm-flexors", "forearm-extensors"):
        assembled[muscle_id] = clip_faces_below_y(assembled[muscle_id], 0.812)
        assembled[muscle_id] = contain_in_skin(assembled[muscle_id], assembled["skin-body"])
    assembled["peroneals"] = clip_faces_below_y(assembled["peroneals"], 0.118)
    assembled["tibialis-posterior"] = clip_faces_below_y(assembled["tibialis-posterior"], 0.118)

    scene = trimesh.Scene()
    male_manifest = {item["id"]: item for item in json.loads(MALE_MANIFEST.read_text())["structures"]}
    manifest = []
    missing_muscles = []
    for sid, mesh in assembled.items():
        mesh = clean_mesh(mesh)
        scene.add_geometry(mesh, geom_name=sid, node_name=sid)
        if sid in CES_MUSCLES and len(mesh.faces) < 20:
            missing_muscles.append(sid)
        meta = male_manifest.get(sid)
        if meta:
            manifest.append(meta)
        elif sid in FEMALE_EXTRA_META:
            name, system, layer, region, notes = FEMALE_EXTRA_META[sid]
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
        else:
            print(" no catalog meta for", sid)

    if missing_muscles:
        raise SystemExit(f"missing CES muscles: {missing_muscles}")
    missing = [muscle_id for muscle_id in CES_MUSCLES if muscle_id not in assembled]
    if missing:
        raise SystemExit(f"CES muscles not assembled: {missing}")

    OUT_GLB.parent.mkdir(parents=True, exist_ok=True)
    scene.export(OUT_GLB)
    bounds = scene.bounds
    OUT_MANIFEST.write_text(
        json.dumps(
            {
                "structures": manifest,
                "bounds": {
                    "min": bounds[0].tolist(),
                    "max": bounds[1].tolist(),
                    "height": float(bounds[1][1] - bounds[0][1]),
                    "width": float(bounds[1][0] - bounds[0][0]),
                    "depth": float(bounds[1][2] - bounds[0][2]),
                    "centerY": float((bounds[0][1] + bounds[1][1]) / 2),
                },
            },
            indent=2,
        )
        + "\n"
    )
    print("wrote", OUT_GLB, "bytes", OUT_GLB.stat().st_size)
    print("structures", len(manifest), "muscles", sum(1 for s in manifest if s["id"] in CES_MUSCLES))
    print("bounds", bounds.tolist())


if __name__ == "__main__":
    main()
