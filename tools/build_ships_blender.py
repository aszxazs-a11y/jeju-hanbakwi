"""블렌더로 제주 특수선 개념 모형(glb)을 만드는 스크립트. (학습용 개념 설계 · 트윈쉽스의 실제 설계 아님)

실행(저장소 맨 위 폴더, 블렌더 5 기준):
    python tools/fetch_textures.py      # 처음 한 번: 실사 재질 사진 받기(없으면 단색으로 만듦)
    blender --background --python tools/build_ships_blender.py -- haenyeo_support
    blender --background --python tools/build_ships_blender.py -- haenyeo_support --no-ao   # 그늘 굽기 생략(빠름)
    blender --background --python tools/build_ships_blender.py -- haenyeo_support --preview <사진 저장 폴더>
결과: web/public/models/ships/<배 이름>.glb  (쇼룸이 있으면 이 파일을, 없으면 코드 모형을 씁니다)

선체 모양 숫자는 web/src/lib/hulls.json 을 웹(lib/hullForm.ts)과 함께 읽습니다 → 3D 모형과 도면이 항상 일치.
웹 코드 모형보다 나아진 점:
  - 선체: 같은 단면 공식 + 매끈한 곡면(Subdivision) + 실제 철판 두께(Solidify) + 수선에서 칼같이 나뉜 도장
  - 선실: 둥근 모서리(Bevel) + 벽을 파낸 창(Boolean) 안에 유리
  - 갑판 널판 · 태양광 셀 무늬(그림을 직접 만들어 glb 에 담음)
  - 실사 재질(Poly Haven CC0 사진: 티크 · 미끄럼방지 · 고무 · 철판 요철 · 천)을 실제 크기 무늬로
  - 틈새 그늘(AO)을 부품마다 그림으로 구워 넣음(프라모델 사진처럼 입체감. 오염 표현은 하지 않음)
  - 정밀 부품(스트레이크 · 해치 · 환기구)을 더하고, 같은 묶음의 부품은 하나로 합쳐 웹에서 가볍게(merge_parts)
표시(웹의 userData 로 그대로 넘어감):
  shell=1 겉껍데기(내부 보기에서 반 잘라 냄) / interior=1 안쪽 부품 / label="이름" 이름표 / hull="선형 이름" 도면 선도용
좌표: 웹과 같은 (x 길이, h 위, z 폭)으로 적고 V() 가 블렌더 좌표(x, -z, h)로 바꿉니다. glTF 로 내보내면 다시 웹 좌표가 됩니다.
"""
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent.parent
HULLS = json.loads((ROOT / "web" / "src" / "lib" / "hulls.json").read_text(encoding="utf-8"))
OUT_DIR = ROOT / "web" / "public" / "models" / "ships"
SKY = ROOT / "web" / "public" / "textures" / "sky_overcast_2k.hdr"


def V(x, h, z):
    """웹 좌표(x 길이, h 위, z 우현+) → 블렌더 좌표(x, y, z 위)"""
    return Vector((x, -z, h))


# ── 선형 공식 (web/src/lib/hullForm.ts 와 같은 계산) ──────────────────
def full(p):
    d = {"sheer": 0.2, "deadrise": 0.35, "transom": 0.85, "entry": 0.55, "flare": 0.04, "bow": "pointed"}
    d.update({k: v for k, v in p.items() if not k.startswith("_")})
    return d


def smooth(t):
    u = min(1.0, max(0.0, t))
    return u * u * (3 - 2 * u)


def half_breadth(q, s):
    hb = q["beam"] / 2
    k = 1.0
    if s < 0.12:
        k = q["transom"] + (1 - q["transom"]) * smooth(s / 0.12)
    if s > q["entry"]:
        u = min(1.0, (s - q["entry"]) / (1 - q["entry"]))
        k = math.sqrt(max(0.0, 1 - u * u)) if q["bow"] == "round" else 1 - u ** 1.7
    return max(hb * k, q["beam"] * 0.0005)


def keel_y(q, s):
    rise = 0 if q["bow"] == "round" else smooth((s - 0.72) / 0.28) * 0.85
    return -q["draft"] * (1 - rise)


def deck_y(q, s):
    return q["freeboard"] * (1 + q["sheer"] * s ** 2.5)


def deck_at(q, x):
    return deck_y(q, x / q["length"] + 0.5)


def section_points(q, s):
    hb = half_breadth(q, s)
    k = keel_y(q, s)
    d = deck_y(q, s)
    chine_z = hb * 0.96
    chine_y = min(k + q["deadrise"] * chine_z, k + (d - k) * 0.55)
    a = (chine_z * 0.78, k + (chine_y - k) * 0.78)
    pts = [(a[0] * i / 4, k + (a[1] - k) * i / 4) for i in range(5)]
    b = (hb, chine_y + (d - chine_y) * 0.22)
    for i in range(1, 6):
        t = i / 5
        u = 1 - t
        pts.append((u * u * a[0] + 2 * u * t * chine_z + t * t * b[0], u * u * a[1] + 2 * u * t * chine_y + t * t * b[1]))
    for i in range(1, 5):
        t = i / 4
        pts.append((hb * (1 + q["flare"] * t), b[1] + (d - b[1]) * t))
    return pts


def gunwale(q, x):
    sec = section_points(q, x / q["length"] + 0.5)
    return sec[-1][0]


# ── 재질 ───────────────────────────────────────────────────────────
def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgb(hexv):
    return (lin((hexv >> 16) & 255), lin((hexv >> 8) & 255), lin(hexv & 255), 1.0)


# 실사 재질 사진(Poly Haven CC0). tools/fetch_textures.py 로 받아 두면 쓰고, 없으면 단색으로 만듭니다.
TEX_DIR = ROOT / "tools" / ".cache" / "textures"
TEX_META = json.loads((TEX_DIR / "textures.json").read_text(encoding="utf-8")) if (TEX_DIR / "textures.json").exists() else {}
TILE = {}  # 재질 이름 → 사진 한 장이 덮는 실제 크기(m). 무늬 좌표를 이 크기로 맞춥니다(널판 폭 · 철판 무늬가 실제 크기로 보이게)
_IMAGES = {}


def tex_image(asset, kind):
    path = TEX_DIR / TEX_META[asset]["maps"][kind]
    if str(path) not in _IMAGES:
        img = bpy.data.images.load(str(path))
        if kind != "Diffuse":  # 요철 · 거칠기는 색이 아니라 숫자 → 색 보정을 끔
            img.colorspace_settings.name = "Non-Color"
        _IMAGES[str(path)] = img
    return _IMAGES[str(path)]


def add_pbr(m, b, pbr, normal, use_rough, use_color, tile):
    """사진 재질을 노드로 연결합니다. glTF 로 그대로 내보낼 수 있는 연결(사진 → 색 / 거칠기 / 요철)만 씁니다."""
    nt = m.node_tree
    maps = TEX_META[pbr]["maps"]
    TILE[m.name] = tile or TEX_META[pbr]["size_m"][0]
    if use_color and "Diffuse" in maps:
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = tex_image(pbr, "Diffuse")
        nt.links.new(n.outputs["Color"], b.inputs["Base Color"])
    if use_rough and "Rough" in maps:
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = tex_image(pbr, "Rough")
        nt.links.new(n.outputs["Color"], b.inputs["Roughness"])
    if "nor_gl" in maps and normal > 0:
        n = nt.nodes.new("ShaderNodeTexImage")
        n.image = tex_image(pbr, "nor_gl")
        nm = nt.nodes.new("ShaderNodeNormalMap")
        nm.inputs["Strength"].default_value = normal
        nt.links.new(n.outputs["Color"], nm.inputs["Color"])
        nt.links.new(nm.outputs["Normal"], b.inputs["Normal"])


def material(name, color, rough=0.5, metal=0.0, coat=0.0, emit=0.0, alpha=1.0, image=None,
             pbr=None, normal=1.0, use_rough=True, use_color=True, tile=None):
    """pbr = Poly Haven 재질 이름(요철 · 거칠기 · 색 사진). use_color=False 면 색은 우리 도장 색을 쓰고 요철만 빌립니다."""
    m = bpy.data.materials.get(name)
    if m:
        return m
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = rgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Coat Weight"].default_value = coat
    if emit:
        b.inputs["Emission Color"].default_value = rgb(color)
        b.inputs["Emission Strength"].default_value = emit
    if alpha < 1:
        b.inputs["Alpha"].default_value = alpha
        m.surface_render_method = "BLENDED"
    if image is not None:
        tex = nt.nodes.new("ShaderNodeTexImage")
        tex.image = image
        nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    if pbr and pbr in TEX_META:
        add_pbr(m, b, pbr, normal, use_rough, use_color and image is None, tile)
    return m


def pattern_image(name, w, h, paint):
    """paint(x, y) → (r, g, b) 0~1 로 그림을 직접 칠해 glb 에 담습니다."""
    img = bpy.data.images.new(name, w, h)
    px = [0.0] * (w * h * 4)
    for y in range(h):
        for x in range(w):
            r, g, b = paint(x, y)
            i = (y * w + x) * 4
            px[i : i + 4] = (r, g, b, 1.0)
    img.pixels = px
    img.file_format = "PNG"
    img.pack()
    return img


def teak_image():
    def paint(x, y):
        k = y // 32
        seam = y % 32 < 2
        tone = 0.9 + 0.1 * math.sin(k * 12.9898)
        grain = 0.95 + 0.05 * math.sin((x + k * 7) * 0.9 + y * 0.07)
        f = 0.18 if seam else tone * grain
        return (0.62 * f, 0.42 * f, 0.24 * f)

    return pattern_image("teak", 64, 256, paint)


def solar_image():
    def paint(x, y):
        line = x % 32 < 2 or y % 32 < 2
        finger = x % 8 == 0
        if line:
            return (0.75, 0.78, 0.82)
        if finger:
            return (0.12, 0.16, 0.26)
        return (0.03, 0.06, 0.16)

    return pattern_image("solar", 128, 128, paint)


MAT = {}


def mats():
    cloth = dict(pbr="rough_linen", normal=0.8, use_color=False)
    MAT.update(
        white=material("도장_흰색", 0xE4E8E7, rough=0.38, coat=0.35),
        antifoul=material("방오도료_청록", 0x0F5E58, rough=0.7),
        stripe=material("수선띠_주황", 0xE8641C, rough=0.45, coat=0.2),
        orange=material("주황", 0xE8641C, rough=0.55),
        canvas=material("그늘막_천", 0xF08A3C, rough=0.9, **cloth),
        nonskid=material("갑판_미끄럼방지", 0xB4BBC0, rough=0.95, pbr="anti_skid_tiles", use_color=False),
        tread_plate=material("갑판_다이아몬드철판", 0x9AA3AA, rough=0.5, metal=0.6, pbr="metal_plate", use_color=False),
        teak=material("갑판_티크", 0xB48A5A, rough=0.8, pbr="wood_floor_deck", tile=1.0)
        if "wood_floor_deck" in TEX_META else material("갑판_티크", 0xB48A5A, rough=0.8, image=teak_image()),
        glass=material("유리", 0x0B1722, rough=0.06, metal=0.0, coat=1.0),
        frame=material("창틀", 0x2E353D, rough=0.45, metal=0.5),
        steel=material("스테인리스", 0xC9CED3, rough=0.18, metal=1.0),
        rubber=material("고무", 0x24292F, rough=0.75, pbr="rubberized_track", use_color=False),
        navy=material("남색", 0x1B3352, rough=0.6),
        solar=material("태양광", 0x0A1530, rough=0.15, metal=0.3, coat=1.0, image=solar_image()),
        bronze=material("청동_프로펠러", 0xC08A3E, rough=0.25, metal=1.0),
        yellow=material("노랑", 0xF2B705, rough=0.5),
        battery=material("배터리", 0x3B82F6, rough=0.4, emit=0.15),
        motor=material("모터", 0x64748B, rough=0.35, metal=0.6),
        seat=material("좌석", 0x334155, rough=0.7, **cloth),
        cushion=material("쿠션", 0xD9D2C3, rough=0.85, **cloth),
        water=material("수조_물", 0x38BDF8, rough=0.05, alpha=0.55),
        red_light=material("좌현등", 0xEF4444, emit=3.0),
        green_light=material("우현등", 0x22C55E, emit=3.0),
        white_light=material("마스트등", 0xFFFFFF, emit=3.0),
        heater=material("온열기", 0xF97316, emit=0.6),
        rope=material("밧줄", 0xD8C9A3, rough=0.95),
        hull_dark=material("방오도료_남흑", 0x1A2230, rough=0.7),
        yacht_band=material("요트띠_남색", 0x1B3352, rough=0.3, coat=0.8),
        grey=material("회색", 0x8C969F, rough=0.6),
        fabric_navy=material("천_남색", 0x23324A, rough=0.9, **cloth),
        bottle_blue=material("페트병", 0x7DD3FC, rough=0.1, alpha=0.7),
        bottle_white=material("스티로폼", 0xF1F5F9, rough=0.9),
        liferaft=material("구명뗏목통", 0xF4F4F0, rough=0.5),
        hydrogen=material("수소탱크_띠", 0x22C55E, rough=0.4),
        fuelcell=material("연료전지", 0x22C55E, rough=0.4, emit=0.15),
        extinguisher=material("소화기", 0xC81E1E, rough=0.35, coat=0.5),
        lamp=material("탐조등_유리", 0xFFF7D6, emit=1.2),
    )


# ── 물체 만들기 도우미 ───────────────────────────────────────────────
def link(ob, parent=None, **props):
    bpy.context.scene.collection.objects.link(ob)
    if parent is not None:
        ob.parent = parent
    for k, v in props.items():
        ob[k] = v
    return ob


def mesh_from_bm(name, bm, mat, parent=None, smooth_shade=False, **props):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    if smooth_shade:
        for poly in me.polygons:
            poly.use_smooth = True
    if mat is not None:
        me.materials.append(mat)
    return link(bpy.data.objects.new(name, me), parent, **props)


def group(name, parent=None, **props):
    """이름표 · 표시를 붙일 빈 묶음(웹에서 Group 이 됨)"""
    return link(bpy.data.objects.new(name, None), parent, **props)


def box(name, size, center, mat, parent=None, bevel=0.0, rot=None, uv_scale=None, **props):
    """size = (길이 x, 높이 h, 폭 z), center = 웹 좌표. uv_scale = 무늬를 몇 번 반복할지(넓은 판의 널판 등)"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")  # 무늬(태양광 셀 · 널판)를 입히려면 무늬 좌표가 있어야 함
    bmesh.ops.create_cube(bm, size=1.0, calc_uvs=True)
    if uv_scale:
        for f in bm.faces:
            for loop in f.loops:
                loop[uvl].uv = (loop[uvl].uv.x * uv_scale[0], loop[uvl].uv.y * uv_scale[1])
    bmesh.ops.scale(bm, vec=(size[0], size[2], size[1]), verts=bm.verts)
    ob = mesh_from_bm(name, bm, mat, parent, smooth_shade=bevel > 0, **props)
    ob.location = V(*center)
    if rot:
        ob.rotation_euler = rot
    if bevel > 0:
        add_bevel(ob, bevel)
    return ob


def add_bevel(ob, width, segments=3):
    m = ob.modifiers.new("둥근모서리", "BEVEL")
    m.width = width
    m.segments = segments
    m.limit_method = "ANGLE"
    m.harden_normals = True
    return m


def cylinder(name, radius, depth, center, mat, axis="h", parent=None, verts=24, **props):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=verts, radius1=radius, radius2=radius, depth=depth)
    ob = mesh_from_bm(name, bm, mat, parent, smooth_shade=True, **props)
    ob.location = V(*center)
    if axis == "x":
        ob.rotation_euler = (0, math.radians(90), 0)
    elif axis == "z":
        ob.rotation_euler = (math.radians(90), 0, 0)
    return ob


def sphere(name, radius, center, mat, parent=None, hemi=False, **props):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=radius)
    if hemi:
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -1e-4], context="VERTS")
    ob = mesh_from_bm(name, bm, mat, parent, smooth_shade=True, **props)
    ob.location = V(*center)
    return ob


def tube(name, pts, radius, mat, parent=None, **props):
    """점들(웹 좌표)을 지나는 둥근 관(난간 · 손잡이 · 방현재)"""
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (*V(*p), 1)
    ob = link(bpy.data.objects.new(name, cu), parent, **props)
    ob.data.materials.append(mat)
    return ob


def torus(name, major, minor, center, mat, facing="x", parent=None, **props):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=36, minor_segments=12)
    ob = bpy.context.object
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    link(ob, parent, **props)
    ob.name = name
    ob.data.materials.append(mat)
    for poly in ob.data.polygons:
        poly.use_smooth = True
    ob.location = V(*center)
    ob.rotation_euler = (0, math.radians(90), 0) if facing == "x" else (math.radians(90), 0, 0)
    return ob


def profile_solid(name, pts, width, base, mat, parent=None, bevel=0.05, **props):
    """옆모습 [x, h] 를 폭(width) 방향으로 세운 덩어리. base = 바닥 높이"""
    bm = bmesh.new()
    vs = [bm.verts.new(V(x, base + h, -width / 2)) for x, h in pts]
    face = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[face])
    moved = [e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, vec=V(0, 0, width) - V(0, 0, 0), verts=moved)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = mesh_from_bm(name, bm, mat, parent, smooth_shade=True, **props)
    if bevel:
        add_bevel(ob, bevel)
    return ob


def cut_windows(ob, cutters):
    """벽을 창 모양으로 파냅니다(Boolean 차집합). cutters 는 내보내기 전에 지웁니다."""
    col = bpy.data.collections.new(ob.name + "_창틀칼")
    bpy.context.scene.collection.children.link(col)
    for c in cutters:
        for uc in list(c.users_collection):
            uc.objects.unlink(c)
        col.objects.link(c)
        c.hide_render = True
        c["cutter"] = 1
    m = ob.modifiers.new("창파기", "BOOLEAN")
    m.operation = "DIFFERENCE"
    m.solver = "EXACT"
    m.operand_type = "COLLECTION"
    m.collection = col
    return col


# ── 선체 ───────────────────────────────────────────────────────────
def hull(key, name, paint_band, deck_kind="nonskid", offset_z=0.0, lift=0.0, parent=None, paints=("antifoul", "stripe", "white"), strakes=True):
    """선형 숫자로 선체 곡면을 만들고 두께 · 매끈함 · 도장 띠를 입힙니다. paints = (배 밑, 수선 띠, 옆면) 재질 이름"""
    q = full(HULLS[key])
    n = 48
    bm = bmesh.new()
    rings = []
    for i in range(n + 1):
        s = i / n
        x = (s - 0.5) * q["length"]
        half = section_points(q, s)
        ring_pts = [(-z, y) for z, y in reversed(half[1:])] + [(0.0, half[0][1])] + [(z, y) for z, y in half[1:]]
        rings.append([bm.verts.new(V(x, y, z)) for z, y in ring_pts])
    for i in range(n):
        a, b = rings[i], rings[i + 1]
        for j in range(len(a) - 1):
            bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    bm.faces.new(list(reversed(rings[0])))  # 선미 판
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.006)  # 뱃머리에서 양쪽이 만나 선수재(줄기)가 됨
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # 도장 경계(수선 띠)에 꼭짓점 줄을 넣어 칼같이 나뉘게
    lo, hi = paint_band
    for h in (lo, hi):
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, h), plane_no=(0, 0, 1))
    # 용골 · 선미 모서리는 날카롭게(매끈함 처리에서도 각이 남게)
    crease = bm.edges.layers.float.get("crease_edge") or bm.edges.layers.float.new("crease_edge")
    for e in bm.edges:
        on_keel = all(abs(v.co.y) < 1e-4 for v in e.verts)
        at_stern = all(abs(v.co.x + q["length"] / 2) < 1e-4 for v in e.verts)
        if on_keel or at_stern or e.is_boundary:
            e[crease] = 1.0
    # 도장: 면 가운데 높이로 나눔
    for f in bm.faces:
        cz = f.calc_center_median().z
        f.material_index = 0 if cz < lo else (1 if cz < hi else 2)
    ob = mesh_from_bm(name, bm, None, parent, smooth_shade=True, shell=1, hull=key)
    for key_ in paints:
        ob.data.materials.append(MAT[key_])
    sub = ob.modifiers.new("매끈함", "SUBSURF")
    sub.levels = 1  # 2 단계면 선체 한 쪽이 삼각형 9만 개 → 웹이 버벅임. 1 단계 + 매끈한 음영으로 충분
    sub.render_levels = 1
    sol = ob.modifiers.new("철판두께", "SOLIDIFY")
    sol.thickness = 0.03 + q["length"] * 0.001
    sol.offset = -1
    ob.location = V(0, lift, offset_z)

    # 갑판: 가장자리 선을 가로질러 살짝 볼록하게, 두께 있음
    dbm = bmesh.new()
    uv = dbm.loops.layers.uv.new("UVMap")
    across = 8
    grid = []
    for i in range(n + 1):
        s = i / n
        x = (s - 0.5) * q["length"]
        gz, gy = section_points(q, s)[-1]
        gz *= 0.985
        row = []
        for j in range(across + 1):
            z = -gz + 2 * gz * j / across
            camber = 0.01 * q["beam"] * (1 - (z / max(gz, 1e-6)) ** 2)
            row.append(dbm.verts.new(V(x, gy - 0.02 + camber, z)))
        grid.append(row)
    for i in range(n):
        for j in range(across):
            f = dbm.faces.new((grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]))
            for loop in f.loops:
                loop[uv].uv = (loop.vert.co.x, loop.vert.co.y)  # 1m = 무늬 한 장
    bmesh.ops.remove_doubles(dbm, verts=dbm.verts, dist=0.004)
    bmesh.ops.recalc_face_normals(dbm, faces=dbm.faces)
    for f in dbm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    deck = mesh_from_bm(name + "_갑판", dbm, MAT[deck_kind], parent, smooth_shade=True, shell=1)
    dsol = deck.modifiers.new("두께", "SOLIDIFY")
    dsol.thickness = 0.05
    dsol.offset = -1
    deck.location = V(0, lift, offset_z)

    # 방현재(고무 띠): 갑판 가장자리 바로 아래
    r = 0.04 + q["length"] * 0.002
    for side in (1, -1):
        pts = []
        for i in range(0, n + 1, 2):
            s = i / n
            x = (s - 0.5) * q["length"]
            gz, gy = section_points(q, s)[-1]
            pts.append((x, lift + gy - r * 1.3, offset_z + side * (gz + r * 0.5)))
        tube(f"{name}_방현재_{side}", pts, r, MAT["rubber"], parent, shell=1)

    # 스트레이크(물을 옆으로 가르는 가는 띠): 고속선 · 프라모델의 대표 디테일. 단면의 같은 자리(밑면 · 꺾임)를 따라 붙임
    if strakes:
        r = 0.012 + q["length"] * 0.0012
        for idx in (3, 7):
            for side in (1, -1):
                pts = []
                for i in range(6, n - 5):
                    s = i / n
                    z, y = section_points(q, s)[idx]
                    pts.append(((s - 0.5) * q["length"], lift + y + r * 0.3, offset_z + side * (z + r * 0.2)))
                ymid = pts[len(pts) // 2][1] - lift
                paint = paints[0] if ymid < lo else (paints[1] if ymid < hi else paints[2])
                tube(f"{name}_스트레이크{idx}_{side}", pts, r, MAT[paint], parent, shell=1)
    return ob, q


def prism_x(name, tri, x0, x1, mat, parent=None, **props):
    """정면 모양(z, h) 세모 · 다각형을 길이(x) 방향으로 세운 덩어리(박공지붕 등)"""
    bm = bmesh.new()
    a = [bm.verts.new(V(x0, h, z)) for z, h in tri]
    b = [bm.verts.new(V(x1, h, z)) for z, h in tri]
    bm.faces.new(a)
    bm.faces.new(list(reversed(b)))
    for i in range(len(tri)):
        j = (i + 1) % len(tri)
        bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_from_bm(name, bm, mat, parent, **props)


def tank_x(name, length, radius, center, mat, axis="x", parent=None, **props):
    """양 끝이 둥근 탱크(수소 · 구명뗏목 통)"""
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=radius)
    for v in bm.verts:
        v.co.z += (length / 2 - radius) * (1 if v.co.z > 0 else -1)
    ob = mesh_from_bm(name, bm, mat, parent, smooth_shade=True, **props)
    ob.location = V(*center)
    if axis == "x":
        ob.rotation_euler = (0, math.radians(90), 0)
    elif axis == "z":
        ob.rotation_euler = (math.radians(90), 0, 0)
    return ob


def rect_path(x0, x1, z0, z1, step=1.2):
    """사각 둘레 경로(난간용) [x, z]"""
    pts = []
    nx = max(2, round((x1 - x0) / step))
    nz = max(2, round((z1 - z0) / step))
    pts += [(x0 + (x1 - x0) * i / nx, z1) for i in range(nx + 1)]
    pts += [(x1, z1 - (z1 - z0) * i / nz) for i in range(1, nz + 1)]
    pts += [(x1 - (x1 - x0) * i / nx, z0) for i in range(1, nx + 1)]
    pts += [(x0, z0 + (z1 - z0) * i / nz) for i in range(1, nz + 1)]
    return pts


def windows_in(body, panes, house_parent):
    """panes = [(가운데 웹좌표, (길이, 높이, 폭), 유리 위치, 회전)] → 벽을 파고 유리를 끼움"""
    cutters = []
    for i, (c, size, glass_c, rot) in enumerate(panes):
        cutters.append(box(f"{body.name}_칼{i}", size, c, None, rot=rot))
        gs = (size[0], size[1], size[2])
        thin = list(gs)
        k = min(range(3), key=lambda j: gs[j])
        thin[k] = 0.02
        box(f"{body.name}_유리{i}", tuple(thin), glass_c, MAT["glass"], house_parent, rot=rot, shell=1)
    cut_windows(body, cutters)


def cleat(name, x, h, z, parent=None):
    g = group(name, parent)
    box(name + "_몸", (0.34, 0.05, 0.08), (x, h + 0.1, z), MAT["steel"], g, bevel=0.015)
    box(name + "_다리", (0.1, 0.1, 0.07), (x, h + 0.05, z), MAT["steel"], g, bevel=0.015)
    return g


def propeller(name, center, radius, parent=None, blades=4):
    """날개가 비틀린 프로펠러: 날개마다 얇게 휜 판을 돌려 붙임"""
    g = group(name, parent)
    cylinder(name + "_허브", radius * 0.22, radius * 0.6, center, MAT["bronze"], "x", g)
    for i in range(blades):
        bm = bmesh.new()
        # 날개: 뿌리는 좁고 끝은 넓은 판, 끝을 둥글게
        prof = [(0.0, -0.18), (0.25, -0.32), (0.75, -0.36), (1.0, -0.12), (1.0, 0.12), (0.75, 0.30), (0.25, 0.26), (0.0, 0.14)]
        vs = [bm.verts.new((0.0, w * radius * 0.9, radius * (0.18 + 0.82 * t))) for t, w in prof]
        f = bm.faces.new(vs)
        ext = bmesh.ops.extrude_face_region(bm, geom=[f])
        bmesh.ops.translate(bm, vec=(0.03, 0, 0), verts=[e for e in ext["geom"] if isinstance(e, bmesh.types.BMVert)])
        # 비틀기: 높이에 따라 x 축으로 기울임
        for v in bm.verts:
            ang = 0.55 - 0.25 * (v.co.z / radius)
            y, x0 = v.co.y, v.co.x
            v.co.x = x0 * math.cos(ang) - y * math.sin(ang)
            v.co.y = x0 * math.sin(ang) + y * math.cos(ang)
        ob = mesh_from_bm(f"{name}_날개{i}", bm, MAT["bronze"], g, smooth_shade=True)
        ob.location = V(*center)
        ob.rotation_euler = (math.radians(90 * i), 0, 0)
    return g


def railing(name, path, h_at, height=0.85, parent=None):
    """기둥 + 위 · 가운데 손잡이 관"""
    g = group(name, parent)
    for i, (x, z) in enumerate(path):
        h = h_at(x)
        cylinder(f"{name}_기둥{i}", 0.022, height, (x, h + height / 2, z), MAT["steel"], "h", g, verts=12)
    tube(name + "_위", [(x, h_at(x) + height, z) for x, z in path], 0.026, MAT["steel"], g)
    tube(name + "_가운데", [(x, h_at(x) + height * 0.5, z) for x, z in path], 0.016, MAT["steel"], g)
    return g


def fender(name, x, h, z, parent=None):
    g = group(name, parent)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=24, v_segments=12, radius=0.12)
    bmesh.ops.scale(bm, vec=(1, 1, 2.6), verts=bm.verts)
    ob = mesh_from_bm(name + "_몸", bm, MAT["navy"], g, smooth_shade=True)
    ob.location = V(x, h, z)
    tube(name + "_줄", [(x, h + 0.3, z), (x, h + 0.62, z * 0.97)], 0.008, MAT["cushion"], g)
    return g


# ── 생활감 소품(GTA 같은 게임 배가 진짜처럼 보이는 이유: 구석구석 채워진 소품) ─────────────
def tread_image():
    """고무 매트 다이아몬드 무늬"""

    def paint(x, y):
        u, w = (x + y) % 16, (x - y) % 16
        bump = u < 3 or w < 3
        return (0.07, 0.075, 0.08) if bump else (0.13, 0.135, 0.14)

    return pattern_image("tread", 128, 128, paint)


def rubber_mat(name, size, center, parent=None):
    m = MAT.get("tread") or material("고무매트", 0x222222, rough=0.9, image=tread_image())
    MAT["tread"] = m
    return box(name, (size[0], 0.025, size[1]), center, m, parent, bevel=0.01)


def tewak(name, center, parent=None):
    """해녀 테왁(주황 부표) + 아래 매단 망사리(그물 자루)"""
    g = group(name, parent)
    x, h, z = center
    sphere(name + "_부표", 0.2, (x, h + 0.2, z), MAT["orange"], g)
    net = sphere(name + "_망사리", 0.22, (x, h + 0.12, z + 0.32), MAT["rope"], g)
    net.scale = (1.0, 1.0, 0.7)
    wf = net.modifiers.new("그물", "WIREFRAME")
    wf.thickness = 0.01
    return g


def rope_coil(name, center, r0=0.12, r1=0.32, parent=None):
    """갑판에 똬리 튼 밧줄"""
    x, h, z = center
    pts = []
    turns = 5
    steps = turns * 28
    for i in range(steps + 1):
        t = i / steps
        a = t * turns * 2 * math.pi
        r = r0 + (r1 - r0) * t
        pts.append((x + r * math.cos(a), h + 0.022 + 0.004 * math.sin(a * 3), z + r * math.sin(a)))
    return tube(name, pts, 0.02, MAT["rope"], parent)


def hull_text(name, text, x, h, z_out, side, size=0.32, parent=None):
    """선체 등록번호 글자(옆면에 붙임)"""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = text
    cu.size = size
    cu.extrude = 0.004
    cu.align_x = "CENTER"
    ob = link(bpy.data.objects.new(name, cu), parent)
    ob.data.materials.append(MAT["navy"])
    ob.location = V(x, h, side * z_out)
    ob.rotation_euler = (math.radians(90), 0, 0) if side > 0 else (math.radians(90), 0, math.radians(180))
    return ob


# ── 1. 해녀작업지원선 ────────────────────────────────────────────────
def haenyeo_support():
    root = group("haenyeo_support")
    hull_ob, q = hull("haenyeo_support", "선체", (0.06, 0.2), "nonskid", parent=root)
    deck = lambda x: deck_at(q, x)

    # 조타실: 둥근 모서리 덩어리에 창을 파내고 유리를 끼움
    yb = deck(0.4)
    house = group("조타실", root, shell=1)
    body = profile_solid("조타실_벽", [(-1.2, 0), (2.0, 0), (2.0, 0.95), (1.45, 2.0), (-1.2, 2.0)], 2.9, yb, MAT["white"], house, bevel=0.06, shell=1)
    cutters = []
    glass_parts = []
    for i, x in enumerate((-0.75, 0.05, 0.85)):  # 옆 창 3칸
        for side in (1, -1):
            cutters.append(box(f"칼_옆{i}{side}", (0.7, 0.72, 0.2), (x, yb + 1.45, side * 1.5), None))
            glass_parts.append(box(f"유리_옆{i}{side}", (0.7, 0.72, 0.02), (x, yb + 1.45, side * 1.415), MAT["glass"], house, shell=1))
    # 앞 유리: 비스듬한 면을 따라 2칸
    ang = math.atan2(0.55, 1.05)  # 앞면 기울기
    mid = (1.725, yb + 1.475)
    nrm = (math.cos(ang), math.sin(ang))
    for j, z in enumerate((-0.68, 0.68)):
        c = box(f"칼_앞{j}", (0.2, 0.78, 1.22), (mid[0] + nrm[0] * 0.06, mid[1] + nrm[1] * 0.06, z), None, rot=(0, -ang, 0))
        cutters.append(c)
        glass_parts.append(box(f"유리_앞{j}", (0.02, 0.78, 1.22), (mid[0] - nrm[0] * 0.035, mid[1] - nrm[1] * 0.035, z), MAT["glass"], house, rot=(0, -ang, 0), shell=1))
    for j, z in enumerate((-0.68, 0.68)):  # 뒤 창
        cutters.append(box(f"칼_뒤{j}", (0.2, 0.6, 1.1), (-1.25, yb + 1.5, z), None))
        glass_parts.append(box(f"유리_뒤{j}", (0.02, 0.6, 1.1), (-1.165, yb + 1.5, z), MAT["glass"], house, shell=1))
    cut_windows(body, cutters)
    # 지붕: 앞뒤로 살짝 튀어나온 둥근 판 + 태양광 + 레이더 + 마스트
    box("조타실_지붕", (3.7, 0.12, 3.2), (0.35, yb + 2.06, 0), MAT["white"], house, bevel=0.04, shell=1)
    box("태양광", (2.7, 0.04, 2.5), (0.2, yb + 2.14, 0), MAT["solar"], root, bevel=0.01)
    sphere("레이더", 0.28, (0.9, yb + 2.12, 0), MAT["white"], root, hemi=True)
    cylinder("마스트", 0.04, 1.3, (-0.3, yb + 2.75, 0), MAT["steel"], "h", root)
    sphere("마스트등", 0.07, (-0.3, yb + 3.43, 0), MAT["white_light"], root)
    cylinder("안테나", 0.012, 1.4, (-0.1, yb + 2.85, 0.4), MAT["frame"], "h", root, verts=8)
    sphere("우현등", 0.06, (1.9, yb + 1.0, 1.47), MAT["green_light"], root)
    sphere("좌현등", 0.06, (1.9, yb + 1.0, -1.47), MAT["red_light"], root)
    torus("구명튜브", 0.3, 0.08, (-1.27, yb + 1.0, 0), MAT["orange"], "x", root)

    # 뒤 갑판 그늘막: 굽은 관 틀 + 천
    for x in (-1.6, -4.8):
        tube(f"그늘막틀_{x}", [(x, deck(x), -1.55), (x, yb + 1.95, -1.55), (x, yb + 2.02, -1.2), (x, yb + 2.02, 1.2), (x, yb + 1.95, 1.55), (x, deck(x), 1.55)], 0.04, MAT["steel"], root)
    box("그늘막_천", (3.8, 0.05, 3.5), (-3.2, yb + 2.07, 0), MAT["canvas"], root, bevel=0.02)
    for side in (1, -1):
        box(f"의자_{side}", (2.6, 0.12, 0.5), (-3.2, deck(-3.2) + 0.42, side * 1.35), MAT["cushion"], root, bevel=0.04)
        box(f"의자받침_{side}", (2.5, 0.36, 0.45), (-3.2, deck(-3.2) + 0.18, side * 1.35), MAT["white"], root, bevel=0.03)

    # 승하선 발판 + 사다리 + 손잡이
    plat = group("승하선 발판", root, label="승하선 발판")
    box("발판", (1.0, 0.1, 3.3), (-6.45, 0.34, 0), MAT["teak"], plat, bevel=0.02)
    for side in (1, -1):
        cylinder(f"발판받침_{side}", 0.05, 0.4, (-6.2, 0.15, side * 1.2), MAT["steel"], "h", plat)
    for z in (-0.38, 0.38):
        tube(f"사다리_{z}", [(-6.85, 0.42, z), (-7.15, -1.1, z)], 0.025, MAT["yellow"], plat)
    for i in range(1, 5):
        t = i / 5
        tube(f"사다리발판{i}", [(-6.85 - 0.3 * t, 0.42 - 1.52 * t, -0.38), (-6.85 - 0.3 * t, 0.42 - 1.52 * t, 0.38)], 0.02, MAT["yellow"], plat)
    for z in (-1.45, 1.45):
        tube(f"손잡이_{z}", [(-6.9, 0.4, z), (-6.9, 1.35, z), (-6.75, 1.5, z), (-6.05, deck(-6) + 0.8, z)], 0.025, MAT["steel"], plat)

    # 뱃머리 난간, 방현 공, 계선주
    tip = q["length"] / 2 - 0.35
    xs = [2.2 + (tip - 0.4 - 2.2) * i / 5 for i in range(6)]
    star = [(x, max(0.05, gunwale(q, x) - 0.12)) for x in xs]
    path = star + [(tip, 0.0)] + [(x, -z) for x, z in reversed(star)]
    railing("뱃머리난간", path, deck, 0.85, root)
    for x in (-2, 0.5, 3):
        for side in (1, -1):
            fender(f"방현공_{x}_{side}", x, deck(x) - 0.45, side * (gunwale(q, x) + 0.14), root)
    for x in (-5.2, -0.5, 3.9):
        for side in (1, -1):
            cleat(f"계선주_{x}_{side}", x, deck(x), side * (gunwale(q, x) - 0.2), root)

    # 생활감 소품
    for i, (x, z) in enumerate(((-4.4, -0.55), (-4.4, 0.25), (-2.2, 0.05))):
        tewak(f"테왁{i}", (x, deck(x), z), root)
    rubber_mat("매트_뒤", (3.6, 1.6), (-3.2, deck(-3.2) + 0.015, 0), root)
    rope_coil("밧줄_앞", (4.3, deck(4.3), 0.0), parent=root)
    rope_coil("밧줄_뒤", (-5.6, deck(-5.6), 0.9), parent=root)
    # 조타실 뒷문 + 손잡이 + 소화기
    box("뒷문", (0.04, 1.75, 0.8), (-1.22, yb + 0.9, -0.95), MAT["white"], house, bevel=0.02, shell=1)
    box("뒷문_테두리", (0.03, 1.8, 0.86), (-1.215, yb + 0.92, -0.95), MAT["frame"], house, shell=1)
    cylinder("문손잡이", 0.02, 0.18, (-1.27, yb + 0.95, -0.7), MAT["steel"], "h", house, shell=1)
    cylinder("소화기", 0.08, 0.45, (-1.33, yb + 0.25, 0.55), MAT["extinguisher"], "h", root)
    # 앞 유리 와이퍼
    for z in (-0.68, 0.68):
        tube(f"와이퍼_{z}", [(1.99, yb + 1.0, z - 0.3), (1.64, yb + 1.68, z + 0.15)], 0.012, MAT["frame"], root)
    # 지붕 손잡이 난간 · 사다리 · 탐조등 · 경적
    for side in (1, -1):
        tube(f"지붕손잡이_{side}", [(-1.4, yb + 2.12, side * 1.5), (-1.4, yb + 2.4, side * 1.5), (1.8, yb + 2.4, side * 1.5), (1.8, yb + 2.12, side * 1.5)], 0.02, MAT["steel"], root)
    for z in (0.95, 1.35):
        tube(f"지붕사다리_{z}", [(-1.26, deck(-1.3), z), (-1.26, yb + 2.1, z)], 0.02, MAT["steel"], root)
    for i in range(1, 6):
        tube(f"사다리칸{i}", [(-1.27, yb + i * 0.36, 0.95), (-1.27, yb + i * 0.36, 1.35)], 0.015, MAT["steel"], root)
    sl = group("탐조등", root)
    cylinder("탐조등_몸", 0.12, 0.25, (1.6, yb + 2.32, -0.6), MAT["white"], "x", sl)
    cylinder("탐조등_유리", 0.1, 0.02, (1.73, yb + 2.32, -0.6), MAT["lamp"], "x", sl)
    cylinder("탐조등_받침", 0.03, 0.15, (1.6, yb + 2.17, -0.6), MAT["steel"], "h", sl)
    cylinder("경적", 0.06, 0.3, (1.5, yb + 2.2, 0.7), MAT["steel"], "x", root)
    # 선체 등록번호
    for side in (1, -1):
        hull_text(f"번호_{side}", "JEJU 01", 1.9, deck(1.9) - 0.6, gunwale(q, 1.9) + 0.03, side, parent=root)  # 방현 공(x=0.5, 3) 사이

    # 안쪽: 배터리 · 모터 · 쉼터 · 조타석 · 수조
    bat = group("배터리 팩", root, interior=1, label="배터리 팩")
    for i in range(4):
        box(f"배터리모듈{i}", (0.55, 0.42, 1.4), (-0.3 + i * 0.6, -0.08, 0), MAT["battery"], bat, bevel=0.03, interior=1)
    mot = group("전기 추진 모터", root, interior=1, label="전기 추진 모터")
    cylinder("모터몸", 0.3, 0.9, (-3.6, -0.1, 0), MAT["motor"], "x", mot, interior=1)
    for i in range(6):
        cylinder(f"방열핀{i}", 0.33, 0.03, (-3.95 + i * 0.14, -0.1, 0), MAT["motor"], "x", mot, interior=1)
    tube("축", [(-4.05, -0.18, 0), (-5.55, -0.78, 0)], 0.04, MAT["steel"], root)
    propeller("프로펠러", (-5.65, -0.8, 0), 0.34, root)
    box("방향타", (0.5, 0.6, 0.05), (-5.98, -0.55, 0), MAT["steel"], root, bevel=0.015)
    # 정밀 부품: 앞갑판 해치, 조타실 양옆 환기구
    hatch("앞해치", 3.3, deck(3.3), 0, 0.7, 0.7, root)
    for s in (1, -1):
        vent(f"환기구_{s}", -0.6, yb + 0.45, s * 1.45, s, house)
    rest = group("온열 쉼터", root, interior=1, label="온열 쉼터")
    box("쉼터의자", (2.0, 0.42, 0.55), (-0.1, yb + 0.22, -1.05), MAT["seat"], rest, bevel=0.04, interior=1)
    box("온열기", (0.5, 0.6, 0.22), (-0.9, yb + 0.3, 1.15), MAT["heater"], rest, bevel=0.03, interior=1)
    helm = group("조타석", root, interior=1, label="조타석")
    box("조타대", (0.55, 0.95, 1.1), (1.55, yb + 0.48, 0.55), MAT["seat"], helm, bevel=0.04, interior=1)
    torus("타륜", 0.2, 0.025, (1.3, yb + 1.05, 0.55), MAT["frame"], "x", helm, interior=1)
    box("화면", (0.05, 0.3, 0.45), (1.75, yb + 1.1, 0.55), MAT["glass"], helm, interior=1)
    tank = group("어획물 수조", root, interior=1, label="어획물 수조")
    box("수조", (1.4, 0.6, 1.3), (-3.0, deck(-3) - 0.4, 0), MAT["water"], tank, bevel=0.03, interior=1)
    return root


def seat(name, x, h, z, mat, parent, facing=1, **props):
    """의자 하나: 앉는 판 + 등받이(facing=+1 이면 앞(+x)을 봄)"""
    g = group(name, parent, **props)
    box(name + "_판", (0.5, 0.12, 0.5), (x, h + 0.45, z), mat, g, bevel=0.04, **props)
    box(name + "_등", (0.1, 0.6, 0.5), (x - facing * 0.22, h + 0.78, z), mat, g, bevel=0.04, **props)
    box(name + "_다리", (0.3, 0.4, 0.3), (x, h + 0.2, z), MAT["frame"], g, **props)
    return g


# ── 정밀 부품(프라모델처럼 작게 · 많이. 같은 묶음끼리 merge_parts 가 합쳐 가볍게 유지) ──
def hatch(name, x, h, z, w, l, parent):
    """갑판 해치: 테두리 틀 + 뚜껑 + 뒤쪽 경첩 둘 + 앞쪽 손잡이"""
    g = group(name, parent)
    box(name + "_틀", (l + 0.08, 0.06, w + 0.08), (x, h + 0.03, z), MAT["frame"], g, bevel=0.015)
    box(name + "_뚜껑", (l, 0.05, w), (x, h + 0.075, z), MAT["white"], g, bevel=0.012)
    for dz in (-w * 0.3, w * 0.3):
        cylinder(f"{name}_경첩{dz:+.2f}", 0.018, 0.09, (x - l / 2 - 0.01, h + 0.075, z + dz), MAT["steel"], "z", g, verts=10)
    hx = x + l * 0.32
    tube(name + "_손잡이", [(hx, h + 0.1, z - 0.08), (hx, h + 0.14, z - 0.05), (hx, h + 0.14, z + 0.05), (hx, h + 0.1, z + 0.08)], 0.008, MAT["steel"], g)
    return g


def vent(name, x, h, z, side, parent, w=0.42, hgt=0.26):
    """벽 환기구: 바탕판 + 비스듬한 루버 날개 4장(side = 벽이 바라보는 쪽 +1 우현 / -1 좌현)"""
    g = group(name, parent, shell=1)
    box(name + "_판", (w, hgt, 0.02), (x, h, z + side * 0.01), MAT["frame"], g, bevel=0.005, shell=1)
    for i in range(4):
        y = h - hgt / 2 + hgt * (i + 0.5) / 4
        box(f"{name}_날{i}", (w * 0.9, 0.012, 0.04), (x, y, z + side * 0.035), MAT["grey"], g, rot=(math.radians(side * 35), 0, 0), shell=1)
    return g


# ── 2. 해상 부유 쉼터 ────────────────────────────────────────────────
def floating_shelter():
    root = group("floating_shelter")
    top = 0.96
    port = group("부력통", root, label="부력통 (공기실)")
    hull("floating_shelter", "부력통_좌", (0.06, 0.2), "nonskid", offset_z=-2.3, parent=port, strakes=False)  # 둥근 부력통이라 띠 없음
    hull("floating_shelter", "부력통_우", (0.06, 0.2), "nonskid", offset_z=2.3, parent=root, strakes=False)
    for x in (-3, 0, 3):
        box(f"가로보_{x}", (0.25, 0.22, 5.4), (x, 0.66, 0), MAT["grey"], root, bevel=0.02, shell=1)
    box("갑판", (8.3, 0.2, 6.0), (0, top - 0.1, 0), MAT["teak"], root, bevel=0.03, uv_scale=(8, 6), shell=1)

    # 쉼터 집: 벽 · 창 · 문 · 박공지붕(양쪽 태양광)
    house = group("쉼터집", root, shell=1)
    body = box("쉼터_벽", (4.6, 2.3, 3.8), (-0.5, top + 1.15, 0), MAT["white"], house, bevel=0.06, shell=1)
    panes = []
    for x in (-2.0, -0.8, 0.4):
        for s in (1, -1):
            panes.append(((x, top + 1.45, s * 1.95), (0.9, 0.8, 0.2), (x, top + 1.45, s * 1.865), None))
    for z in (-1.15, 1.15):
        panes.append(((1.85, top + 1.45, z), (0.2, 0.8, 0.8), (1.815, top + 1.45, z), None))
    for z in (-0.9, 0.9):
        panes.append(((-2.85, top + 1.45, z), (0.2, 0.8, 1.1), (-2.815, top + 1.45, z), None))
    windows_in(body, panes, house)
    box("문", (0.04, 1.85, 0.85), (1.82, top + 0.95, 0), MAT["navy"], house, bevel=0.02, shell=1)
    cylinder("문손잡이", 0.02, 0.18, (1.86, top + 0.95, 0.3), MAT["steel"], "h", house, shell=1)
    prism_x("지붕", [(-2.2, top + 2.3), (2.2, top + 2.3), (0, top + 3.25)], -3.0, 2.0, MAT["white"], house, shell=1)
    a = math.atan2(0.95, 2.2)
    for s in (1, -1):
        box(f"지붕태양광_{s}", (4.6, 0.04, 2.1), (-0.5, top + 2.78 + math.cos(a) * 0.03, s * (1.1 + math.sin(a) * 0.03)), MAT["solar"], root, rot=(s * a, 0, 0))
    railing("둘레난간", rect_path(-4.0, 4.0, -2.9, 2.9), lambda x: top, 0.9, root)

    # 조업 알림등 · 깃발, 사다리, 구명튜브, 계류줄 · 부표, 테왁
    mast = group("조업 알림등", root, label="조업 알림등")
    cylinder("알림기둥", 0.05, 3.2, (3.6, top + 1.6, 2.5), MAT["steel"], "h", mast)
    sphere("알림등", 0.2, (3.6, top + 3.32, 2.5), material("알림등_빛", 0xF97316, emit=2.5), mast)
    box("깃발", (0.7, 0.45, 0.01), (3.97, top + 2.85, 2.5), MAT["orange"], mast)
    for x in (2.6, 3.0):
        tube(f"사다리_{x}", [(x, top, 3.0), (x, -0.9, 3.25)], 0.025, MAT["yellow"], root)
    for i in range(1, 5):
        t = i / 5
        h = top - (top + 0.9) * t
        tube(f"사다리칸{i}", [(2.6, h, 3.0 + 0.25 * t), (3.0, h, 3.0 + 0.25 * t)], 0.02, MAT["yellow"], root)
    torus("구명튜브", 0.3, 0.08, (-3.0, top + 0.55, 2.97), MAT["orange"], "z", root)
    for s in (1, -1):
        cleat(f"계선주_{s}", 3.9, top, s * 2.6, root)
        tube(f"계류줄_{s}", [(3.95, top + 0.1, s * 2.6), (5.2, 0.5, s * 2.9), (7.0, 0.0, s * 3.3)], 0.025, MAT["rope"], root)
        sphere(f"계류부표_{s}", 0.28, (7.2, 0.05, s * 3.35), MAT["orange"], root)
    for i, (x, z) in enumerate(((2.9, 1.9), (2.3, 1.5))):
        tewak(f"테왁{i}", (x, top, z), root)
    rubber_mat("매트", (1.4, 1.2), (2.6, top + 0.015, 0), root)

    # 안쪽
    rest = group("휴게실", root, interior=1, label="휴게실")
    for z in (-1.45, 1.45):
        box(f"벤치_{z}", (3.2, 0.45, 0.55), (-0.7, top + 0.23, z), MAT["seat"], rest, bevel=0.04, interior=1)
        box(f"벤치쿠션_{z}", (3.1, 0.08, 0.5), (-0.7, top + 0.5, z), MAT["cushion"], rest, bevel=0.03, interior=1)
    box("탁자", (1.2, 0.05, 0.8), (-0.7, top + 0.72, 0), MAT["teak"], rest, bevel=0.01, interior=1)
    cylinder("탁자다리", 0.05, 0.7, (-0.7, top + 0.35, 0), MAT["steel"], "h", rest, interior=1)
    kit = group("구급함", root, interior=1, label="구급함")
    box("구급함_몸", (0.18, 0.4, 0.5), (-2.68, top + 1.5, -1.0), material("구급_빨강", 0xDC2626, rough=0.4), kit, bevel=0.02, interior=1)
    box("구급함_십자1", (0.02, 0.24, 0.07), (-2.585, top + 1.5, -1.0), MAT["white"], kit, interior=1)
    box("구급함_십자2", (0.02, 0.07, 0.24), (-2.585, top + 1.5, -1.0), MAT["white"], kit, interior=1)
    bat = group("태양광 배터리", root, interior=1, label="태양광 배터리")
    for i in range(3):
        box(f"배터리{i}", (0.7, 0.32, 0.6), (-0.8 + i * 0.8, 0.12, 2.3), MAT["battery"], bat, bevel=0.03, interior=1)
    # 정밀 부품: 부력통 점검 해치, 쉼터 양옆 환기구
    hatch("점검해치", 2.6, top, -1.6, 0.7, 0.8, root)
    for s in (1, -1):
        vent(f"환기구_{s}", 1.0, top + 0.5, s * 1.9, s, house)
    return root


# ── 3. 부유물 수거 무인선 ────────────────────────────────────────────
def debris_drone():
    root = group("debris_drone")
    q = full(HULLS["debris_drone"])
    for s in (1, -1):
        hull("debris_drone", f"선체_{s}", (0.06, 0.22), "nonskid", offset_z=s * 1.85, parent=root, paints=("antifoul", "yellow", "white"))
        tank_x(f"추진포드_{s}", 1.2, 0.18, (-4.2, -0.55, s * 1.85), MAT["grey"], "x", root)
        propeller(f"프로펠러_{s}", (-4.9, -0.55, s * 1.85), 0.25, root)
        hull_text(f"번호_{s}", "JEJU CLEAN 01", 0.6, 0.5, 1.85 + gunwale(q, 0.6) + 0.03, s, size=0.26, parent=root)
    dy = 1.26
    box("가로갑판", (6.4, 0.32, 5.0), (-1.4, dy - 0.16, 0), MAT["nonskid"], root, bevel=0.03, shell=1)

    # 컨베이어: 선체 사이 물에서 갑판으로 비스듬히(돌기 달린 벨트 + 양 끝 롤러)
    belt = group("수거 컨베이어", root, label="수거 컨베이어")
    belt.location = V(3.0, 0.5, 0)
    belt.rotation_euler = (0, 0.36, 0)
    for z in (-1.0, 1.0):
        box(f"옆판_{z}", (4.4, 0.4, 0.08), (0, 0.12, z), MAT["yellow"], belt, bevel=0.02)
    box("벨트", (4.4, 0.05, 1.9), (0, 0, 0), MAT["rubber"], belt)
    for i in range(11):
        box(f"돌기{i}", (0.05, 0.1, 1.85), (-2.1 + i * 0.42, 0.07, 0), MAT["steel"], belt)
    for x in (-2.2, 2.2):
        cylinder(f"롤러_{x}", 0.1, 2.0, (x, 0, 0), MAT["steel"], "z", belt)

    # 쓰레기를 컨베이어로 모으는 V자 펜스(물에 뜬 노란 관) + 떠 있는 쓰레기
    for s in (1, -1):
        tube(f"펜스_{s}", [(4.8, 0.05, s * 1.2), (7.0, 0.05, s * 2.6), (9.0, 0.05, s * 3.6)], 0.14, MAT["yellow"], root)
        for i in range(3):
            sphere(f"펜스부표_{s}{i}", 0.17, (5.6 + i * 1.2, 0.08, s * (1.6 + i * 0.75)), MAT["orange"], root)
    for i, (x, z, rz) in enumerate(((6.2, 0.4, 20), (6.8, -0.5, 70), (7.4, 0.9, 130), (5.8, -0.9, 160))):
        b = cylinder(f"페트병{i}", 0.045, 0.26, (x, 0.03, z), MAT["bottle_blue"], "x", root, verts=12)
        b.rotation_euler = (0, math.radians(90), math.radians(rz))
    box("스티로폼", (0.35, 0.12, 0.25), (6.5, 0.04, 1.3), MAT["bottle_white"], root, bevel=0.03)

    # 수거함: 그물 벽(물은 빠지고 쓰레기만 남음)
    bin_g = group("수거함", root, label="수거함")
    box("수거함_바닥", (2.6, 0.08, 3.0), (-0.9, dy + 0.04, 0), MAT["orange"], bin_g)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.z > 0.9], context="FACES")
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=7, use_grid_fill=True)
    bmesh.ops.scale(bm, vec=(2.6, 3.0, 1.1), verts=bm.verts)
    cage = mesh_from_bm("수거함_그물", bm, MAT["orange"], bin_g)
    cage.location = V(-0.9, dy + 0.55, 0)
    wf = cage.modifiers.new("그물", "WIREFRAME")
    wf.thickness = 0.03
    for i, (x, z) in enumerate(((-1.4, 0.6), (-0.6, -0.7), (-0.9, 0.2))):
        box(f"모인쓰레기{i}", (0.3, 0.2, 0.25), (x, dy + 0.2, z), MAT["bottle_white"] if i % 2 else MAT["bottle_blue"], bin_g, bevel=0.04)

    # 태양광 지붕 · 수소 탱크 · 자율운항 센서
    for x in (-2.6, -4.6):
        for s in (1, -1):
            tube(f"지붕기둥_{x}_{s}", [(x, dy, s * 2.0), (x, dy + 1.65, s * 2.0)], 0.04, MAT["steel"], root)
    box("태양광지붕", (2.4, 0.05, 4.4), (-3.6, dy + 1.7, 0), MAT["solar"], root, bevel=0.01)
    tanks = group("수소 탱크", root, label="수소 탱크")
    for x in (-3.2, -4.0):
        tank_x(f"수소탱크_{x}", 3.2, 0.3, (x, dy + 0.38, 0), MAT["white"], "z", tanks)
        cylinder(f"수소띠_{x}", 0.305, 0.12, (x, dy + 0.38, 0), MAT["hydrogen"], "z", tanks)
    sensor = group("자율운항 센서", root, label="자율운항 센서")
    cylinder("센서기둥", 0.05, 2.2, (0.9, dy + 1.1, 0), MAT["steel"], "h", sensor)
    cylinder("라이다", 0.17, 0.2, (0.9, dy + 2.3, 0), MAT["rubber"], "h", sensor)
    sphere("위성돔", 0.2, (0.9, dy + 1.7, 0.0), MAT["white"], sensor)
    box("카메라", (0.28, 0.18, 0.32), (1.12, dy + 1.4, 0), MAT["rubber"], sensor, bevel=0.03)
    for z in (-0.25, 0.25):
        cylinder(f"GPS_{z}", 0.05, 0.12, (0.75, dy + 2.05, z), MAT["white"], "h", sensor)
    sphere("마스트등", 0.06, (0.9, dy + 2.45, 0), MAT["white_light"], root)

    # 안쪽
    box("수소 연료전지", (1.6, 0.42, 0.7), (-2.0, 0.25, 1.85), MAT["fuelcell"], root, bevel=0.03, interior=1, label="수소 연료전지")
    box("배터리", (1.6, 0.4, 0.7), (-2.0, 0.25, -1.85), MAT["battery"], root, bevel=0.03, interior=1, label="배터리")
    return root


# ── 4. 해상풍력 인력이송선 (수중익 쌍동선) ───────────────────────────
def wind_ctv():
    root = group("wind_ctv")
    q = full(HULLS["wind_ctv"])
    lift = 0.9
    for s in (1, -1):
        hull("wind_ctv", f"선체_{s}", (0.06, 0.3), "tread_plate", offset_z=s * 2.35, lift=lift, parent=root, paints=("hull_dark", "yellow", "white"))
        hull_text(f"번호_{s}", "JEJU WIND 01", -2.0, lift + 0.55, 2.35 + gunwale(q, -2.0) + 0.04, s, size=0.38, parent=root)
        tank_x(f"추진포드_{s}", 1.4, 0.2, (-6.9, -0.75, s * 2.35), MAT["grey"], "x", root)
        propeller(f"프로펠러_{s}", (-7.75, -0.75, s * 2.35), 0.35, root)
    Y = lift + 1.7
    box("가로갑판", (16.5, 0.5, 7.2), (-1.2, Y - 0.25, 0), MAT["white"], root, bevel=0.05, shell=1)
    box("앞갑판", (1.6, 0.3, 4.6), (7.8, Y - 0.15, 0), MAT["tread_plate"], root, bevel=0.03, shell=1)

    # 객실(아래) + 조타실(위): 둥근 모서리, 파낸 창
    house = group("객실", root, shell=1)
    cabin = profile_solid("객실_벽", [(-3.5, 0), (5.5, 0), (5.5, 0.9), (4.2, 2.5), (-3.5, 2.5)], 6.6, Y, MAT["white"], house, bevel=0.08, shell=1)
    panes = []
    for x in (-2.6, -1.4, -0.2, 1.0, 2.2, 3.4):
        for s in (1, -1):
            panes.append(((x, Y + 1.6, s * 3.35), (0.95, 0.95, 0.2), (x, Y + 1.6, s * 3.265), None))
    ang = math.atan2(1.3, 1.6)
    n = (math.cos(ang), math.sin(ang))
    mid = (4.85, Y + 1.7)
    for z in (-2.1, 0.0, 2.1):
        panes.append(((mid[0] + n[0] * 0.06, mid[1] + n[1] * 0.06, z), (0.2, 1.3, 1.9), (mid[0] - n[0] * 0.035, mid[1] - n[1] * 0.035, z), (0, -ang, 0)))
    for z in (-2.0, 2.0):
        panes.append(((-3.55, Y + 1.6, z), (0.2, 0.8, 1.2), (-3.515, Y + 1.6, z), None))
    windows_in(cabin, panes, house)
    box("뒷문", (0.04, 1.9, 0.9), (-3.52, Y + 0.97, 0), MAT["frame"], house, shell=1)
    wh = profile_solid("조타실_벽", [(0.2, 0), (3.6, 0), (3.6, 0.5), (3.0, 1.6), (0.2, 1.6)], 3.8, Y + 2.5, MAT["white"], house, bevel=0.06, shell=1)
    panes = []
    a2 = math.atan2(0.6, 1.1)
    n2 = (math.cos(a2), math.sin(a2))
    mid2 = (3.3, Y + 2.5 + 1.05)
    for z in (-0.9, 0.9):
        panes.append(((mid2[0] + n2[0] * 0.06, mid2[1] + n2[1] * 0.06, z), (0.2, 0.8, 1.6), (mid2[0] - n2[0] * 0.035, mid2[1] - n2[1] * 0.035, z), (0, -a2, 0)))
    for x in (0.9, 2.2):
        for s in (1, -1):
            panes.append(((x, Y + 3.55, s * 1.95), (1.0, 0.7, 0.2), (x, Y + 3.55, s * 1.915), None))
    windows_in(wh, panes, house)
    box("조타실_지붕", (3.9, 0.1, 4.2), (1.8, Y + 4.15, 0), MAT["yellow"], house, bevel=0.03, shell=1)
    railing("지붕난간", rect_path(-3.3, 0.0, -3.1, 3.1, 1.1), lambda x: Y + 2.5, 0.9, root)
    cylinder("마스트", 0.05, 1.5, (1.0, Y + 4.95, 0), MAT["steel"], "h", root)
    box("레이더", (1.8, 0.08, 0.18), (1.0, Y + 5.2, 0), MAT["rubber"], root, bevel=0.02)
    cylinder("레이더받침", 0.12, 0.2, (1.0, Y + 5.05, 0), MAT["white"], "h", root)
    sphere("마스트등", 0.07, (1.0, Y + 5.75, 0), MAT["white_light"], root)
    for s in (1, -1):
        sl = group(f"탐조등_{s}", root)
        cylinder("탐조등몸", 0.12, 0.25, (3.6, Y + 4.35, s * 1.5), MAT["white"], "x", sl)
        cylinder("탐조등유리", 0.1, 0.02, (3.73, Y + 4.35, s * 1.5), MAT["lamp"], "x", sl)
        sphere(f"현등_{s}", 0.07, (5.3, Y + 1.0, s * 3.32), MAT["green_light"] if s > 0 else MAT["red_light"], root)
        cylinder(f"안테나_{s}", 0.015, 1.6, (0.5, Y + 5.0, s * 1.2), MAT["frame"], "h", root, verts=8)

    # 뱃머리 접안 범퍼(풍력 발전기 기둥에 밀착) + 승선 문 난간
    bumper = group("접안 범퍼", root, label="접안 범퍼")
    box("범퍼", (1.1, 1.8, 5.4), (8.6, Y - 0.2, 0), MAT["rubber"], bumper, bevel=0.25)
    for i in range(4):
        box(f"범퍼홈{i}", (1.12, 0.06, 5.2), (8.6, Y - 0.85 + i * 0.42, 0), material("고무홈", 0x15181C, rough=0.8), bumper)
    for s in (1, -1):
        railing(f"승선문난간_{s}", [(6.6, s * 2.0), (7.6, s * 2.0), (8.3, s * 1.4)], lambda x: Y, 1.0, root)
    railing("뒤갑판난간", [(-3.6, 3.5), (-5.5, 3.5), (-7.5, 3.5), (-9.4, 3.5), (-9.4, 1.2), (-9.4, -1.2), (-9.4, -3.5), (-7.5, -3.5), (-5.5, -3.5), (-3.6, -3.5)], lambda x: Y, 1.0, root)

    # 뒤 갑판: 수소 탱크 받침대, 구명뗏목 통, 짐 상자, 계선주
    tanks = group("수소 탱크", root, label="수소 탱크")
    box("탱크받침", (2.8, 0.12, 3.0), (-6.5, Y + 0.06, 0), MAT["grey"], tanks, bevel=0.02)
    for x in (-5.6, -6.5, -7.4):
        tank_x(f"수소탱크_{x}", 2.8, 0.32, (x, Y + 0.45, 0), MAT["white"], "z", tanks)
        cylinder(f"수소띠_{x}", 0.325, 0.12, (x, Y + 0.45, 0), MAT["hydrogen"], "z", tanks)
    for s in (1, -1):
        box(f"뗏목받침_{s}", (1.2, 0.2, 0.7), (-8.6, Y + 0.1, s * 2.6), MAT["grey"], root, bevel=0.02)
        tank_x(f"구명뗏목_{s}", 1.1, 0.3, (-8.6, Y + 0.45, s * 2.6), MAT["liferaft"], "x", root)
        cleat(f"계선주_{s}", -9.0, Y, s * 3.2, root)
    box("짐상자", (1.0, 0.7, 0.8), (-4.4, Y + 0.35, -2.4), MAT["orange"], root, bevel=0.04)
    rubber_mat("매트", (5.0, 6.0), (-6.3, Y + 0.015, 0), root)

    # 수중익(물속 날개) + 받침
    foils = group("수중익", root, label="수중익")
    for x in (6.0, -6.5):
        box(f"날개_{x}", (1.1, 0.12, 7.6), (x, -0.75, 0), MAT["frame"], foils, bevel=0.05)
        for s in (1, -1):
            box(f"받침_{x}_{s}", (0.4, 0.85, 0.12), (x, -0.33, s * 2.35), MAT["frame"], foils, bevel=0.03)

    # 안쪽
    seats = group("승객석", root, interior=1, label="승객석")
    for i, x in enumerate((-2.6, -1.6, -0.6, 0.4, 1.4)):
        for z in (-2.3, -1.6, 1.6, 2.3):
            seat(f"좌석{i}_{z}", x, Y, z, MAT["seat"], seats, interior=1)
    helm = group("조타실", root, interior=1, label="조타실")
    box("조타대", (0.7, 0.9, 2.8), (3.0, Y + 2.95, 0), MAT["seat"], helm, bevel=0.05, interior=1)
    for z in (-0.6, 0.6):
        seat(f"조타의자_{z}", 2.0, Y + 2.5, z, MAT["motor"], helm, interior=1)
        box(f"화면_{z}", (0.05, 0.35, 0.55), (3.2, Y + 3.6, z), MAT["glass"], helm, interior=1)
    for s in (1, -1):
        box(f"연료전지_{s}", (3.0, 0.6, 0.9), (-4.0, lift + 0.35, s * 2.35), MAT["fuelcell"], root, bevel=0.04, interior=1, **({"label": "수소 연료전지"} if s > 0 else {}))
        box(f"배터리_{s}", (3.0, 0.55, 0.9), (1.0, lift + 0.3, s * 2.35), MAT["battery"], root, bevel=0.04, interior=1, **({"label": "배터리"} if s > 0 else {}))
    # 정밀 부품: 앞갑판 해치 둘, 객실 양옆 환기구
    for s in (1, -1):
        hatch(f"앞해치_{s}", 7.7, Y, s * 1.2, 0.6, 0.6, root)
        vent(f"환기구_{s}", -3.0, Y + 0.6, s * 3.3, s, house)
    return root


# ── 5. 전기추진 레저선 ───────────────────────────────────────────────
def electric_yacht():
    root = group("electric_yacht")
    hull_ob, q = hull("electric_yacht", "선체", (0.04, 0.55), "teak", parent=root, paints=("hull_dark", "yacht_band", "white"))
    deck = lambda x: deck_at(q, x)
    yb = deck(-3.5)

    # 낮고 날렵한 선실 + 크게 두른 검은 유리 + 하드톱(태양광)
    house = group("선실", root, shell=1)
    profile_solid("선실_벽", [(-3.5, 0), (3.6, 0), (2.2, 0.85), (0.6, 1.2), (-3.2, 1.2), (-3.5, 1.0)], 3.5, yb, MAT["white"], house, bevel=0.08, shell=1)
    profile_solid("선실_유리", [(-3.0, 0.35), (3.05, 0.35), (2.18, 0.87), (0.62, 1.15), (-3.0, 1.15)], 3.58, yb, MAT["glass"], house, bevel=0.02, shell=1)
    box("하드톱", (4.4, 0.1, 3.5), (-3.9, yb + 1.27, 0), MAT["white"], house, bevel=0.04, shell=1)
    box("하드톱태양광", (3.6, 0.04, 3.0), (-3.9, yb + 1.34, 0), MAT["solar"], root, bevel=0.01)
    for s in (1, -1):
        tube(f"하드톱기둥_{s}", [(-5.8, deck(-5.8), s * 1.5), (-5.8, yb + 1.22, s * 1.5)], 0.045, MAT["steel"], root)

    # 뒤 칸(콕핏): U자 소파 + 쿠션 + 탁자
    base_y = deck(-5.4)
    box("소파받침_뒤", (0.6, 0.42, 3.0), (-6.3, base_y + 0.21, 0), MAT["white"], root, bevel=0.04)
    box("쿠션_뒤", (0.58, 0.12, 2.9), (-6.3, base_y + 0.48, 0), MAT["cushion"], root, bevel=0.05)
    box("등쿠션_뒤", (0.14, 0.4, 2.9), (-6.55, base_y + 0.72, 0), MAT["cushion"], root, bevel=0.05)
    for s in (1, -1):
        box(f"소파받침_{s}", (1.6, 0.42, 0.55), (-5.4, base_y + 0.21, s * 1.4), MAT["white"], root, bevel=0.04)
        box(f"쿠션_{s}", (1.55, 0.12, 0.53), (-5.4, base_y + 0.48, s * 1.4), MAT["cushion"], root, bevel=0.05)
    box("탁자", (0.9, 0.05, 0.7), (-5.2, base_y + 0.7, 0), MAT["teak"], root, bevel=0.01)
    cylinder("탁자다리", 0.05, 0.68, (-5.2, base_y + 0.35, 0), MAT["steel"], "h", root)

    # 수영 발판 · 사다리 · 손잡이, 앞 선베드, 뱃머리 난간 · 닻
    box("수영발판", (1.1, 0.1, 4.0), (-7.5, 0.35, 0), MAT["teak"], root, bevel=0.02, uv_scale=(1, 4))
    for z in (-0.25, 0.25):
        tube(f"수영사다리_{z}", [(-8.0, 0.4, z), (-8.05, -0.9, z)], 0.02, MAT["steel"], root)
    for i in range(1, 4):
        tube(f"수영사다리칸{i}", [(-8.02, 0.4 - i * 0.35, -0.25), (-8.02, 0.4 - i * 0.35, 0.25)], 0.015, MAT["steel"], root)
    for s in (1, -1):
        tube(f"선미손잡이_{s}", [(-7.0, deck(-7), s * 1.9), (-7.0, deck(-7) + 0.6, s * 1.9), (-6.4, deck(-6.4) + 0.6, s * 2.0)], 0.022, MAT["steel"], root)
    box("선베드", (2.2, 0.18, 1.9), (4.3, deck(4.3) + 0.1, 0), MAT["cushion"], root, bevel=0.06)
    for z in (-0.5, 0.5):
        box(f"베개_{z}", (0.35, 0.12, 0.6), (5.25, deck(5.25) + 0.25, z), MAT["fabric_navy"], root, bevel=0.05)
    tip = q["length"] / 2 - 0.35
    xs = [2.6 + (tip - 0.4 - 2.6) * i / 5 for i in range(6)]
    star = [(x, max(0.05, gunwale(q, x) - 0.12)) for x in xs]
    railing("뱃머리난간", star + [(tip, 0.0)] + [(x, -z) for x, z in reversed(star)], deck, 0.7, root)
    cylinder("닻롤러", 0.06, 0.25, (tip + 0.15, deck(tip) + 0.05, 0), MAT["steel"], "z", root)
    box("닻", (0.12, 0.35, 0.3), (tip + 0.25, deck(tip) - 0.2, 0), MAT["steel"], root, bevel=0.03)
    for x in (-6.2, -1.5, 3.2):
        for s in (1, -1):
            cleat(f"계선주_{x}_{s}", x, deck(x), s * (gunwale(q, x) - 0.2), root)
    sphere("마스트등", 0.07, (-3.9, yb + 1.45, 0), MAT["white_light"], root)
    for s in (1, -1):
        sphere(f"현등_{s}", 0.06, (3.0, deck(3) + 0.12, s * 1.6), MAT["green_light"] if s > 0 else MAT["red_light"], root)
        hull_text(f"번호_{s}", "JEJU E-01", -2.0, deck(-2.0) - 0.55, gunwale(q, -2.0) + 0.04, s, size=0.3, parent=root)

    # 안쪽
    saloon = group("객실", root, interior=1, label="객실")
    box("소파", (2.4, 0.45, 0.6), (-0.9, yb + 0.23, -1.2), MAT["seat"], saloon, bevel=0.05, interior=1)
    box("소파쿠션", (2.3, 0.1, 0.55), (-0.9, yb + 0.5, -1.2), MAT["cushion"], saloon, bevel=0.04, interior=1)
    box("탁자_안", (1.0, 0.05, 0.6), (-0.9, yb + 0.62, -0.4), MAT["teak"], saloon, bevel=0.01, interior=1)
    helm = group("조타석", root, interior=1, label="조타석")
    box("조타대", (0.7, 0.9, 1.0), (2.0, yb + 0.45, 1.0), MAT["motor"], helm, bevel=0.05, interior=1)
    torus("타륜", 0.18, 0.025, (1.7, yb + 0.95, 1.0), MAT["frame"], "x", helm, interior=1)
    berth = group("선수 침실", root, interior=1, label="선수 침실")
    box("침대", (2.2, 0.35, 1.8), (4.0, 0.6, 0), MAT["cushion"], berth, bevel=0.06, interior=1)
    for z in (-0.45, 0.45):
        box(f"베개안_{z}", (0.35, 0.12, 0.6), (4.9, 0.85, z), MAT["white"], berth, bevel=0.05, interior=1)
    bat = group("배터리 팩", root, interior=1, label="배터리 팩")
    for i in range(5):
        box(f"배터리모듈{i}", (0.55, 0.42, 1.5), (-2.2 + i * 0.6, -0.05, 0), MAT["battery"], bat, bevel=0.03, interior=1)
    motors = group("전기 모터 2기", root, interior=1, label="전기 모터 2기")
    for s in (1, -1):
        z = s * 0.7
        cylinder(f"모터_{s}", 0.26, 0.8, (-4.6, -0.15, z), MAT["motor"], "x", motors, interior=1)
        for i in range(5):
            cylinder(f"방열핀_{s}{i}", 0.29, 0.03, (-4.9 + i * 0.14, -0.15, z), MAT["motor"], "x", motors, interior=1)
        tube(f"축_{s}", [(-5.0, -0.2, z), (-6.5, -0.85, z)], 0.04, MAT["steel"], root)
        propeller(f"프로펠러_{s}", (-6.58, -0.88, z), 0.3, root)
        box(f"방향타_{s}", (0.45, 0.55, 0.05), (-6.95, -0.6, z), MAT["steel"], root, bevel=0.015)
    # 정밀 부품: 뱃머리 체인 해치, 선실 아래 벽 환기구
    hatch("체인해치", 5.9, deck(5.9), 0, 0.45, 0.5, root)
    for s in (1, -1):
        vent(f"환기구_{s}", 1.5, yb + 0.18, s * 1.75, s, house, w=0.5, hgt=0.14)
    return root


BUILDERS = {
    "haenyeo_support": haenyeo_support,
    "floating_shelter": floating_shelter,
    "debris_drone": debris_drone,
    "wind_ctv": wind_ctv,
    "electric_yacht": electric_yacht,
}


# ── 마무리: 변형 적용 · 내보내기 · 미리보기 ─────────────────────────────
def bake_all():
    """모든 변형(둥근 모서리 · 창 파기 · 두께 · 관)을 실제 모양으로 굳히고 칼(cutter)을 지웁니다."""
    dg = bpy.context.evaluated_depsgraph_get()
    olds = [o for o in bpy.context.scene.objects if o.type in ("MESH", "CURVE", "FONT") and not o.get("cutter")]
    for ob in olds:
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
        new = bpy.data.objects.new(ob.name, me)
        bpy.context.scene.collection.objects.link(new)
        for k in ob.keys():
            new[k] = ob[k]
        new.parent = ob.parent
        new.matrix_world = ob.matrix_world.copy()
        for child in list(ob.children):
            child.parent = new
        bpy.data.objects.remove(ob)
        new.name = new.name.split(".")[0]
    for ob in [o for o in bpy.data.objects if o.get("cutter")]:
        bpy.data.objects.remove(ob)


def merge_parts():
    """같은 묶음 · 같은 표시(겉 · 안 · 도면 제외 등)인 부품을 하나로 합칩니다.
    웹은 부품 하나마다 그리기 명령을 따로 내므로, 작은 부품이 많을수록 느려집니다. 합치면 디테일은 그대로, 명령 수는 줄어듭니다.
    이름표가 달린 부품 · 선체(도면 선도용) · 자식이 있는 부품은 합치지 않습니다(이름표는 묶음 단위라 그대로 유지)."""
    keys = ("shell", "interior", "outsideOnly", "noDrawing")
    buckets = {}
    for ob in bpy.context.scene.objects:
        if ob.type != "MESH" or ob.children or ob.get("label") or ob.get("hull"):
            continue
        k = (ob.parent.name if ob.parent else "", tuple(bool(ob.get(x)) for x in keys))
        buckets.setdefault(k, []).append(ob)
    before = sum(len(v) for v in buckets.values())
    for obs in buckets.values():
        if len(obs) < 2:
            continue
        with bpy.context.temp_override(active_object=obs[0], object=obs[0], selected_objects=obs, selected_editable_objects=obs):
            bpy.ops.object.join()
    print(f"부품 합치기: {before}개 → {len(buckets)}개")


def project_uvs():
    """사진 재질을 입힌 면에 '실제 크기' 무늬 좌표를 줍니다(상자 투영).
    면이 바라보는 방향(위 · 옆 · 앞)에 따라 그 방향에서 비춘 것처럼 좌표를 정하고, 사진 한 장 크기(TILE)로 나눕니다.
    선체는 곡면이라 방향이 바뀌는 곳에 이음매가 생기므로, 늘 옆에서 비춥니다(배 밑은 물속이라 늘어져도 안 보임)."""
    for ob in [o for o in bpy.context.scene.objects if o.type == "MESH"]:
        me = ob.data
        tiles = [TILE.get(m.name) if m else None for m in me.materials]
        if not any(tiles):
            continue
        bm = bmesh.new()
        bm.from_mesh(me)
        uvl = bm.loops.layers.uv.verify()
        M = ob.matrix_world
        R = M.to_3x3()
        side_only = "hull" in ob
        for f in bm.faces:
            t = tiles[f.material_index] if f.material_index < len(tiles) else None
            if not t:
                continue
            n = R @ f.normal
            ax = max(range(3), key=lambda i: abs(n[i]))
            for loop in f.loops:
                p = M @ loop.vert.co
                if side_only or ax == 1:
                    u, v = p.x, p.z  # 옆면(블렌더 y = 배 폭 방향)
                elif ax == 0:
                    u, v = p.y, p.z  # 앞 · 뒤 면
                else:
                    u, v = p.x, p.y  # 윗면: 널판이 배 길이 방향으로
                loop[uvl].uv = (u / t, v / t)
        bm.to_mesh(me)
        bm.free()


def gltf_output_group():
    """블렌더 glTF 내보내기가 알아보는 'glTF Material Output' 묶음. 여기에 꽂은 그림이 glTF 의 틈새 그늘(occlusion)이 됩니다."""
    ng = bpy.data.node_groups.get("glTF Material Output")
    if ng is None:
        ng = bpy.data.node_groups.new("glTF Material Output", "ShaderNodeTree")
        ng.interface.new_socket("Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
        ng.nodes.new("NodeGroupInput")
    return ng


def inside_interior(ob):
    while ob is not None:
        if ob.get("interior"):
            return True
        ob = ob.parent
    return False


def bake_ao(max_objects=40):
    """틈새 그늘(Ambient Occlusion)을 큰 부품마다 그림으로 구워 넣습니다.
    부품이 맞닿은 곳 · 구석 · 난간 밑이 어두워져 '장난감'이 아니라 '실물'처럼 보이게 하는 핵심.
    웹(three.js)은 이 그림을 aoMap 으로 읽어 하늘빛(간접광)만 가립니다 → 도장 색은 그대로, 구석만 어두움."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 48
    world = bpy.data.worlds.new("그늘굽기")
    world.light_settings.distance = 0.9  # 이 거리(m) 안에 다른 물체가 있으면 그늘
    scene.world = world
    cands = []
    for ob in scene.objects:
        if ob.type != "MESH" or inside_interior(ob) or not ob.data.polygons:
            continue
        s = ob.matrix_world.to_scale()
        area = sum(p.area for p in ob.data.polygons) * abs(s.x * s.y * s.z) ** (2 / 3)
        if area > 0.4:
            cands.append((area, ob))
    cands.sort(key=lambda c: -c[0])
    cands = cands[:max_objects]
    group_tree = gltf_output_group()
    bpy.ops.object.select_all(action="DESELECT")
    plugs = []
    for area, ob in cands:
        me = ob.data
        if not me.uv_layers:
            me.uv_layers.new(name="UVMap")
        me.uv_layers.new(name="AO")
        me.uv_layers.active_index = len(me.uv_layers) - 1  # 층을 더하면 앞서 잡은 참조가 무효가 되므로 번호로
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.02)
        bpy.ops.object.mode_set(mode="OBJECT")
        ob.select_set(False)
        # 굽기는 '선택된 좌표 층'(AO)에 그리므로 굽기가 끝날 때까지 AO 를 선택해 둡니다
        me.uv_layers[0].active_render = True  # 사진 재질은 원래 좌표(첫 번째)를 씀
        size = 2 ** round(math.log2(min(1024, max(64, math.sqrt(area) * 48))))
        img = bpy.data.images.new(f"그늘_{ob.name}", size, size)
        img.generated_color = (1, 1, 1, 1)
        for slot in ob.material_slots:
            if slot.material is None:
                continue
            m = slot.material.copy()  # 부품마다 그늘 그림이 다르므로 재질을 따로 둠(사진은 같이 씀)
            slot.material = m
            nt = m.node_tree
            uvn = nt.nodes.new("ShaderNodeUVMap")
            uvn.uv_map = "AO"
            tn = nt.nodes.new("ShaderNodeTexImage")
            tn.image = img
            nt.links.new(uvn.outputs["UV"], tn.inputs["Vector"])
            nt.nodes.active = tn  # 굽기 결과가 들어갈 그림
            plugs.append((m, tn))
    if not plugs:
        return
    for _, ob in cands:  # 고르기는 마지막에: 위에서 미리 고르면 다음 부품 편집 때 같이 펼쳐져 무늬 좌표가 망가짐
        ob.select_set(True)
    bpy.context.view_layer.objects.active = cands[0][1]
    bpy.ops.object.bake(type="AO", margin=4, use_clear=True)  # 고른 부품을 한 번에 각자의 그림으로
    for img in {tn.image for _, tn in plugs}:
        img.pack()
    for _, ob in cands:
        ob.data.uv_layers.active_index = 0
    for m, tn in plugs:
        nt = m.node_tree
        sep = nt.nodes.new("ShaderNodeSeparateColor")
        nt.links.new(tn.outputs["Color"], sep.inputs["Color"])
        g = nt.nodes.new("ShaderNodeGroup")
        g.node_tree = group_tree
        nt.links.new(sep.outputs["Red"], g.inputs["Occlusion"])
    bpy.ops.object.select_all(action="DESELECT")
    print(f"틈새 그늘: 부품 {len(cands)}개")


def export(slug):
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    out = OUT_DIR / f"{slug}.glb"
    bpy.ops.export_scene.gltf(
        filepath=str(out),
        export_format="GLB",
        export_extras=True,
        export_yup=True,
        export_apply=True,
        export_image_format="WEBP",  # 사진 재질 · 그늘 그림을 작게(웹 브라우저가 바로 읽는 형식)
        export_image_quality=82,
        # 모양 데이터 압축(Draco): 파일이 몇 분의 1로 줄어듦. 웹은 public/draco 의 해독기로 풂(shipLoader.ts)
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,  # 20m 배에서 약 1mm 단위
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=14,  # 무늬 좌표(반복 무늬라 값이 커도 어긋나지 않게 넉넉히)
    )
    print(f"내보냄: {out} ({out.stat().st_size:,} 바이트)")


def preview(slug, folder):
    """흐린 하늘 · 바다 위에서 미리보기 사진 두 장(앞 · 옆)"""
    scene = bpy.context.scene
    for engine in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT"):
        try:
            scene.render.engine = engine
            break
        except TypeError:
            continue
    scene.render.resolution_x, scene.render.resolution_y = 1280, 760
    world = bpy.data.worlds.new("하늘")
    world.use_nodes = True
    env = world.node_tree.nodes.new("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(str(SKY))
    world.node_tree.links.new(env.outputs["Color"], world.node_tree.nodes["Background"].inputs["Color"])
    scene.world = world
    bpy.ops.mesh.primitive_plane_add(size=400, location=(0, 0, 0))
    sea = bpy.context.object
    sea.data.materials.append(material("바다", 0x1D4250, rough=0.12, coat=0.0))
    q = full(HULLS[slug])
    L = q["length"]
    target = Vector((0, 0, L * 0.08))
    cam_data = bpy.data.cameras.new("카메라")
    cam_data.lens = 50
    cam = bpy.data.objects.new("카메라", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam
    for i, (az, el, dist) in enumerate(((32, 17, L * 1.4 + 5), (-90, 8, L * 1.5 + 6), (160, 12, L * 0.75 + 2))):
        a, e = math.radians(az), math.radians(el)
        pos = V(dist * math.cos(e) * math.cos(a), dist * math.sin(e) + target.z, dist * math.cos(e) * math.sin(a))
        cam.location = pos
        cam.rotation_euler = (target - pos).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(Path(folder) / f"{slug}_{i}.png")
        bpy.ops.render.render(write_still=True)
        print("미리보기:", scene.render.filepath)


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    folder = None
    if "--preview" in argv:
        k = argv.index("--preview")
        folder = argv[k + 1]
        argv = argv[:k] + argv[k + 2 :]
    no_ao = "--no-ao" in argv  # 빨리 모양만 볼 때
    argv = [a for a in argv if a != "--no-ao"]
    slugs = argv or list(BUILDERS)
    for slug in slugs:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        MAT.clear()
        TILE.clear()
        _IMAGES.clear()
        mats()
        BUILDERS[slug]()
        bake_all()
        merge_parts()
        project_uvs()
        if not no_ao:
            bake_ao()
        export(slug)
        if folder:
            preview(slug, folder)


main()
