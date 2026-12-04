"""블렌더로 제주 특수선 개념 모형(glb)을 만드는 스크립트. (학습용 개념 설계 · 트윈쉽스의 실제 설계 아님)

실행(저장소 맨 위 폴더, 블렌더 5 기준):
    python tools/fetch_textures.py      # 처음 한 번: 실사 재질 사진 받기(없으면 단색으로 만듦)
    blender --background --python tools/build_ships_blender.py -- haenyeo_support
    blender --background --python tools/build_ships_blender.py -- haenyeo_support --no-ao   # 그늘 굽기 생략(빠름)
    blender --background --python tools/build_ships_blender.py -- --check   # 배 5척 겹친 면(z-fighting) 전수 검사, 내보내지 않음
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
import random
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
    if q.get("plan") == "round":  # 위에서 본 모양이 원(부유 쉼터)
        return max(hb * math.sqrt(max(0.0, 1 - (2 * s - 1) ** 2)), q["beam"] * 0.0005)
    k = 1.0
    if s < 0.12:
        k = q["transom"] + (1 - q["transom"]) * smooth(s / 0.12)
    if s > q["entry"]:
        u = min(1.0, (s - q["entry"]) / (1 - q["entry"]))
        k = math.sqrt(max(0.0, 1 - u * u)) if q["bow"] == "round" else 1 - u ** 1.7
    return max(hb * k, q["beam"] * 0.0005)


def keel_y(q, s):
    rise = 0 if q["bow"] == "round" or q.get("plan") == "round" else smooth((s - 0.72) / 0.28) * 0.85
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


def side_z(q, x, y):
    """x 위치 선체 옆면이 높이 y 에서 가운데로부터 떨어진 거리(글자 · 부품을 옆면에 딱 붙일 때)"""
    sec = section_points(q, x / q["length"] + 0.5)
    for (z0, y0), (z1, y1) in zip(sec, sec[1:]):
        if y0 <= y <= y1 and y1 > y0:
            return z0 + (z1 - z0) * (y - y0) / (y1 - y0)
    return sec[-1][0]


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


def sym(kind, x, h, z, parent=None, w=0.0, l=0.0, facing=0.0):
    """일반배치도(GA) 기호 자리 표시 — 모양 없는 빈 점(웹에서 userData.sym 으로 읽어 도면 기호를 그림).
    kind = door 문 · ladder 사다리 · hatch 해치 · bollard 계선주 · lifebuoy 구명환 · liferaft 구명뗏목
    w = 폭(m, 배 폭 방향), l = 길이(m, 해치), facing = 바깥쪽 방향(도, 0 = 선수 쪽). 묶음(arm)이 돌아가 있으면 같이 돎"""
    ob = link(bpy.data.objects.new(f"기호_{kind}", None), parent, sym=kind, symW=w, symL=l)
    ob.location = V(x, h, z)
    ob.rotation_euler = (0, 0, math.radians(facing))
    return ob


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
    inset = 0.03 / q["length"]  # 갑판 판 앞뒤 끝을 3cm 안으로: 끝면이 선미판과 같은 자리에 오면 화면에서 지글거리고(z-fighting),
    # 선체 벽 속에 묻힌 판 옆면은 그늘 굽기에서 점박이가 되므로, 판 끝면은 늘 선체 벽 안쪽에 숨깁니다
    for i in range(n + 1):
        s = min(1 - inset, max(inset, i / n))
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


def wake_strip(name, x, z, length, side, mat, parent):
    """기둥 뒤로 벌어지며 가늘어지는 물결 한 줄(물 위 2cm 의 얇은 띠). side = +1 우현 쪽 / -1 좌현 쪽으로 벌어짐"""
    bm = bmesh.new()
    n = 10
    rows = []
    for i in range(n + 1):
        t = i / n
        cx, cz = x - t * length, z + side * (0.12 + t * length * 0.32)
        w = 0.22 * (1 - t) + 0.03
        rows.append((bm.verts.new(V(cx, 0.02 + i * 0.001, cz - w / 2)), bm.verts.new(V(cx, 0.02 + i * 0.001, cz + w / 2))))
    for (a, b), (c, d) in zip(rows, rows[1:]):
        bm.faces.new((a, b, d, c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.z < 0:
            f.normal_flip()
    return mesh_from_bm(name, bm, mat, parent)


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
    sym("bollard", x, h, z, g)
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
        if i > 0 and (x, z) == tuple(path[0]):
            continue  # 닫힌 경로(끝 = 시작)는 기둥을 한 번만(겹친 기둥은 화면에서 지글거림)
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


# ── 1. 해녀작업지원선 (열린 갑판 + 긴 차양 지붕 + 튜브 방현재) ──────────────
# 구성 참고: 트윈쉽스 홈페이지 렌더링(조타실 없는 열린 갑판 · 배 길이 거의 전체를 덮는 지붕 · 주황 튜브 방현재 ·
# 가운데 긴 의자 · 뒤 쉼터 상자 · 옆 / 선미 승하선)과 다이빙 지원선 관례(옆 출입구 · 선미 플랫폼 + 사다리). 치수 · 세부는 학습용 가정.
def collar_path(q, x0, x1, r, through_bow=False, step=0.25):
    """튜브 방현재 중심선: 갑판 가장자리 바깥으로 반쯤 걸친 높이. through_bow 면 우현 → 뱃머리 → 좌현으로 이어짐"""
    pts = []
    n = max(2, int((x1 - x0) / step))
    side_pts = []
    for i in range(n + 1):
        x = x0 + (x1 - x0) * i / n
        side_pts.append((x, deck_at(q, x) - r * 0.85, gunwale(q, x) + r * 0.45))
    if not through_bow:
        return side_pts
    tip = q["length"] / 2
    nose = (tip + r * 0.2, deck_at(q, tip - 0.1) - r * 0.85, 0.0)
    pts = side_pts + [nose] + [(x, y, -z) for x, y, z in reversed(side_pts)]
    return pts


def haenyeo_support():
    root = group("haenyeo_support")
    MAT["hull_green"] = material("방오도료_초록", 0x2F9A4E, rough=0.55, coat=0.2)
    MAT["deck_mint"] = material("갑판_민트", 0xA6DDD3, rough=0.92, pbr="anti_skid_tiles", use_color=False)
    MAT["cushion_orange"] = material("쿠션_주황", 0xE9762B, rough=0.8, pbr="rough_linen", normal=0.8, use_color=False)
    MAT["collar"] = material("튜브방현재_주황", 0xEE6A1F, rough=0.45, coat=0.25)
    hull_ob, q = hull("haenyeo_support", "선체", (0.62, 0.64), "deck_mint", parent=root, paints=("hull_green", "white", "white"))
    deck = lambda x: deck_at(q, x)
    L = q["length"]
    stern, tip = -L / 2, L / 2

    # 튜브 방현재: 배를 두르는 굵은 주황 튜브. 가운데(옆 승하선 자리)만 양쪽 다 끊김 → 끝은 둥근 마개
    r = 0.24
    col = group("튜브 방현재", root, label="튜브 방현재")
    gap0, gap1 = -0.75, 0.35
    segs = [collar_path(q, stern + 0.25, gap0, r), collar_path(q, gap1, tip - 0.35, r, through_bow=True)]
    segs.append([(x, y, -z) for x, y, z in segs[0]])
    for i, pts in enumerate(segs):
        tube(f"튜브{i}", pts, r, MAT["collar"], col)
        tube(f"튜브띠{i}", [(x, y - r * 0.15, z + (r * 0.96 if z > 0 else -r * 0.96)) for x, y, z in pts], 0.035, MAT["rubber"], col)
        for end in (pts[0], pts[-1]):
            if abs(end[2]) > 0.3:  # 뱃머리를 돌아 이어진 쪽 말고, 끊긴 끝에만 둥근 마개
                sphere(f"튜브마개{i}_{end[0]:.1f}", r, end, MAT["collar"], col)

    # 차양 지붕: 기둥 8개 위 납작한 판(가장자리 청록 띠) + 위에 태양광 두 줄
    roof_y = deck(0) + 2.1
    rx0, rx1 = stern + 0.7, 3.95
    top = group("태양광 지붕", root, label="태양광 지붕", shell=1)
    box("지붕판", (rx1 - rx0, 0.1, 3.6), ((rx0 + rx1) / 2, roof_y, 0), MAT["white"], top, bevel=0.05, shell=1)
    box("지붕띠", (rx1 - rx0 + 0.02, 0.05, 3.62), ((rx0 + rx1) / 2, roof_y - 0.03, 0), material("지붕띠_청록", 0x14B8A6, rough=0.4, coat=0.3), top, bevel=0.02, shell=1)
    for i in range(7):
        for zz in (-0.82, 0.82):
            x = rx0 + 0.75 + i * 1.22
            box(f"태양광틀{i}{zz}", (1.18, 0.03, 1.5), (x, roof_y + 0.065, zz), MAT["frame"], top, bevel=0.006, shell=1)
            box(f"태양광{i}{zz}", (1.12, 0.02, 1.44), (x, roof_y + 0.085, zz), MAT["solar"], top, shell=1)
    posts = group("지붕기둥", root)
    for x in (stern + 1.0, -2.3, 0.8, 3.55):
        zz = min(1.62, gunwale(q, x) - 0.28)
        for s in (1, -1):
            cylinder(f"기둥{x:.1f}{s}", 0.045, roof_y - deck(x), (x, (deck(x) + roof_y) / 2, s * zz), MAT["steel"], "h", posts, verts=16)
            cylinder(f"기둥받침{x:.1f}{s}", 0.08, 0.03, (x, deck(x) + 0.015, s * zz), MAT["steel"], "h", posts, verts=16)
    # 지붕 둘레 손잡이 관(지붕 아래, 서서 잡는 곳)
    for s in (1, -1):
        tube(f"천장손잡이{s}", [(rx0 + 0.4, roof_y - 0.16, s * 1.45), (rx1 - 0.6, roof_y - 0.16, s * 1.45)], 0.022, MAT["steel"], posts)

    # 마스트(지붕 앞): 레이더 · 마스트등 · 안테나 · 탐조등 · 경적, 지붕 앞 끝 양옆 항해등
    mast = group("마스트", root)
    mx = 3.3
    box("마스트받침", (0.5, 0.08, 0.5), (mx, roof_y + 0.09, 0), MAT["white"], mast, bevel=0.02)
    cylinder("마스트", 0.045, 1.25, (mx, roof_y + 0.75, 0), MAT["steel"], "h", mast, verts=16)
    cylinder("레이더", 0.3, 0.16, (mx, roof_y + 1.0, 0), MAT["white"], "h", mast, verts=40)
    cylinder("레이더받침", 0.12, 0.08, (mx, roof_y + 0.88, 0), MAT["frame"], "h", mast, verts=24)
    sphere("마스트등", 0.07, (mx, roof_y + 1.45, 0), MAT["white_light"], mast)
    cylinder("안테나", 0.01, 1.4, (mx - 0.3, roof_y + 0.8, 0.35), MAT["frame"], "h", mast, verts=8)
    cylinder("탐조등_몸", 0.11, 0.24, (rx1 - 0.15, roof_y + 0.2, -0.7), MAT["white"], "x", mast)
    cylinder("탐조등_유리", 0.09, 0.02, (rx1 - 0.02, roof_y + 0.2, -0.7), MAT["lamp"], "x", mast)
    cylinder("경적", 0.055, 0.28, (rx1 - 0.2, roof_y + 0.14, 0.7), MAT["steel"], "x", mast)
    sphere("우현등", 0.06, (rx1 - 0.1, roof_y - 0.02, 1.75), MAT["green_light"], mast)
    sphere("좌현등", 0.06, (rx1 - 0.1, roof_y - 0.02, -1.75), MAT["red_light"], mast)

    # 조타대(앞, 가운데 서서 모는 콘솔): 비스듬한 앞면 · 앞유리 · 타륜 · 화면 · 손잡이, 뒤에 기대는 의자
    helm = group("조타대", root, label="조타대")
    hx, hb = 3.0, deck(3.0)
    profile_solid("콘솔", [(-0.45, 0), (0.45, 0), (0.45, 0.62), (0.05, 1.02), (-0.45, 1.02)], 1.05, hb, MAT["white"], helm, bevel=0.04)
    box("콘솔위판", (0.52, 0.03, 1.0), (hx - 0.2, hb + 1.03, 0), MAT["frame"], helm, bevel=0.01)
    ang = math.atan2(0.4, 0.4)
    tilt = math.radians(27)  # 앞유리: 콘솔 앞 모서리에서 뒤로 기울여 세움
    box("앞유리", (0.02, 0.45, 1.0), (hx + 0.05 - math.sin(tilt) * 0.225, hb + 1.02 + math.cos(tilt) * 0.225, 0), MAT["glass"], helm, rot=(0, -tilt, 0))
    box("앞유리틀", (0.05, 0.03, 1.04), (hx + 0.05 - math.sin(tilt) * 0.45, hb + 1.02 + math.cos(tilt) * 0.45, 0), MAT["frame"], helm, bevel=0.008)
    box("화면", (0.02, 0.26, 0.42), (hx - 0.43, hb + 0.88, -0.18), MAT["glass"], helm, rot=(0, math.radians(-20), 0))
    torus("타륜", 0.19, 0.022, (hx - 0.5, hb + 0.82, 0.22), MAT["frame"], "x", helm)
    cylinder("타륜축", 0.025, 0.12, (hx - 0.46, hb + 0.82, 0.22), MAT["steel"], "x", helm)
    box("가속손잡이", (0.08, 0.12, 0.06), (hx - 0.44, hb + 0.85, 0.42), MAT["frame"], helm, bevel=0.01)
    for s in (1, -1):
        tube(f"콘솔손잡이{s}", [(hx - 0.45, hb + 0.7, s * 0.56), (hx - 0.45, hb + 1.0, s * 0.56), (hx + 0.1, hb + 1.0, s * 0.56)], 0.018, MAT["steel"], helm)
    box("기대는의자_틀", (0.3, 0.8, 0.9), (hx - 1.05, hb + 0.4, 0), MAT["white"], helm, bevel=0.04)
    box("기대는의자_쿠션", (0.18, 0.35, 0.86), (hx - 0.92, hb + 0.9, 0), MAT["cushion_orange"], helm, bevel=0.04)

    # 가운데 긴 의자(등을 맞대고 바깥을 봄) + 의자 밑 장비함. 해녀 여럿이 그늘 아래 앉아 이동
    bench = group("긴 의자", root, label="해녀 좌석")
    bx0, bx1 = -3.3, 1.7
    bl = bx1 - bx0
    bmid = (bx0 + bx1) / 2
    bh = deck(bmid)
    box("의자몸", (bl, 0.42, 1.3), (bmid, bh + 0.21, 0), MAT["white"], bench, bevel=0.04)
    for i in range(5):  # 장비함 문(테왁 · 망사리 · 오리발 넣는 곳)
        for s in (1, -1):
            box(f"장비함문{i}{s}", (bl / 5 - 0.12, 0.28, 0.02), (bx0 + bl * (i + 0.5) / 5, bh + 0.21, s * 0.655), MAT["grey"], bench, bevel=0.008)
            box(f"장비함손잡이{i}{s}", (0.16, 0.025, 0.02), (bx0 + bl * (i + 0.5) / 5, bh + 0.31, s * 0.67), MAT["steel"], bench)
    for s in (1, -1):
        box(f"앉는쿠션{s}", (bl - 0.1, 0.1, 0.56), (bmid, bh + 0.47, s * 0.36), MAT["cushion_orange"], bench, bevel=0.04)
    box("등받이", (bl - 0.2, 0.5, 0.16), (bmid, bh + 0.77, 0), MAT["cushion_orange"], bench, bevel=0.05)
    for x in (bx0 + 0.6, bmid, bx1 - 0.6):
        box(f"등받이받침{x:.1f}", (0.06, 0.32, 0.12), (x, bh + 0.58, 0), MAT["steel"], bench)

    # 뒤 쉼터 상자(탈의 · 온열): 둥근 모서리 흰 상자 + 작은 창 · 앞문
    cab = group("쉼터상자", root, shell=1)
    cx0, cx1 = stern + 0.85, stern + 2.55
    cb = deck((cx0 + cx1) / 2)
    cw = 2.7
    body = box("쉼터_벽", (cx1 - cx0, 1.85, cw), ((cx0 + cx1) / 2, cb + 0.925, 0), MAT["white"], cab, bevel=0.08, shell=1)
    cutters, glass = [], []
    for s in (1, -1):
        cutters.append(box(f"칼_쉼터창{s}", (0.9, 0.42, 0.3), ((cx0 + cx1) / 2, cb + 1.35, s * cw / 2), None))
        glass.append(box(f"쉼터창{s}", (0.9, 0.42, 0.02), ((cx0 + cx1) / 2, cb + 1.35, s * (cw / 2 - 0.06)), MAT["glass"], cab, shell=1))
    cut_windows(body, cutters)
    box("쉼터문", (0.04, 1.6, 0.75), (cx1 + 0.005, cb + 0.82, 0.55), MAT["white"], cab, bevel=0.015, shell=1)
    box("쉼터문틀", (0.03, 1.66, 0.82), (cx1 + 0.0, cb + 0.84, 0.55), MAT["frame"], cab, shell=1)
    cylinder("쉼터문손잡이", 0.018, 0.2, (cx1 + 0.05, cb + 0.9, 0.3), MAT["steel"], "h", cab, shell=1)
    torus("구명환", 0.27, 0.065, (cx1 + 0.06, cb + 1.25, -0.6), MAT["orange"], "x", cab, shell=1)
    sym("door", cx1, cb, 0.55, root, w=0.75)
    sym("lifebuoy", cx1 + 0.06, cb + 1.25, -0.6, root)
    cylinder("소화기", 0.075, 0.42, (cx1 + 0.12, cb + 0.22, -0.95), MAT["extinguisher"], "h", root)
    for s in (1, -1):
        vent(f"쉼터환기구{s}", (cx0 + cx1) / 2 - 0.45, cb + 0.5, s * cw / 2, s, cab, w=0.3, hgt=0.2)

    # 옆 승하선(튜브가 끊긴 자리): 물 위 발판 + 양옆 손잡이 기둥
    side = group("옆 승하선 발판", root, label="옆 승하선 발판")
    gx = (gap0 + gap1) / 2
    for s in (1, -1):
        gz = gunwale(q, gx)
        box(f"옆발판{s}", (0.95, 0.06, 0.42), (gx, 0.32, s * (gz + 0.24)), MAT["tread_plate"], side, bevel=0.01)
        box(f"옆발판받침{s}", (0.7, 0.32, 0.05), (gx, 0.48, s * (gz + 0.03)), MAT["steel"], side, bevel=0.01)
        for x in (gap0 + 0.05, gap1 - 0.05):
            tube(f"옆손잡이{s}{x:.1f}", [(x, deck(x), s * (gz - 0.08)), (x, deck(x) + 0.95, s * (gz - 0.08)), (x, deck(x) + 1.0, s * (gz - 0.2))], 0.022, MAT["steel"], side)

    # 옆 난간(낮게): 튜브 안쪽, 승하선 자리만 비움
    for s in (1, -1):
        for a, b in ((stern + 2.7, gap0 - 0.05), (gap1 + 0.05, 2.4)):
            pts = [(a + (b - a) * i / 4, s * (gunwale(q, a + (b - a) * i / 4) - 0.1)) for i in range(5)]
            railing(f"옆난간{s}{a:.1f}", pts, deck, 0.55, root)
    # 뱃머리 난간 + 닻 보관 해치 + 계선주
    xs = [3.9 + (tip - 0.4 - 3.9) * i / 4 for i in range(5)]
    star = [(x, max(0.05, gunwale(q, x) - 0.12)) for x in xs]
    railing("뱃머리난간", star + [(tip - 0.32, 0.0)] + [(x, -z) for x, z in reversed(star)], deck, 0.75, root)
    hatch("닻해치", 4.7, deck(4.7), 0, 0.55, 0.6, root)
    for x in (stern + 0.45, -1.2, 4.2):
        for s in (1, -1):
            cleat(f"계선주{x:.1f}{s}", x, deck(x), s * (gunwale(q, x) - 0.22), root)

    # 선미 승하선 플랫폼: 티크 발판 + 세워 둔 사다리 틀(물속으로 내리는 사다리) + 양옆 손잡이
    plat = group("선미 승하선 플랫폼", root, label="선미 승하선 플랫폼")
    box("선미발판", (0.95, 0.09, 3.2), (stern - 0.42, 0.36, 0), MAT["teak"], plat, bevel=0.02)
    for s in (1, -1):
        box(f"발판받침{s}", (0.8, 0.2, 0.08), (stern - 0.35, 0.22, s * 1.1), MAT["steel"], plat, bevel=0.01)
    lx = stern - 0.8
    for zz in (-0.3, 0.3):
        tube(f"사다리기둥{zz}", [(lx, 0.4, zz), (lx, 2.15, zz)], 0.025, MAT["steel"], plat)
        tube(f"사다리손잡이{zz}", [(lx, 2.15, zz), (lx + 0.25, 2.3, zz), (lx + 0.5, 2.15, zz)], 0.022, MAT["steel"], plat)
        tube(f"물속사다리{zz}", [(lx + 0.1, 0.36, zz), (lx + 0.1, -1.05, zz)], 0.022, MAT["steel"], plat)
    for i in range(6):
        tube(f"사다리칸{i}", [(lx, 0.65 + i * 0.27, -0.3), (lx, 0.65 + i * 0.27, 0.3)], 0.018, MAT["steel"], plat)
    for i in range(4):
        tube(f"물속칸{i}", [(lx + 0.1, 0.05 - i * 0.3, -0.3), (lx + 0.1, 0.05 - i * 0.3, 0.3)], 0.018, MAT["steel"], plat)
    sym("ladder", lx + 0.05, 0.4, 0, root, w=0.6, facing=180)
    for s in (1, -1):
        tube(f"선미손잡이{s}", [(stern - 0.85, 0.4, s * 1.45), (stern - 0.85, 1.3, s * 1.45), (stern - 0.6, 1.45, s * 1.45), (stern + 0.15, deck(stern + 0.15) + 0.75, s * 1.45)], 0.024, MAT["steel"], plat)

    # 생활감 소품 · 선체 번호(튜브 아래 초록 면에 흰 글자)
    for i, (x, z) in enumerate(((-3.0, 1.35), (-3.0, -1.35), (-2.3, 1.35))):
        tewak(f"테왁{i}", (x, deck(x), z), root)
    rope_coil("밧줄_앞", (4.45, deck(4.45), 0.55), parent=root)
    rubber_mat("매트_뒤", (1.3, 2.4), (stern + 2.95, deck(stern + 2.95) + 0.015, 0), root)
    text_mat = material("글자_흰색", 0xF4F7F7, rough=0.4)
    for s in (1, -1):
        t = hull_text(f"번호{s}", "JEJU 01", -2.6, 0.42, side_z(q, -2.6, 0.42) + 0.012, s, size=0.28, parent=root)
        t.data.materials[0] = text_mat

    # 안쪽(내부 보기): 배터리 · 모터 · 축 · 프로펠러 · 방향타, 온열 쉼터, 어획물 수조
    bat = group("배터리 팩", root, interior=1, label="배터리 팩")
    for i in range(4):
        box(f"배터리모듈{i}", (0.55, 0.42, 1.4), (-0.6 + i * 0.6, -0.08, 0), MAT["battery"], bat, bevel=0.03, interior=1)
    mot = group("전기 추진 모터", root, interior=1, label="전기 추진 모터")
    cylinder("모터몸", 0.3, 0.9, (-3.7, -0.1, 0), MAT["motor"], "x", mot, interior=1)
    for i in range(6):
        cylinder(f"방열핀{i}", 0.33, 0.03, (-4.05 + i * 0.14, -0.1, 0), MAT["motor"], "x", mot, interior=1)
    tube("축", [(-4.15, -0.18, 0), (-5.55, -0.78, 0)], 0.04, MAT["steel"], root)
    propeller("프로펠러", (-5.65, -0.8, 0), 0.34, root)
    box("방향타", (0.5, 0.6, 0.05), (-5.98, -0.55, 0), MAT["steel"], root, bevel=0.015)
    rest = group("온열 쉼터", root, interior=1, label="온열 쉼터")
    box("쉼터의자", (1.2, 0.42, 0.5), ((cx0 + cx1) / 2, cb + 0.21, -0.95), MAT["seat"], rest, bevel=0.04, interior=1)
    box("온열기", (0.22, 0.6, 0.5), (cx0 + 0.2, cb + 0.6, 0.6), MAT["heater"], rest, bevel=0.03, interior=1)
    tank = group("어획물 수조", root, interior=1, label="어획물 수조")
    box("수조", (1.3, 0.55, 1.2), (-2.2, deck(-2.2) - 0.45, 0), MAT["water"], tank, bevel=0.03, interior=1)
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
    sym("hatch", x, h, z, g, w=w, l=l)
    return g


def vent(name, x, h, z, side, parent, w=0.42, hgt=0.26):
    """벽 환기구: 바탕판 + 비스듬한 루버 날개 4장(side = 벽이 바라보는 쪽 +1 우현 / -1 좌현)"""
    g = group(name, parent, shell=1)
    box(name + "_판", (w, hgt, 0.02), (x, h, z + side * 0.01), MAT["frame"], g, bevel=0.005, shell=1)
    for i in range(4):
        y = h - hgt / 2 + hgt * (i + 0.5) / 4
        box(f"{name}_날{i}", (w * 0.9, 0.012, 0.04), (x, y, z + side * 0.035), MAT["grey"], g, rot=(math.radians(side * 35), 0, 0), shell=1)
    return g


# ── 둥근 구조물 도우미(부유 쉼터) ─────────────────────────────────────
def polar(r, deg):
    """세로축 둘레 각도(도) → 웹 좌표 (x, z). 0도 = +x(사다리 · 문 쪽)"""
    a = math.radians(deg)
    return r * math.cos(a), -r * math.sin(a)


def revolve(name, profile, mats, parent=None, steps=96, **props):
    """옆 단면 [(반지름, 높이)] 을 세로축으로 한 바퀴 돌린 둥근 몸통(선반에서 깎은 것처럼 매끈).
    mats = [(이 높이보다 낮은 면, 재질), ..., (None, 나머지 재질)]. 꺾인 모서리(35도 이상)는 날카롭게 남김"""
    bm = bmesh.new()
    vs = [bm.verts.new((r, 0.0, h)) for r, h in profile]
    es = [bm.edges.new((vs[i], vs[i + 1])) for i in range(len(vs) - 1)]
    bmesh.ops.spin(bm, geom=vs + es, cent=(0, 0, 0), axis=(0, 0, 1), angle=math.radians(360), steps=steps, use_duplicate=False)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(35):
            e.smooth = False
    for f in bm.faces:
        cz = f.calc_center_median().z
        f.material_index = next((i for i, (lim, _) in enumerate(mats) if lim is None or cz < lim), len(mats) - 1)
    ob = mesh_from_bm(name, bm, None, parent, smooth_shade=True, **props)
    for _, m in mats:
        ob.data.materials.append(m)
    return ob


def ring(name, major, minor, h, mat, parent=None, segs=(128, 18), **props):
    """눕힌 고리(부력 링 · 난간 테두리)"""
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=segs[0], minor_segments=segs[1])
    ob = bpy.context.object
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    link(ob, parent, **props)
    ob.name = name
    ob.data.materials.append(mat)
    for poly in ob.data.polygons:
        poly.use_smooth = True
    ob.location = V(0, h, 0)
    return ob


def arm(name, deg, parent, **props):
    """세로축 둘레로 deg 만큼 돌린 묶음. 안에서는 +x 방향(바깥쪽)으로만 생각하고 부품을 놓으면 됨"""
    g = group(name, parent, **props)
    g.rotation_euler = (0, 0, math.radians(deg))
    return g


_FONT = {}


def ko_font():
    """한글 글꼴(맑은 고딕 굵게). 없으면 블렌더 기본 글꼴(한글은 안 나옴)"""
    if "ko" not in _FONT:
        path = Path("C:/Windows/Fonts/malgunbd.ttf")
        _FONT["ko"] = bpy.data.fonts.load(str(path)) if path.exists() else None
    return _FONT["ko"]


def wall_text(name, text, deg, r, h, size, mat, parent=None, **props):
    """둥근 벽에 바깥을 보고 붙는 글자(LED 전광판 글자)"""
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = text
    cu.size = size
    cu.extrude = 0.003
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    if ko_font():
        cu.font = ko_font()
    ob = link(bpy.data.objects.new(name, cu), parent, **props)
    ob.data.materials.append(mat)
    a = math.radians(deg)
    ob.location = (r * math.cos(a), r * math.sin(a), h)
    ob.rotation_euler = (math.radians(90), 0, a + math.radians(90))
    return ob


# ── 2. 해상 부유 쉼터 (원형) ─────────────────────────────────────────
# 구성 참고: 트윈쉽스 홈페이지 렌더링(원형 부력 링 · 원통 유리 선실 · LED 띠 · 원형 태양광 지붕). 치수 · 세부는 학습용 가정.
def floating_shelter():
    root = group("floating_shelter")
    q = full(HULLS["floating_shelter"])
    R = q["beam"] / 2  # 3.0m: 부력 몸통 반지름
    top = q["freeboard"]  # 갑판 높이
    drum_paint = material("도장_진회색", 0x3A434B, rough=0.42, coat=0.3)
    collar_mat = material("부력링_주황", 0xEE6A1F, rough=0.48, coat=0.25)
    led = material("LED_초록", 0x5EF08A, emit=2.4)
    led_panel = material("LED판", 0x05080A, rough=0.18, coat=1.0)
    clear_glass = material("유리_투명", 0x9DB7C2, rough=0.04, coat=1.0, alpha=0.3)

    # 부력 몸통: 바닥은 둥근 모서리, 옆은 곧은 원통(도면 선형과 같은 지름 · 깊이)
    drum = [(0.0, -q["draft"]), (R - 0.3, -q["draft"]), (R - 0.12, -q["draft"] + 0.04), (R - 0.03, -q["draft"] + 0.13),
            (R, -q["draft"] + 0.26), (R, top - 0.05), (R - 0.05, top - 0.05), (0.0, top - 0.05)]
    revolve("부력몸통", drum, [(-0.05, MAT["hull_dark"]), (None, drum_paint)], root, shell=1, hull="floating_shelter")
    revolve("갑판", [(0.0, top), (R - 0.08, top), (R - 0.05, top - 0.03), (R - 0.05, top - 0.06)], [(None, MAT["nonskid"])], root, shell=1)
    ring("갑판테두리", R - 0.02, 0.035, top - 0.02, MAT["steel"], root, segs=(128, 10))

    # 부력 링: 물에 반쯤 잠긴 굵은 주황 튜브. 해녀가 붙잡고 쉬는 높이 → 둘레에 손잡이 밧줄
    col = group("부력 링", root, label="부력 링 (공기실)")
    cr, cm, ch = R + 0.2, 0.3, 0.12
    ring("부력링", cr, cm, ch, collar_mat, col)
    for k in range(12):
        a = math.radians(k * 30 + 15)
        bpy.ops.mesh.primitive_torus_add(major_radius=cm + 0.012, minor_radius=0.028, major_segments=32, minor_segments=8)
        band = bpy.context.object
        for c in list(band.users_collection):
            c.objects.unlink(band)
        link(band, col)
        band.name = f"고무띠{k}"
        band.data.materials.append(MAT["rubber"])
        for poly in band.data.polygons:
            poly.use_smooth = True
        band.location = (cr * math.cos(a), cr * math.sin(a), ch)
        band.rotation_euler = Vector((0, 0, 1)).rotation_difference(Vector((-math.sin(a), math.cos(a), 0))).to_euler()
    rope = []
    for i in range(12 * 16 + 1):
        u = (i % 16) / 16
        deg = 15 + i * 30 / 16
        x, z = polar(cr + cm - 0.03 + 0.08 * math.sin(math.pi * u), deg)
        rope.append((x, ch + 0.2 - 0.2 * math.sin(math.pi * u), z))
    tube("손잡이밧줄", rope, 0.016, MAT["rope"], col)

    # 갑판 난간: 사다리 쪽(0도)만 터 둠
    rail_r, rail_h = R - 0.14, 0.95
    rails = group("갑판난간", root)
    gap = 14
    span = [gap + i * (360 - 2 * gap) / 120 for i in range(121)]
    for frac in (1.0, 0.52):
        tube(f"난간관_{frac}", [(*polar(rail_r, d)[:1], top + rail_h * frac, polar(rail_r, d)[1]) for d in span], 0.024 if frac == 1 else 0.015, MAT["steel"], rails)
    for d in [gap + i * (360 - 2 * gap) / 22 for i in range(23)]:
        x, z = polar(rail_r, d)
        cylinder(f"난간기둥{d:.0f}", 0.02, rail_h, (x, top + rail_h / 2, z), MAT["steel"], "h", rails, verts=12)
        cylinder(f"난간받침{d:.0f}", 0.04, 0.025, (x, top + 0.012, z), MAT["steel"], "h", rails, verts=12)

    # 선실: 아래 받침(LED 띠) → 둘레 유리 → 위 테두리
    house = group("쉼터 선실", root, shell=1)
    Rc = 1.95
    revolve("선실받침", [(Rc - 0.05, top), (Rc + 0.05, top), (Rc + 0.05, top + 0.36), (Rc - 0.02, top + 0.38)], [(None, MAT["frame"])], house, shell=1)
    revolve("LED판", [(Rc + 0.055, top + 0.06), (Rc + 0.055, top + 0.32)], [(None, led_panel)], house, shell=1)
    sign = group("조업 알림판", root, label="LED 조업 알림판")
    for i, d in enumerate(range(30, 360, 60)):
        wall_text(f"LED글자{i}", "해녀 조업 중" if i % 2 == 0 else "서행 · SLOW", d, Rc + 0.062, top + 0.19, 0.16, led, sign, shell=1)
    g0, g1 = top + 0.38, top + 2.0
    revolve("둘레유리", [(Rc, g0), (Rc, g1)], [(None, clear_glass)], house, shell=1)
    revolve("위테두리", [(Rc - 0.04, g1), (Rc + 0.04, g1), (Rc + 0.04, g1 + 0.14), (Rc - 0.04, g1 + 0.14)], [(None, MAT["frame"])], house, shell=1)
    for k in range(12):
        d = 15 + k * 30
        x, z = polar(Rc + 0.01, d)
        box(f"유리기둥{k}", (0.09, g1 - g0, 0.07), (x, (g0 + g1) / 2, z), MAT["frame"], house, bevel=0.01, rot=(0, 0, math.radians(d)), shell=1)
    # 문(0도, 사다리 쪽): 위 가로대 · 손잡이 · 문턱
    door = arm("문", 0, house, shell=1)
    box("문_가로대", (0.08, 0.06, 0.98), (Rc + 0.02, top + 2.1 - 0.12, 0), MAT["frame"], door, bevel=0.01, shell=1)
    box("문_세로틀", (0.06, g1 - g0, 0.04), (Rc + 0.03, (g0 + g1) / 2, 0.0), MAT["frame"], door, bevel=0.008, shell=1)
    cylinder("문손잡이", 0.018, 0.55, (Rc + 0.09, top + 1.1, -0.12), MAT["steel"], "h", door, shell=1)
    box("문턱", (0.3, 0.05, 1.0), (Rc + 0.1, top + 0.025, 0), MAT["steel"], door, bevel=0.01)
    sym("door", Rc, top, 0, door, w=0.9)

    # 지붕: 선실보다 넓게 튀어나온 원판(그늘) · 주황 테두리 · 위에 태양광 두 줄
    roof_y = g1 + 0.14
    revolve("지붕", [(0.0, roof_y), (R + 0.08, roof_y), (R + 0.18, roof_y + 0.03), (R + 0.24, roof_y + 0.08), (R + 0.24, roof_y + 0.18),
                     (R + 0.19, roof_y + 0.22), (0.0, roof_y + 0.22)],
            [(roof_y + 0.02, MAT["white"]), (roof_y + 0.205, collar_mat), (None, MAT["white"])], house, shell=1)
    solar = group("태양광 지붕", root, label="태양광 지붕", shell=1)
    py = roof_y + 0.22
    for i, (ring_r, n, w) in enumerate(((0.95, 6, 0.85), (1.75, 11, 0.9), (2.55, 16, 0.92))):  # 세 바퀴로 지붕을 고르게 덮음
        for k in range(n):
            d = k * 360 / n + i * 9
            x, z = polar(ring_r, d)
            rot = (0, 0, math.radians(d))
            box(f"태양광틀_{i}_{k}", (0.74, 0.035, w + 0.04), (x, py + 0.02, z), MAT["frame"], solar, bevel=0.008, rot=rot, shell=1)
            box(f"태양광_{i}_{k}", (0.7, 0.02, w), (x, py + 0.045, z), MAT["solar"], solar, rot=rot, shell=1)
    # 지붕 가운데 마스트: 조업 알림등(주황 섬광) · 정박등(흰) · 레이더 반사기 · 안테나
    mast = group("조업 알림등", root, label="조업 알림등")
    cylinder("마스트받침", 0.32, 0.12, (0, py + 0.06, 0), MAT["frame"], "h", mast, verts=32)
    cylinder("마스트", 0.045, 1.45, (0, py + 0.8, 0), MAT["steel"], "h", mast, verts=16)
    cylinder("알림등_아래", 0.1, 0.04, (0, py + 1.18, 0), MAT["frame"], "h", mast, verts=24)
    cylinder("알림등", 0.09, 0.2, (0, py + 1.3, 0), material("알림등_주황", 0xF97316, emit=3.0), "h", mast, verts=24)
    cylinder("알림등_위", 0.1, 0.04, (0, py + 1.42, 0), MAT["frame"], "h", mast, verts=24)
    sphere("정박등", 0.05, (0, py + 1.55, 0), MAT["white_light"], mast)
    for k in range(2):  # 레이더 반사기: 엇갈린 판 두 장(작은 배를 레이더에 잘 보이게)
        box(f"레이더반사기{k}", (0.32, 0.32, 0.008), (0, py + 0.75, 0), MAT["steel"], mast, rot=(0, math.radians(45), math.radians(90 * k)))
    box("안테나받침", (0.04, 0.04, 0.3), (0, py + 0.5, 0.15), MAT["steel"], mast)
    cylinder("안테나", 0.008, 1.2, (0, py + 1.1, 0.3), MAT["frame"], "h", mast, verts=8)

    # 사다리(0도): 갑판 → 부력 링 너머 → 물속. 맨 아래 넓은 발판(물질 마친 해녀가 먼저 딛는 곳)
    lad = arm("사다리", 0, root, label="승하선 사다리")
    sx = cr + cm + 0.1
    for zz in (-0.25, 0.25):
        tube(f"사다리기둥{zz}", [(R - 0.2, top, zz), (R - 0.2, top + 0.85, zz), (R - 0.05, top + 1.05, zz), (R + 0.2, top + 1.05, zz),
                              (sx - 0.05, top + 0.7, zz), (sx, top + 0.1, zz), (sx, -1.0, zz)], 0.024, MAT["steel"], lad)
    for i, y in enumerate((-0.85, -0.55, -0.25, 0.05, 0.35)):
        tube(f"사다리칸{i}", [(sx, y, -0.25), (sx, y, 0.25)], 0.02, MAT["steel"], lad)
    box("사다리발판", (0.3, 0.035, 0.62), (sx, -1.0, 0), MAT["tread_plate"], lad, bevel=0.008)
    sym("ladder", R - 0.1, top, 0, lad, w=0.5)

    # 구명환 2개(난간에 걸이), 계류 기둥 3개 + 계류줄 · 부표, 공기실 숨구멍, 점검 해치
    for i, d in enumerate((70, 290)):
        lr = arm(f"구명환{i}", d, root)
        torus(f"구명환_몸{i}", 0.27, 0.065, (rail_r + 0.04, top + 0.6, 0), MAT["orange"], "x", lr)
        box(f"구명환걸이{i}", (0.06, 0.06, 0.12), (rail_r + 0.02, top + 0.88, 0), MAT["steel"], lr, bevel=0.01)
        sym("lifebuoy", rail_r + 0.04, top + 0.6, 0, lr)
    for i, d in enumerate((60, 180, 300)):
        b = arm(f"계류기둥{i}", d, root)
        box(f"계류받침{i}", (0.42, 0.03, 0.24), (R - 0.4, top + 0.015, 0), MAT["steel"], b, bevel=0.008)
        for zz in (-0.08, 0.08):
            cylinder(f"계류기둥몸{i}{zz}", 0.045, 0.22, (R - 0.4, top + 0.13, zz), MAT["steel"], "h", b, verts=16)
            cylinder(f"계류기둥캡{i}{zz}", 0.06, 0.025, (R - 0.4, top + 0.25, zz), MAT["steel"], "h", b, verts=16)
        tube(f"계류줄{i}", [(R - 0.4, top + 0.2, 0), (R - 0.05, top + 0.1, 0), (R + 0.45, top - 0.15, 0), (R + 1.4, 0.0, 0), (R + 2.2, -0.04, 0), (R + 2.75, 0.02, 0)],
             0.02, MAT["rope"], b, noDrawing=1)
        sphere(f"계류부표{i}", 0.28, (R + 3.0, 0.08, 0), MAT["orange"], b, noDrawing=1)
        torus(f"계류부표고리{i}", 0.06, 0.012, (R + 3.0, 0.38, 0), MAT["steel"], "x", b, noDrawing=1)
    for i, d in enumerate((120, 240)):
        v_ = arm(f"숨구멍{i}", d, root)
        cylinder(f"숨구멍관{i}", 0.05, 0.3, (R - 0.55, top + 0.15, 0), MAT["steel"], "h", v_, verts=16)
        cylinder(f"숨구멍갓{i}", 0.11, 0.05, (R - 0.55, top + 0.32, 0), MAT["steel"], "h", v_, verts=24)
    ha = arm("해치자리", 210, root)
    hatch("점검해치", R - 0.6, top, 0, 0.55, 0.6, ha)

    # 테왁 두 개: 사다리 옆 물 위(이 쉼터를 쓰는 장면). 도면에는 안 그림
    for i, (dx, dz) in enumerate(((0.5, 0.9), (0.2, -1.0))):
        t = tewak(f"테왁{i}", (sx + dx, -0.2, dz), root)
        t["noDrawing"] = 1
        for c in t.children:
            c["noDrawing"] = 1

    # 안쪽(내부 보기에서만): 둥근 벤치 · 탁자 · 온열기 · 구급함, 갑판 아래 배터리 · 식수 탱크
    seat_base = group("벤치받침", root)  # 받침은 유리 너머로 보이게(안쪽 표시 없음)
    for k in range(9):
        d = 40 + k * 280 / 8
        x, z = polar(Rc - 0.32, d)
        box(f"벤치받침{k}", (0.46, 0.4, 0.58), (x, top + 0.2, z), MAT["white"], seat_base, bevel=0.03, rot=(0, 0, math.radians(d)))
    rest = group("휴게실", root, interior=1, label="휴게실")
    for k in range(9):
        d = 40 + k * 280 / 8
        x, z = polar(Rc - 0.32, d)
        box(f"벤치쿠션{k}", (0.44, 0.07, 0.56), (x, top + 0.44, z), MAT["cushion"], rest, bevel=0.025, rot=(0, 0, math.radians(d)), interior=1)
        x, z = polar(Rc - 0.1, d)
        box(f"등받이{k}", (0.07, 0.4, 0.56), (x, top + 0.72, z), MAT["cushion"], rest, bevel=0.025, rot=(0, 0, math.radians(d)), interior=1)
    cylinder("탁자판", 0.42, 0.04, (0, top + 0.72, 0), MAT["teak"], "h", rest, verts=48, interior=1)
    cylinder("탁자다리", 0.05, 0.7, (0, top + 0.35, 0), MAT["steel"], "h", rest, verts=16, interior=1)
    heat = group("온열기", root, interior=1, label="온열기")
    x, z = polar(Rc - 0.15, 180)
    box("온열기_몸", (0.16, 0.55, 0.6), (x, top + 0.95, z), MAT["heater"], heat, bevel=0.02, interior=1)
    kit = group("구급함", root, interior=1, label="구급함")
    x, z = polar(Rc - 0.1, 135)
    box("구급함_몸", (0.16, 0.38, 0.46), (x, top + 1.4, z), material("구급_빨강", 0xDC2626, rough=0.4), kit, bevel=0.02, rot=(0, 0, math.radians(135)), interior=1)
    bat = group("태양광 배터리", root, interior=1, label="태양광 배터리")
    for i in range(3):
        box(f"배터리{i}", (0.6, 0.34, 0.7), (-1.3 + i * 0.68, -0.05, 0.9), MAT["battery"], bat, bevel=0.03, interior=1)
    tank = group("식수 탱크", root, interior=1, label="식수 탱크")
    cylinder("식수탱크_몸", 0.32, 1.1, (0.9, -0.05, -0.9), material("식수_하늘", 0x7DD3FC, rough=0.3), "x", tank, interior=1)
    return root


# ── 3. 부유물 수거 무인선 (쌍동선 · 사람이 타지 않음) ─────────────────────
# 구성 참고: 트윈쉽스 홈페이지 렌더링(짙은 회색 선체 + 청록 띠 · 곧게 선 뱃머리 · 두 선체 사이 경사 컨베이어 ·
# 가운데 상부 구조 + 높은 센서 마스트 · 뒤쪽 유리벽 수거함)과 실제 수거선(The Ocean Cleanup Interceptor: 유도 펜스 → 컨베이어 →
# 셔틀 벨트 → 수거통 여러 개). 치수 · 세부는 학습용 가정.
def debris_drone():
    root = group("debris_drone")
    q = full(HULLS["debris_drone"])
    dark = material("무인선_짙은회색", 0x3A4249, rough=0.38, coat=0.45)
    light = material("무인선_밝은회색", 0xD3D8DB, rough=0.35, coat=0.4)
    teal = material("무인선_청록", 0x13A89A, rough=0.35, coat=0.5)
    clear = material("유리_투명", 0x9DB7C2, rough=0.04, coat=1.0, alpha=0.28)
    bin_mat = material("수거통", 0x2F5D4A, rough=0.6)
    status = material("상태등_청록", 0x22D3C5, emit=2.0)
    junk = [
        MAT["bottle_blue"], MAT["bottle_white"], MAT["orange"], MAT["yellow"],
        material("페트병_초록", 0x4CAF6A, rough=0.15, alpha=0.75),
        material("캔", 0xB83227, rough=0.3, metal=0.7),
        material("비닐", 0xDDE6EA, rough=0.6),
    ]
    rnd = random.Random(7)  # 쓰레기 자리를 매번 같게(다시 만들어도 모형이 바뀌지 않게)
    MAT["usv_dark"], MAT["usv_light"], MAT["usv_teal"] = dark, light, teal
    off = HULLS["debris_drone"]["spacing"]  # 선체 간격(hulls.json, 웹 도면과 같은 값)

    def litter(name, n, area, y, parent, size=1.0, **props):
        """쓰레기 n 개: 병(원기둥)과 비닐 · 스티로폼(납작한 상자)을 섞어 흩뿌림. area(i) → (x, z)"""
        for i in range(n):
            x, z = area(i)
            m = rnd.choice(junk)
            if rnd.random() < 0.65:
                b = cylinder(f"{name}{i}", rnd.uniform(0.04, 0.06) * size, rnd.uniform(0.18, 0.3) * size, (x, y, z), m, "x", parent, verts=10, **props)
                b.rotation_euler = (0, math.radians(90), rnd.uniform(0, math.pi))
            else:
                box(f"{name}{i}", (0.2 * size, 0.08, 0.16 * size), (x, y + 0.01, z), m, parent, bevel=0.025, rot=(0, 0, rnd.uniform(0, math.pi)), **props)

    for s in (1, -1):
        hull("debris_drone", f"선체_{s}", (0.55, 0.66), "nonskid", offset_z=s * off, parent=root, paints=("usv_dark", "usv_teal", "usv_light"))
        hull_text(f"번호_{s}", "JEJU CLEAN 01", -2.4, 0.74, off + side_z(q, -2.4, 0.74) + 0.012, s, size=0.22, parent=root)
        # 추진 포드(선체 아래 매단 전기 모터 + 프로펠러)
        box(f"포드받침_{s}", (0.5, 0.3, 0.06), (-4.2, -0.42, s * off), dark, root, bevel=0.02)
        tank_x(f"추진포드_{s}", 1.2, 0.19, (-4.25, -0.62, s * off), MAT["grey"], "x", root)
        propeller(f"프로펠러_{s}", (-4.95, -0.62, s * off), 0.27, root)
    Y = 1.15  # 가로 갑판 윗면(선체 갑판과 거의 같은 높이)

    # 두 선체를 잇는 가로 구조(뒤 2/3). 앞쪽은 비워 두 선체 사이로 컨베이어가 물까지 내려감
    # 폭은 두 선체 가운데선까지만(선체 옆면 · 글자를 덮지 않게)
    profile_solid("가로구조", [(-5.0, 0), (0.7, 0), (1.05, 0.3), (1.05, 0.45), (-5.0, 0.45)], 2 * off, Y - 0.45, light, root, bevel=0.04, shell=1)
    box("가로구조_아래", (6.0, 0.06, 2 * off), (-2.0, Y - 0.47, 0), dark, root, shell=1)
    box("갑판", (6.0, 0.03, 4.95), (-1.98, Y + 0.015, 0), MAT["nonskid"], root, shell=1)

    # 경사 컨베이어: 두 선체 사이 물속에서 상부 구조 앞 구멍까지(돌기 달린 벨트 · 높은 옆벽 · 롤러). 위에 걷어 올린 쓰레기
    belt = group("수거 컨베이어", root, label="수거 컨베이어")
    bx0, by0, bx1, by1 = 4.35, -0.35, 0.35, Y + 1.25  # 물속 아래 끝 → 위 끝
    blen = math.hypot(bx0 - bx1, by1 - by0)
    slope = (by1 - by0) / (bx0 - bx1)
    belt.location = V((bx0 + bx1) / 2, (by0 + by1) / 2, 0)
    belt.rotation_euler = (0, math.atan(slope), 0)
    bw = 1.7
    box("벨트", (blen, 0.06, bw), (0, 0, 0), MAT["rubber"], belt)
    for i in range(int(blen / 0.32)):
        box(f"돌기{i}", (0.04, 0.09, bw - 0.06), (-blen / 2 + 0.16 + i * 0.32, 0.07, 0), MAT["steel"], belt)
    for s in (1, -1):
        box(f"옆벽{s}", (blen + 0.1, 0.62, 0.06), (0, 0.2, s * (bw / 2 + 0.1)), light, belt, bevel=0.015)
        box(f"옆벽테{s}", (blen + 0.1, 0.06, 0.13), (0, 0.53, s * (bw / 2 + 0.1)), dark, belt, bevel=0.01)
        box(f"아래틀{s}", (blen, 0.16, 0.1), (0, -0.12, s * (bw / 2 - 0.12)), MAT["frame"], belt)
    for x in (-blen / 2 + 0.1, blen / 2 - 0.1):
        cylinder(f"롤러{x:+.1f}", 0.11, bw + 0.12, (x, -0.02, 0), MAT["steel"], "z", belt)
    box("구동모터", (0.42, 0.3, 0.3), (-blen / 2 + 0.3, 0.12, bw / 2 + 0.3), dark, belt, bevel=0.03)
    litter("벨트쓰레기", 110, lambda i: (rnd.uniform(-blen / 2 + 0.5, blen / 2 - 0.4), rnd.uniform(-0.72, 0.72)), 0.09, belt)

    # 컨베이어 들어올림: 선체 안쪽 벽에서 옆벽을 잡은 팔 + 비스듬한 유압 실린더(내리면 아래 끝이 물에 잠김)
    lift_g = group("컨베이어 들어올림", root)
    ax = 3.0
    cy = by0 + (bx0 - ax) * slope + 0.3  # 이 자리 옆벽 가운데 높이
    for s in (1, -1):
        wall = off - half_breadth(q, ax / q["length"] + 0.5)
        box(f"받침팔{s}", (0.18, 0.12, wall - 0.95), (ax, cy, s * (0.95 + wall) / 2), dark, lift_g, bevel=0.02)
        tube(f"실린더{s}", [(ax - 0.9, deck_at(q, ax - 0.9) - 0.1, s * (wall - 0.08)), (ax - 0.1, cy + 0.12, s * (wall - 0.08))], 0.055, dark, lift_g)
        tube(f"피스톤{s}", [(ax - 0.15, cy + 0.1, s * (wall - 0.08)), (ax + 0.05, cy + 0.02, s * (wall - 0.08))], 0.026, MAT["steel"], lift_g)
    for s in (1, -1):  # 가로 구조 앞 끝에서 컨베이어 위쪽을 받치는 기둥
        tube(f"컨베이어기둥{s}", [(1.0, Y, s * 0.98), (1.0, by0 + (bx0 - 1.0) * slope - 0.14, s * 0.98)], 0.05, MAT["frame"], lift_g)

    # 상부 구조: 밝은 회색 각진 덩어리(앞에 컨베이어가 들어가는 구멍) · 짙은 창 띠 · 넓은 지붕판
    house = group("상부 구조", root, shell=1)
    hx0, hx1, hw, hh = -1.6, 1.1, 3.1, 2.0
    body = profile_solid("상부_벽", [(hx0, 0), (hx1, 0), (hx1, 1.15), (hx1 - 0.45, hh), (hx0, hh)], hw, Y, light, house, bevel=0.04, shell=1)
    cutters = [box("칼_컨베이어", (1.1, 1.15, 2.1), (1.05, Y + 1.02, 0), None)]
    for s in (1, -1):
        for x in (-1.05, 0.05):
            cutters.append(box(f"칼_창{x}{s}", (0.85, 0.55, 0.3), (x, Y + 1.45, s * hw / 2), None))
            box(f"창{x}{s}", (0.85, 0.55, 0.02), (x, Y + 1.45, s * (hw / 2 - 0.05)), MAT["glass"], house, shell=1)
    cut_windows(body, cutters)
    box("구멍안쪽", (0.05, 1.1, 2.05), (0.52, Y + 1.02, 0), dark, house, shell=1)  # 구멍 안을 어둡게(속이 비어 보이게)
    for s in (1, -1):
        box(f"청록띠{s}", (hx1 - hx0 - 0.1, 0.09, 0.02), ((hx0 + hx1) / 2, Y + 0.3, s * (hw / 2 + 0.012)), teal, house, shell=1)
        vent(f"환기구{s}", hx0 + 0.45, Y + 0.75, s * hw / 2, s, house, w=0.36, hgt=0.24)
        sphere(f"현등{s}", 0.06, (hx1 - 0.2, Y + 1.25, s * (hw / 2 + 0.04)), MAT["green_light"] if s > 0 else MAT["red_light"], root)
    box("뒷문", (0.04, 1.7, 0.75), (hx0 - 0.01, Y + 0.87, -0.85), dark, house, bevel=0.01, shell=1)
    sym("door", hx0, Y, -0.85, root, w=0.75, facing=180)
    box("뒷문손잡이", (0.05, 0.04, 0.14), (hx0 - 0.04, Y + 0.9, -0.6), MAT["steel"], house, shell=1)
    box("지붕판", (hx1 - hx0 + 0.5, 0.1, hw + 0.4), ((hx0 + hx1) / 2 + 0.1, Y + hh + 0.07, 0), light, house, bevel=0.03, shell=1)
    box("지붕테", (hx1 - hx0 + 0.52, 0.06, hw + 0.42), ((hx0 + hx1) / 2 + 0.1, Y + hh, 0), dark, house, bevel=0.01, shell=1)

    # 센서 마스트(사람 대신 배를 모는 눈): 레이더 · 카메라 · 라이다 · 위성 안테나 · 상태등
    mast = group("자율운항 센서", root, label="자율운항 센서")
    my, mx = Y + hh + 0.12, -0.4
    box("마스트받침", (0.7, 0.35, 0.7), (mx, my + 0.17, 0), dark, mast, bevel=0.04)
    cylinder("마스트", 0.08, 2.1, (mx, my + 1.35, 0), MAT["steel"], "h", mast, verts=16)
    cylinder("레이더받침", 0.13, 0.2, (mx, my + 0.9, 0), MAT["white"], "h", mast)
    box("레이더", (1.6, 0.08, 0.18), (mx, my + 1.05, 0), MAT["rubber"], mast, bevel=0.02)
    box("카메라팔", (0.12, 0.08, 1.3), (mx, my + 1.65, 0), dark, mast, bevel=0.01)
    for s in (1, -1):
        box(f"카메라{s}", (0.24, 0.16, 0.18), (mx + 0.08, my + 1.76, s * 0.6), dark, mast, bevel=0.02)
        cylinder(f"렌즈{s}", 0.05, 0.03, (mx + 0.21, my + 1.76, s * 0.6), MAT["glass"], "x", mast)
    cylinder("상태등", 0.1, 0.1, (mx, my + 2.1, 0), status, "h", mast)
    cylinder("라이다", 0.12, 0.17, (mx, my + 2.3, 0), MAT["rubber"], "h", mast)
    cylinder("라이다창", 0.122, 0.05, (mx, my + 2.3, 0), MAT["glass"], "h", mast)
    sphere("마스트등", 0.06, (mx, my + 2.48, 0), MAT["white_light"], mast)
    sphere("위성돔", 0.24, (hx0 + 0.45, my - 0.05, 1.0), MAT["white"], mast, hemi=True)
    for z in (-0.9, -0.55):
        cylinder(f"GPS{z}", 0.07, 0.06, (hx0 + 0.4, my + 0.05, z), MAT["white"], "h", mast)
        cylinder(f"GPS대{z}", 0.015, 0.1, (hx0 + 0.4, my - 0.03, z), MAT["steel"], "h", mast)
    sphere("앞카메라돔", 0.12, (hx1 + 0.3, my - 0.2, 0), MAT["glass"], mast)
    cylinder("앞카메라대", 0.03, 0.12, (hx1 + 0.3, my - 0.07, 0), dark, "h", mast)
    eyes = group("선수 카메라", root)  # 뱃머리 양쪽 가까운 거리 카메라
    for s in (1, -1):
        dy_ = deck_at(q, 3.7)
        cylinder(f"선수카메라대{s}", 0.04, 0.5, (3.7, dy_ + 0.25, s * off), MAT["steel"], "h", eyes, verts=12)
        box(f"선수카메라{s}", (0.22, 0.14, 0.16), (3.75, dy_ + 0.55, s * off), dark, eyes, bevel=0.02)
        cylinder(f"선수렌즈{s}", 0.045, 0.03, (3.87, dy_ + 0.55, s * off), MAT["glass"], "x", eyes)

    # 유리벽 수거함(뒤 우현): 걷어 올린 쓰레기가 셔틀 벨트를 타고 수거통 6개에 나뉘어 담김 — 밖에서 보임
    hop = group("수거함", root, label="수거함 (유리벽)")
    px0, px1, pz0, pz1, ph = -4.65, -1.6, 0.05, 2.35, 1.75
    pxm, pzm = (px0 + px1) / 2, (pz0 + pz1) / 2
    box("수거함_바닥", (px1 - px0, 0.08, pz1 - pz0), (pxm, Y + 0.04, pzm), dark, hop)
    for i in range(4):
        x = px0 + (px1 - px0) * i / 3
        for z in (pz0, pz1):
            box(f"기둥{i}{z}", (0.08, ph, 0.08), (x, Y + ph / 2, z), MAT["frame"], hop, bevel=0.01)
    box("기둥끝", (0.08, ph, 0.08), (px0, Y + ph / 2, pzm), MAT["frame"], hop, bevel=0.01)
    gh = ph - 0.1
    for z in (pz0, pz1):
        box(f"유리옆{z}", (px1 - px0, gh, 0.02), (pxm, Y + 0.05 + gh / 2, z), clear, hop)
        box(f"아래띠{z}", (px1 - px0, 0.14, 0.04), (pxm, Y + 0.07, z), dark, hop)
    box("유리뒤", (0.02, gh, pz1 - pz0), (px0, Y + 0.05 + gh / 2, pzm), clear, hop)
    box("유리앞", (0.02, gh, pz1 - hw / 2), (px1, Y + 0.05 + gh / 2, (pz1 + hw / 2) / 2), clear, hop)  # 상부 구조 옆으로 튀어나온 부분
    box("수거함_지붕", (px1 - px0 + 0.2, 0.1, pz1 - pz0 + 0.2), (pxm, Y + ph + 0.05, pzm), light, hop, bevel=0.03)
    box("수거함_지붕테", (px1 - px0 + 0.22, 0.05, pz1 - pz0 + 0.22), (pxm, Y + ph - 0.01, pzm), dark, hop)
    for i, x in enumerate((-4.15, -3.13, -2.11)):
        for z in (0.62, 1.78):
            box(f"수거통{i}{z}", (0.86, 0.9, 0.9), (x, Y + 0.08 + 0.45, z), bin_mat, hop, bevel=0.02)
            box(f"수거통테{i}{z}", (0.9, 0.05, 0.94), (x, Y + 1.0, z), MAT["frame"], hop)
            litter(f"통쓰레기{i}{z}_", 7, lambda k, x=x, z=z: (x + rnd.uniform(-0.3, 0.3), z + rnd.uniform(-0.3, 0.3)), Y + 1.06, hop, size=0.8)
    box("셔틀벨트", (px1 - px0 - 0.25, 0.05, 0.42), (pxm + 0.1, Y + 1.38, 1.2), MAT["rubber"], hop)
    for z in (0.97, 1.43):
        box(f"셔틀레일{z}", (px1 - px0 - 0.2, 0.12, 0.04), (pxm + 0.1, Y + 1.4, z), MAT["grey"], hop)
    for x in (-4.3, -3.1, -1.9):
        tube(f"셔틀걸이{x}", [(x, Y + 1.46, 1.2), (x, Y + ph, 1.2)], 0.02, MAT["steel"], hop)
    litter("셔틀쓰레기", 6, lambda k: (rnd.uniform(-4.2, -2.0), 1.2 + rnd.uniform(-0.12, 0.12)), Y + 1.42, hop, size=0.7)

    # 수소 탱크(뒤 좌현): 받침대 위에 누운 탱크 2개 + 상부 구조로 가는 배관
    tanks = group("수소 탱크", root, label="수소 탱크")
    for z in (-0.75, -1.7):
        for x in (-4.0, -2.4):
            box(f"받침{z}{x}", (0.14, 0.32, 0.78), (x, Y + 0.16, z), dark, tanks, bevel=0.02)
        tank_x(f"수소탱크{z}", 2.6, 0.33, (-3.2, Y + 0.48, z), MAT["white"], "x", tanks)
        for x in (-4.15, -2.25):
            cylinder(f"탱크띠{z}{x}", 0.335, 0.1, (x, Y + 0.48, z), MAT["hydrogen"], "x", tanks)
        tube(f"수소배관{z}", [(-1.9, Y + 0.6, z), (-1.75, Y + 0.6, z), (-1.75, Y + 0.95, z), (hx0, Y + 0.95, z)], 0.025, MAT["steel"], tanks)
    hatch("갑판해치", -4.3, Y + 0.03, -1.2, 0.7, 0.6, root)

    # 난간: 양쪽 바깥 가장자리(앞 선체 갑판까지) + 선미. 선체 갑판 · 가로 갑판 높이를 따라감
    h_at = lambda x: Y if x < 1.05 else deck_at(q, x)
    edge = lambda x: 2.45 if x < 1.05 else off + gunwale(q, x) - 0.12
    xs = [3.9, 3.0, 2.1, 1.2, 0.2, -0.9, -2.0, -3.1, -4.2, -4.9]
    path = [(x, edge(x)) for x in xs] + [(-4.9, 1.2), (-4.9, 0.0), (-4.9, -1.2)] + [(x, -edge(x)) for x in reversed(xs)]
    railing("난간", path, h_at, 1.0, root)
    for s in (1, -1):
        cleat(f"앞계선주{s}", 3.0, deck_at(q, 3.0), s * off, root)
        cleat(f"뒤계선주{s}", -4.6, Y + 0.02, s * 1.9, root)
        hatch(f"앞해치{s}", 1.9, deck_at(q, 1.9) - 0.02, s * off, 0.5, 0.6, root)
    sphere("선미등", 0.05, (-4.98, Y + 0.3, 0), MAT["white_light"], root)

    # 쓰레기를 컨베이어 입구로 모으는 V자 유도 펜스(물에 뜬 노란 관 + 부표) + 떠 있는 쓰레기 (도면에는 안 그림)
    fence = group("유도 펜스", root, label="유도 펜스", noDrawing=1)
    for s in (1, -1):
        tube(f"펜스_{s}", [(4.7, 0.05, s * 1.0), (6.6, 0.05, s * 2.3), (8.6, 0.05, s * 3.4)], 0.13, MAT["yellow"], fence, noDrawing=1)
        for i in range(3):
            sphere(f"펜스부표_{s}{i}", 0.17, (5.4 + i * 1.2, 0.1, s * (1.5 + i * 0.75)), MAT["orange"], fence, noDrawing=1)
    litter("물쓰레기", 22, lambda i: (lambda x: (x, rnd.uniform(-1, 1) * (0.7 + (x - 4.4) * 0.6)))(rnd.uniform(4.4, 7.6)), 0.02, fence, noDrawing=1)

    # 안쪽(내부 보기): 선체 안 수소 연료전지 · 배터리, 상부 구조 안 자율운항 제어기
    box("수소 연료전지", (2.0, 0.45, 0.6), (-2.6, 0.35, off), MAT["fuelcell"], root, bevel=0.03, interior=1, label="수소 연료전지")
    box("배터리", (2.0, 0.42, 0.6), (-2.6, 0.35, -off), MAT["battery"], root, bevel=0.03, interior=1, label="배터리")
    ctrl = group("자율운항 제어기", root, interior=1, label="자율운항 제어기")
    for z in (-1.0, -0.35):
        box(f"제어함{z}", (0.5, 1.4, 0.55), (-1.2, Y + 0.7, z), MAT["motor"], ctrl, bevel=0.02, interior=1)
        box(f"제어화면{z}", (0.02, 0.3, 0.4), (-0.94, Y + 1.1, z), MAT["battery"], ctrl, interior=1)
    return root


# ── 4. 해상풍력 인력이송선 (수소 수중익 쌍동선) ─────────────────────────
# 구성 참고: 트윈쉽스 홈페이지 렌더링(짙은 회색 선체 + 청록 띠 · 각진 상부 구조 · 앞쪽 높은 조타실 · 창 너머 수소 탱크 ·
# 크고 네모난 선수 방현재 · T자 수중익)과 실제 CTV(Artemis EF-24: 조타실에서 선수 방현재가 보이게, 앞 갑판 작업 공간). 치수 · 세부는 학습용 가정.
def wind_ctv():
    root = group("wind_ctv")
    q = full(HULLS["wind_ctv"])
    dark = material("CTV_짙은회색", 0x3A4249, rough=0.38, coat=0.45)
    black = material("CTV_선저", 0x171B20, rough=0.6)
    light = material("CTV_밝은회색", 0xD3D8DB, rough=0.35, coat=0.4)
    teal = material("CTV_청록", 0x13A89A, rough=0.35, coat=0.5)
    clear = material("유리_투명", 0x9DB7C2, rough=0.04, coat=1.0, alpha=0.3)
    MAT["ctv_dark"], MAT["ctv_black"], MAT["ctv_teal"] = dark, black, teal
    lift = 1.5  # 수중익으로 선체를 물 위로 들어 올린 높이(항주 자세 — 날개 기둥이 드러나게)
    off = HULLS["wind_ctv"]["spacing"]  # 선체 간격(hulls.json, 웹 도면과 같은 값)
    for s in (1, -1):
        hull("wind_ctv", f"선체_{s}", (0.95, 1.12), "tread_plate", offset_z=s * off, lift=lift, parent=root, paints=("ctv_black", "ctv_teal", "ctv_dark"))
        t = hull_text(f"번호_{s}", "JEJU WIND 01", -3.0, lift + 0.55, off + side_z(q, -3.0, 0.55) + 0.012, s, size=0.36, parent=root)
        t.data.materials[0] = material("글자_흰색", 0xF4F7F7, rough=0.4)
    Y = lift + 1.7  # 가로 갑판 윗면

    # 두 선체를 잇는 가로 구조(각진 앞머리) + 앞 갑판(다이아몬드 철판)
    profile_solid("가로구조", [(-9.4, 0), (8.0, 0), (9.0, 0.42), (9.0, 0.6), (-9.4, 0.6)], 7.0, Y - 0.6, dark, root, bevel=0.04, shell=1)
    box("앞갑판", (4.2, 0.04, 6.4), (6.7, Y + 0.02, 0), MAT["tread_plate"], root, shell=1)
    box("뒤갑판", (5.4, 0.04, 6.6), (-6.7, Y + 0.02, 0), MAT["tread_plate"], root, shell=1)

    # 객실: 각진 밝은 회색 덩어리. 뒤쪽 칸은 수소 탱크 저장실(투명 창 너머로 탱크가 보임), 앞쪽은 승객석(짙은 창)
    house = group("객실", root, shell=1)
    cx0, cx1, cw, ch = -3.8, 4.6, 6.4, 2.4
    cabin = profile_solid("객실_벽", [(cx0, 0), (cx1, 0), (cx1, 0.75), (cx1 - 1.1, ch), (cx0, ch)], cw, Y, light, house, bevel=0.05, shell=1)
    cutters = []
    for s in (1, -1):
        for x in (-3.0, -1.95, -0.9):  # 수소 저장실 큰 창
            cutters.append(box(f"칼_탱크창{x}{s}", (0.95, 1.3, 0.3), (x, Y + 1.25, s * cw / 2), None))
            box(f"탱크창{x}{s}", (0.95, 1.3, 0.02), (x, Y + 1.25, s * (cw / 2 - 0.05)), clear, house, shell=1)
        for x in (0.45, 1.5, 2.55):  # 승객석 창
            cutters.append(box(f"칼_객실창{x}{s}", (0.95, 0.85, 0.3), (x, Y + 1.5, s * cw / 2), None))
            box(f"객실창{x}{s}", (0.95, 0.85, 0.02), (x, Y + 1.5, s * (cw / 2 - 0.05)), MAT["glass"], house, shell=1)
    ang = math.atan2(ch - 0.75, 1.1)
    for z in (-1.9, 0.0, 1.9):  # 객실 앞 비스듬한 창
        mid = (cx1 - 0.55, Y + 0.75 + (ch - 0.75) / 2)
        n = (math.cos(math.pi / 2 - ang), math.sin(math.pi / 2 - ang))
        cutters.append(box(f"칼_앞창{z}", (0.3, 1.1, 1.7), (mid[0], mid[1], z), None, rot=(0, -(math.pi / 2 - ang), 0)))
        box(f"앞창{z}", (0.02, 1.1, 1.7), (mid[0] - n[0] * 0.04, mid[1] - n[1] * 0.04, z), MAT["glass"], house, rot=(0, -(math.pi / 2 - ang), 0), shell=1)
    cut_windows(cabin, cutters)
    for s in (1, -1):  # 옆면 청록 사선 띠 · 창틀 띠
        box(f"청록띠{s}", (7.2, 0.16, 0.02), (0.6, Y + 0.38, s * (cw / 2 + 0.012)), teal, house, rot=(0, math.radians(-4), 0), shell=1)
        box(f"아래띠{s}", (cx1 - cx0, 0.3, 0.02), ((cx0 + cx1) / 2, Y + 0.15, s * (cw / 2 + 0.008)), dark, house, shell=1)
        vent(f"환기구{s}", cx0 + 0.35, Y + 0.6, s * cw / 2, s, house, w=0.36, hgt=0.24)
    box("뒷문", (0.04, 1.95, 0.95), (cx0 - 0.01, Y + 1.0, 0.9), dark, house, bevel=0.01, shell=1)
    sym("door", cx0, Y, 0.9, root, w=0.95, facing=180)
    box("뒷문창", (0.02, 0.5, 0.6), (cx0 - 0.03, Y + 1.5, 0.9), MAT["glass"], house, shell=1)

    # 조타실: 객실 위 앞쪽 높은 곳. 둘러싼 검은 창 띠 + 앞으로 튀어나온 차양 지붕
    whx0, whx1, ww, wh = 0.7, 4.0, 4.6, 1.5
    wy = Y + ch
    whb = profile_solid("조타실_벽", [(whx0, 0), (whx1, 0), (whx1, 0.35), (whx1 - 0.45, wh), (whx0, wh)], ww, wy, light, house, bevel=0.04, shell=1)
    cutters = []
    a2 = math.atan2(wh - 0.35, 0.45)
    for z in (-1.5, 0.0, 1.5):
        mid = (whx1 - 0.22, wy + 0.35 + (wh - 0.35) / 2)
        cutters.append(box(f"칼_조타앞창{z}", (0.3, 0.95, 1.4), (mid[0], mid[1], z), None, rot=(0, -(math.pi / 2 - a2), 0)))
        box(f"조타앞창{z}", (0.02, 0.95, 1.4), (mid[0] - 0.04, mid[1], z), MAT["glass"], house, rot=(0, -(math.pi / 2 - a2), 0), shell=1)
    for s in (1, -1):
        for x in (1.3, 2.5):
            cutters.append(box(f"칼_조타옆창{x}{s}", (1.05, 0.8, 0.3), (x, wy + 0.9, s * ww / 2), None))
            box(f"조타옆창{x}{s}", (1.05, 0.8, 0.02), (x, wy + 0.9, s * (ww / 2 - 0.05)), MAT["glass"], house, shell=1)
    cut_windows(whb, cutters)
    box("조타실_차양지붕", (whx1 - whx0 + 0.5, 0.12, ww + 0.3), ((whx0 + whx1) / 2 + 0.25, wy + wh + 0.06, 0), dark, house, bevel=0.03, shell=1)
    for s in (1, -1):
        sphere(f"현등{s}", 0.07, (whx1 - 0.3, wy + 0.6, s * (ww / 2 + 0.05)), MAT["green_light"] if s > 0 else MAT["red_light"], root)

    # 마스트: 레이더 · 위성 안테나 · 마스트등 · 탐조등 · 경적
    mast = group("마스트", root)
    my = wy + wh + 0.12
    box("마스트받침", (0.5, 0.5, 0.5), (1.8, my + 0.25, 0), light, mast, bevel=0.04)
    cylinder("마스트", 0.06, 1.6, (1.8, my + 1.3, 0), MAT["steel"], "h", mast, verts=16)
    box("레이더", (1.9, 0.08, 0.2), (1.8, my + 0.85, 0), MAT["rubber"], mast, bevel=0.02)
    cylinder("레이더받침", 0.14, 0.22, (1.8, my + 0.68, 0), MAT["white"], "h", mast, verts=24)
    sphere("위성안테나", 0.22, (1.0, my + 0.22, 1.2), MAT["white"], mast, hemi=True)
    sphere("마스트등", 0.07, (1.8, my + 2.15, 0), MAT["white_light"], mast)
    for s in (1, -1):
        cylinder(f"탐조등몸{s}", 0.12, 0.26, (whx1 + 0.05, my + 0.18, s * 1.6), MAT["white"], "x", mast)
        cylinder(f"탐조등유리{s}", 0.1, 0.02, (whx1 + 0.19, my + 0.18, s * 1.6), MAT["lamp"], "x", mast)
        cylinder(f"안테나{s}", 0.012, 1.5, (1.0, my + 0.75, s * 1.8), MAT["frame"], "h", mast, verts=8)
    cylinder("경적", 0.06, 0.3, (whx1, my + 0.12, 0.6), MAT["steel"], "x", mast)

    # 객실 지붕 난간(조타실 뒤) · 사다리
    railing("지붕난간", rect_path(cx0 + 0.2, whx0 - 0.1, -cw / 2 + 0.2, cw / 2 - 0.2, 1.1), lambda x: wy, 0.95, root)
    for z in (-2.2, -1.75):
        tube(f"지붕사다리{z}", [(cx0 - 0.08, Y, z), (cx0 - 0.08, wy + 0.9, z)], 0.022, MAT["steel"], root)
    for i in range(1, 7):
        tube(f"지붕사다리칸{i}", [(cx0 - 0.08, Y + i * 0.38, -2.2), (cx0 - 0.08, Y + i * 0.38, -1.75)], 0.016, MAT["steel"], root)
    sym("ladder", cx0 - 0.08, Y, -1.975, root, w=0.45, facing=180)

    # 선수 방현재: 풍력 발전기 기둥에 배를 밀어 붙이는 크고 네모난 고무 덩어리(바둑판 블록) — 배에서 가장 앞
    bumper = group("선수 방현재", root, label="선수 방현재")
    fx = 9.55
    box("방현재몸", (1.0, 1.7, 6.2), (fx, Y - 0.35, 0), MAT["rubber"], bumper, bevel=0.06)
    blk = material("방현재블록", 0x111418, rough=0.85)
    for r_ in range(4):
        for c in range(13):
            box(f"블록{r_}_{c}", (0.14, 0.36, 0.42), (fx + 0.55, Y - 1.05 + r_ * 0.43, -2.88 + c * 0.48), blk, bumper, bevel=0.03)
    for s in (1, -1):  # 승선문: 방현재 위 좌우 난간, 가운데는 터서 발전기 사다리로 건너감
        railing(f"승선문난간{s}", [(6.0, s * 3.0), (7.6, s * 3.0), (8.7, s * 2.4), (8.85, s * 0.7)], lambda x: Y, 1.05, root)
    for s in (1, -1):
        hatch(f"앞해치{s}", 6.6, Y + 0.04, s * 1.3, 0.6, 0.6, root)
        cleat(f"앞계선주{s}", 8.3, Y + 0.04, s * 2.6, root)

    # 뒤 갑판: 작은 갑판 크레인 · 구명뗏목 통 · 짐 상자 · 계선주 · 난간
    deckg = group("뒤갑판장비", root)
    crane = group("갑판 크레인", root, label="갑판 크레인")
    kx, kz = -5.2, -2.4
    cylinder("크레인받침", 0.3, 0.15, (kx, Y + 0.1, kz), dark, "h", crane, verts=24)
    cylinder("크레인기둥", 0.16, 1.3, (kx, Y + 0.8, kz), MAT["yellow"], "h", crane, verts=20)
    boom_ang = math.radians(28)
    box("크레인팔", (2.6, 0.18, 0.18), (kx + 1.2 * math.cos(boom_ang), Y + 1.45 + 1.2 * math.sin(boom_ang), kz), MAT["yellow"], crane, bevel=0.02, rot=(0, -boom_ang, 0))
    tip_ = (kx + 2.45 * math.cos(boom_ang), Y + 1.45 + 2.45 * math.sin(boom_ang), kz)
    tube("크레인줄", [tip_, (tip_[0], Y + 0.9, kz)], 0.01, MAT["frame"], crane)
    box("크레인갈고리", (0.1, 0.18, 0.06), (tip_[0], Y + 0.82, kz), MAT["steel"], crane, bevel=0.01)
    for s in (1, -1):
        box(f"뗏목받침{s}", (1.2, 0.2, 0.7), (-8.6, Y + 0.12, s * 2.6), dark, deckg, bevel=0.02)
        tank_x(f"구명뗏목{s}", 1.1, 0.3, (-8.6, Y + 0.48, s * 2.6), MAT["liferaft"], "x", deckg)
        sym("liferaft", -8.6, Y + 0.48, s * 2.6, root, w=0.6, l=1.1)
        cleat(f"뒤계선주{s}", -9.1, Y + 0.04, s * 3.0, deckg)
    box("짐상자", (1.0, 0.7, 0.8), (-6.8, Y + 0.39, 1.9), MAT["orange"], deckg, bevel=0.04)
    rubber_mat("매트", (3.0, 3.2), (-7.0, Y + 0.05, 0), deckg)
    railing("뒤갑판난간", [(cx0 - 0.2, 3.35), (-6.5, 3.35), (-9.3, 3.35), (-9.3, 1.1), (-9.3, -1.1), (-9.3, -3.35), (-6.5, -3.35), (cx0 - 0.2, -3.35)], lambda x: Y, 1.0, root)

    # 수중익: 선체마다 세운 날씬한 기둥 + 두 선체를 잇는 T자 날개(앞 · 뒤). 뒤 기둥 아래 전기 추진 포드
    foils = group("수중익", root, label="수중익")
    for x, span in ((5.6, 6.6), (-6.8, 6.8)):
        box(f"날개{x}", (1.0, 0.1, span), (x, -0.95, 0), MAT["frame"], foils, bevel=0.045)
        box(f"날개뒷전{x}", (0.25, 0.05, span * 0.8), (x - 0.55, -0.95, 0), MAT["grey"], foils, bevel=0.02)  # 움직이는 플랩
        for s in (1, -1):
            box(f"기둥{x}{s}", (0.55, lift + 0.15, 0.1), (x, -0.95 + (lift + 0.15) / 2, s * off), MAT["frame"], foils, bevel=0.04)
            box(f"날개끝{x}{s}", (0.6, 0.25, 0.06), (x, -0.85, s * span / 2), MAT["frame"], foils, bevel=0.02)
    for s in (1, -1):
        tank_x(f"추진포드{s}", 1.4, 0.2, (-6.95, -0.95, s * off), MAT["grey"], "x", root)
        propeller(f"프로펠러{s}", (-7.8, -0.95, s * off), 0.32, root)

    # 물보라: 선체를 들어 올린 항주 자세는 물과 닿는 곳이 날개 기둥뿐이라, 그대로 두면 배가 공중에 뜬 것처럼 보임.
    # 기둥이 물을 가르는 자리에 납작한 거품 고리 + 뒤로 벌어지는 V 자 물결을 둠. 내부 보기(배를 들어 올림)에서는 숨기고 도면에서는 뺌
    spray = group("물보라", root, outsideOnly=1, noDrawing=1)
    foam = material("물보라", 0xF2F7F7, rough=0.9, alpha=0.6)
    for x in (5.6, -6.8):
        for s in (1, -1):
            r = torus(f"물보라고리{x}{s}", 0.3, 0.07, (x - 0.15, 0.03, s * off), foam, "x", spray)
            r.rotation_euler = (0, 0, 0)
            r.scale = (1.7, 1.0, 0.35)  # 배 길이 방향으로 길쭉하고 납작하게
            for side in (1, -1):
                wake_strip(f"물결{x}{s}{side}", x - 0.4, s * off, 4.5 if x > 0 else 6.0, side, foam, spray)

    # 수소 탱크(창 너머로 보임, 안쪽 표시 없음): 저장실 양쪽 벽에 누운 탱크 2단
    tanks = group("수소 탱크", root, label="수소 탱크 (저장실)")
    box("저장실_가운데벽", (3.3, 2.2, 0.08), (-1.95, Y + 1.1, 0), dark, tanks)  # 창 너머 탱크가 또렷하게 보이도록 어두운 뒷벽
    for s in (1, -1):
        box(f"탱크선반{s}", (3.2, 0.08, 0.8), (-1.95, Y + 0.55, s * 2.55), MAT["grey"], tanks, bevel=0.01)
        for y in (Y + 0.95, Y + 1.62):
            tank_x(f"수소탱크{s}{y:.1f}", 3.0, 0.3, (-1.95, y, s * 2.55), MAT["white"], "x", tanks)
            for x in (-3.0, -0.9):
                cylinder(f"탱크띠{s}{y:.1f}{x}", 0.305, 0.1, (x, y, s * 2.55), MAT["hydrogen"], "x", tanks)
        tube(f"수소배관{s}", [(-3.5, Y + 1.95, s * 2.55), (-0.3, Y + 1.95, s * 2.55), (-0.3, Y + 0.3, s * 2.55)], 0.025, MAT["steel"], tanks)

    # 안쪽(내부 보기): 승객석 · 조타석, 선체 안 연료전지 · 배터리
    seats = group("승객석", root, interior=1, label="승객석")
    for i, x in enumerate((0.3, 1.2, 2.1, 3.0)):
        for z in (-2.3, -1.6, 1.6, 2.3):
            seat(f"좌석{i}_{z}", x, Y, z, MAT["seat"], seats, interior=1)
    helm = group("조타실", root, interior=1, label="조타실")
    box("조타대", (0.6, 0.9, 3.4), (whx1 - 0.75, wy + 0.45, 0), MAT["seat"], helm, bevel=0.05, interior=1)
    for z in (-0.7, 0.7):
        seat(f"조타의자{z}", whx1 - 1.6, wy, z, MAT["motor"], helm, interior=1)
        box(f"화면{z}", (0.05, 0.35, 0.6), (whx1 - 0.55, wy + 1.05, z), MAT["glass"], helm, interior=1)
    for s in (1, -1):
        box(f"연료전지{s}", (3.0, 0.6, 0.9), (-4.0, lift + 0.35, s * off), MAT["fuelcell"], root, bevel=0.04, interior=1, **({"label": "수소 연료전지"} if s > 0 else {}))
        box(f"배터리{s}", (3.0, 0.55, 0.9), (1.0, lift + 0.3, s * off), MAT["battery"], root, bevel=0.04, interior=1, **({"label": "배터리"} if s > 0 else {}))
    return root


# ── 5. 전기추진 레저선 (하드톱 데이 크루저) ───────────────────────────────
# 구성 참고: 트윈쉽스 홈페이지 렌더링(흰 선체 · 곧게 선 뱃머리 · 앞 갑판 선베드 · 크게 기울어진 앞유리 · 선루프 하드톱 ·
# 선체 옆 가로로 긴 창 · 뒤 수영 발판)과 같은 크기의 실제 전기 보트(Optima e14 등 14m 급). 치수 · 세부는 학습용 가정.
def electric_yacht():
    root = group("electric_yacht")
    MAT["yacht_bottom"] = material("방오도료_짙은회색", 0x30363C, rough=0.7)
    MAT["yacht_boot"] = material("수선띠_검정", 0x1B2026, rough=0.4, coat=0.5)
    MAT["deck_white"] = material("갑판_흰색", 0xE6EAEA, rough=0.9, pbr="anti_skid_tiles", use_color=False)
    sunpad = material("선베드_짙은회색", 0x2E3338, rough=0.85, pbr="rough_linen", normal=0.8, use_color=False)
    pillow = material("베개_회색", 0x9AA3A8, rough=0.85, pbr="rough_linen", normal=0.8, use_color=False)
    charge = material("충전등_청록", 0x22D3C5, emit=2.0)
    hull_ob, q = hull("electric_yacht", "선체", (0.02, 0.08), "deck_white", parent=root, paints=("yacht_bottom", "yacht_boot", "white"))
    deck = lambda x: deck_at(q, x)
    yb = deck(-1.0)
    tip = q["length"] / 2

    def hull_window(name, x0, x1, y, h, segs):
        """선체 옆 창: 옆면 곡면을 따라 여러 조각으로 나눠 붙인 짙은 유리(뱃머리 쪽으로 좁아지는 선체에 딱 붙게)"""
        g = group(name, root, shell=1)
        for i in range(segs):
            xa, xb = x0 + (x1 - x0) * i / segs, x0 + (x1 - x0) * (i + 1) / segs
            za, zb = side_z(q, xa, y), side_z(q, xb, y)
            for s in (1, -1):
                box(f"{name}{i}_{s}", (math.hypot(xb - xa, zb - za) * 1.02, h, 0.012), ((xa + xb) / 2, y, s * ((za + zb) / 2 + 0.014)),
                    MAT["glass"], g, rot=(0, 0, math.atan2(-s * (zb - za), xb - xa)), shell=1)
        return g

    # 선실: 낮은 흰 벽 위에 크게 두른 짙은 유리(앞은 크게 기울어진 앞유리) + 선루프 하드톱
    house = group("선실", root, shell=1)
    profile_solid("선실_벽", [(-3.7, 0), (2.9, 0), (2.9, 0.1), (1.95, 0.46), (-3.7, 0.46)], 3.4, yb, MAT["white"], house, bevel=0.06, shell=1)
    gx0, gx1, gy0, gy1, gw = -3.5, 2.0, 0.42, 1.85, 3.3
    profile_solid("선실_유리", [(gx0, gy0), (gx1, gy0), (0.65, gy1), (gx0, gy1)], gw, yb, MAT["glass"], house, bevel=0.02, shell=1)
    rake = math.atan2(gy1 - gy0, gx1 - 0.65)
    rlen = math.hypot(gx1 - 0.65, gy1 - gy0)
    rmid = ((gx1 + 0.65) / 2, yb + (gy0 + gy1) / 2)
    for z, w in ((gw / 2 + 0.01, 0.1), (-gw / 2 - 0.01, 0.1), (0.0, 0.04)):  # 앞유리 기둥(양 끝 흰색) + 가운데 가는 틀
        box(f"앞유리기둥{z:+.2f}", (rlen, 0.07, w), (rmid[0], rmid[1], z), MAT["white"] if z else MAT["frame"], house, rot=(0, rake, 0), shell=1)
    for s in (1, -1):
        for x in (-0.9, -2.3):
            box(f"옆창틀{x}{s}", (0.06, gy1 - gy0, 0.03), (x, yb + (gy0 + gy1) / 2, s * (gw / 2 + 0.01)), MAT["frame"], house, shell=1)
        box(f"뒷문틀{s}", (0.03, gy1 - gy0, 0.05), (gx0 - 0.01, yb + (gy0 + gy1) / 2, s * 0.55), MAT["frame"], house, shell=1)
        vent(f"환기구_{s}", 1.2, yb + 0.22, s * 1.7, s, house, w=0.5, hgt=0.14)
    sym("door", gx0, yb + gy0, 0, root, w=1.1, facing=180)
    ht = yb + gy1 - 0.01
    profile_solid("하드톱", [(-4.0, 0), (0.95, 0), (0.62, 0.17), (-4.0, 0.17)], 3.6, ht, MAT["white"], house, bevel=0.04, shell=1)
    box("선루프틀", (1.95, 0.025, 1.65), (-0.55, ht + 0.18, 0), MAT["frame"], house, shell=1)
    box("선루프", (1.8, 0.03, 1.5), (-0.55, ht + 0.19, 0), MAT["glass"], house, bevel=0.01, shell=1)
    box("하드톱태양광", (1.7, 0.03, 2.9), (-2.85, ht + 0.185, 0), MAT["solar"], house, bevel=0.01, shell=1)
    for s in (1, -1):  # 하드톱 뒤 끝을 받치는 기둥
        box(f"하드톱기둥{s}", (0.1, ht - deck(-3.85), 0.1), (-3.85, (ht + deck(-3.85)) / 2, s * 1.62), MAT["white"], house, bevel=0.03, shell=1)
    cylinder("등마스트", 0.025, 0.45, (-3.6, ht + 0.4, 0), MAT["steel"], "h", root)
    sphere("마스트등", 0.06, (-3.6, ht + 0.65, 0), MAT["white_light"], root)
    cylinder("안테나", 0.012, 1.1, (-3.6, ht + 0.72, 0.5), MAT["frame"], "h", root, verts=8)

    # 선체 옆 창: 가운데 가로로 긴 창(앞 침실) + 뒤쪽 작은 네모 창 4개
    hull_window("옆긴창", 0.3, 3.1, 0.95, 0.2, 7)
    for i in range(4):
        x = -2.7 - i * 0.36
        hull_window(f"작은창{i}", x - 0.09, x + 0.09, 1.0, 0.18, 1)

    # 앞 갑판 선베드(짙은 회색) + 등받이 · 베개 + 양옆 손잡이
    fx = 4.1
    box("선베드", (2.4, 0.14, 2.0), (fx, deck(fx) + 0.08, 0), sunpad, root, bevel=0.06)
    box("선베드등받이", (0.32, 0.36, 2.0), (fx - 1.2, deck(fx - 1.2) + 0.24, 0), sunpad, root, bevel=0.08, rot=(0, math.radians(-14), 0))
    for z in (-0.5, 0.5):
        box(f"베개_{z}", (0.3, 0.1, 0.62), (fx - 0.92, deck(fx) + 0.21, z), pillow, root, bevel=0.04)
    for s in (1, -1):
        z = s * 1.2
        tube(f"선베드손잡이{s}", [(fx - 0.9, deck(fx - 0.9), z), (fx - 0.85, deck(fx - 0.9) + 0.1, z), (fx + 0.9, deck(fx + 0.9) + 0.1, z), (fx + 0.95, deck(fx + 0.9), z)], 0.018, MAT["steel"], root)

    # 뱃머리: 난간 없이 매끈하게. 닻 롤러 · 체인 해치 · 현등
    cylinder("닻롤러", 0.06, 0.25, (tip + 0.08, deck(tip) + 0.05, 0), MAT["steel"], "z", root)
    box("닻", (0.12, 0.35, 0.3), (tip + 0.18, deck(tip) - 0.2, 0), MAT["steel"], root, bevel=0.03)
    hatch("체인해치", 5.9, deck(5.9), 0, 0.45, 0.5, root)
    for s in (1, -1):
        sphere(f"현등_{s}", 0.05, (5.4, deck(5.4) + 0.05, s * (gunwale(q, 5.4) - 0.08)), MAT["green_light"] if s > 0 else MAT["red_light"], root)

    # 뒤 칸(콕핏): 티크 바닥 · U자 소파 · 탁자
    cx = -5.3
    box("콕핏바닥", (3.1, 0.03, 3.4), (cx, deck(cx) + 0.015, 0), MAT["teak"], root)
    base_y = deck(-5.4) + 0.03
    box("소파받침_뒤", (0.6, 0.42, 3.0), (-6.4, base_y + 0.21, 0), MAT["white"], root, bevel=0.04)
    box("쿠션_뒤", (0.58, 0.12, 2.9), (-6.4, base_y + 0.48, 0), MAT["cushion"], root, bevel=0.05)
    box("등쿠션_뒤", (0.14, 0.4, 2.9), (-6.65, base_y + 0.72, 0), MAT["cushion"], root, bevel=0.05)
    for s in (1, -1):
        box(f"소파받침_{s}", (1.6, 0.42, 0.55), (-5.5, base_y + 0.21, s * 1.4), MAT["white"], root, bevel=0.04)
        box(f"쿠션_{s}", (1.55, 0.12, 0.53), (-5.5, base_y + 0.48, s * 1.4), MAT["cushion"], root, bevel=0.05)
    box("탁자", (0.9, 0.05, 0.7), (-5.3, base_y + 0.7, 0), MAT["teak"], root, bevel=0.01)
    cylinder("탁자다리", 0.05, 0.68, (-5.3, base_y + 0.35, 0), MAT["steel"], "h", root)

    # 선미: 티크 수영 발판 · 사다리 · 손잡이, 우현 충전 단자(전기 보트라 항구에서 충전)
    box("수영발판", (1.1, 0.1, 4.0), (-7.5, 0.35, 0), MAT["teak"], root, bevel=0.02, uv_scale=(1, 4))
    for z in (-0.25, 0.25):
        tube(f"수영사다리_{z}", [(-8.0, 0.4, z), (-8.05, -0.9, z)], 0.02, MAT["steel"], root)
    for i in range(1, 4):
        tube(f"수영사다리칸{i}", [(-8.02, 0.4 - i * 0.35, -0.25), (-8.02, 0.4 - i * 0.35, 0.25)], 0.015, MAT["steel"], root)
    sym("ladder", -8.0, 0.4, 0, root, w=0.5, facing=180)
    for s in (1, -1):
        tube(f"선미손잡이_{s}", [(-7.0, deck(-7), s * 1.9), (-7.0, deck(-7) + 0.6, s * 1.9), (-6.4, deck(-6.4) + 0.6, s * 2.0)], 0.022, MAT["steel"], root)
    zc = side_z(q, -5.9, 1.1) + 0.02
    box("충전단자", (0.22, 0.16, 0.04), (-5.9, 1.1, zc), MAT["frame"], root, bevel=0.01)
    box("충전등", (0.12, 0.03, 0.02), (-5.9, 1.16, zc + 0.02), charge, root)
    for x in (-6.2, -1.5, 3.2):
        for s in (1, -1):
            cleat(f"계선주_{x}_{s}", x, deck(x), s * (gunwale(q, x) - 0.2), root)
    for s in (1, -1):
        hull_text(f"번호_{s}", "JEJU E-01", -4.5, 0.85, side_z(q, -4.5, 1.0) + 0.015, s, size=0.2, parent=root)  # 선미가 좁아지는 곳(-5.3 뒤)을 피하고, 벌어진 옆면 위쪽 폭에 맞춤

    # 안쪽
    saloon = group("객실", root, interior=1, label="객실")
    box("소파", (2.4, 0.45, 0.6), (-1.6, yb + 0.23, -1.2), MAT["seat"], saloon, bevel=0.05, interior=1)
    box("소파쿠션", (2.3, 0.1, 0.55), (-1.6, yb + 0.5, -1.2), MAT["cushion"], saloon, bevel=0.04, interior=1)
    box("탁자_안", (1.0, 0.05, 0.6), (-1.6, yb + 0.62, -0.4), MAT["teak"], saloon, bevel=0.01, interior=1)
    helm = group("조타석", root, interior=1, label="조타석")
    box("조타대", (0.7, 0.9, 1.0), (1.0, yb + 0.45, 0.9), MAT["motor"], helm, bevel=0.05, interior=1)
    box("조타화면", (0.04, 0.35, 0.6), (1.2, yb + 1.0, 0.9), MAT["battery"], helm, interior=1, rot=(0, math.radians(-25), 0))
    torus("타륜", 0.18, 0.025, (0.7, yb + 0.95, 0.9), MAT["frame"], "x", helm, interior=1)
    seat("조타의자", 0.1, yb, 0.9, MAT["seat"], helm, interior=1)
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
    return root


# ── 6. 솔라 전기 파워 쌍동선 (프라이빗 요트 꾸미기 샘플 · 쇼룸 5척과 별개) ──────────────
# 유형 참고: 해외 솔라 전기 파워 쌍동선(넓은 브리지덱 살롱 · 플라이브리지 · 지붕 전체를 덮는 태양광 하드톱 · 선미 수영 발판).
# 특정 회사 모델을 따라 그리지 않고 이 유형의 공통 구성만 따른 학습용 개념 모형. 치수 · 세부는 가정.
# 꾸미기 창(웹)이 색을 바꾸는 재질은 이름으로 찾습니다: 요트_선체색 · 요트_상부 · 요트_포인트 · 요트_쿠션 · 갑판_티크
# (그늘 굽기에서 재질이 부품마다 복사되어 '요트_선체색.001' 처럼 되므로 웹은 이름 앞부분으로 찾음)
def solar_catamaran():
    root = group("solar_catamaran")
    MAT["cat_bottom"] = material("요트_방오도료", 0x2B3138, rough=0.7)
    MAT["cat_boot"] = material("요트_흘수선", 0x1B2026, rough=0.4, coat=0.5)
    MAT["cat_topside"] = material("요트_선체색", 0xEEF0EC, rough=0.28, coat=0.85)
    MAT["cat_deck"] = material("요트_갑판", 0xE6EAEA, rough=0.9, pbr="anti_skid_tiles", use_color=False)
    sup = material("요트_상부", 0xF4F5F1, rough=0.3, coat=0.75)
    accent = material("요트_포인트", 0xB89A62, rough=0.28, metal=0.65, coat=0.6)
    cush = material("요트_쿠션", 0xE9E2D3, rough=0.85, pbr="rough_linen", normal=0.8, use_color=False)
    pipe = material("요트_기둥", 0xD9DCDA, rough=0.2, metal=0.8)
    key = "solar_catamaran"
    q = full(HULLS[key])
    off = HULLS[key]["spacing"]  # 두 선체 가운데선 간격의 절반(m)
    deck = lambda x: deck_at(q, x)
    tip = q["length"] / 2
    FB = q["freeboard"]  # 선체 갑판 높이(배 가운데)
    # 12-04 현업 점검: 18m 급 파워 쌍동선처럼 살롱이 거의 전체 폭을 쓰고, 양옆에 걸어 다닐 옆 갑판(약 0.8m)만 남김
    BW = 2 * (off + 0.55)  # 브리지덱 폭(선체 안쪽 위까지 덮음)

    # 선체 두 개(가늘고 곧게 선 뱃머리)
    for s in (1, -1):
        hull(key, f"선체_{s}", (0.02, 0.12), "cat_deck", offset_z=s * off, parent=root, paints=("cat_bottom", "cat_boot", "cat_topside"))
        hull_text(f"이름_{s}", "JEJU SOLAR", -6.4, FB - 0.45, off + side_z(q, -6.4, FB - 0.45) + 0.012, s, size=0.24, parent=root)

    # 선체 옆 창(바깥쪽만): 가운데 긴 창(객실) + 앞쪽 작은 창 둘. 곡면을 따라 조각으로 붙임
    def hull_window(name, x0, x1, y, h, segs):
        g = group(name, root, shell=1)
        for s in (1, -1):
            for i in range(segs):
                xa, xb = x0 + (x1 - x0) * i / segs, x0 + (x1 - x0) * (i + 1) / segs
                za, zb = side_z(q, xa, y), side_z(q, xb, y)
                box(f"{name}{i}_{s}", (math.hypot(xb - xa, zb - za) * 1.02, h, 0.012), ((xa + xb) / 2, y, s * (off + (za + zb) / 2 + 0.014)),
                    MAT["glass"], g, rot=(0, 0, math.atan2(-s * (zb - za), xb - xa)), shell=1)
        return g

    hull_window("옆긴창", -3.6, 1.6, FB - 0.48, 0.3, 6)
    for i, x in enumerate((3.0, 4.1)):
        hull_window(f"앞창{i}", x - 0.35, x + 0.35, FB - 0.42, 0.2, 2)

    # 두 선체를 잇는 브리지덱(앞은 비스듬히 깎여 물보라를 받아 냄). 윗면 Y 는 선체 갑판보다 조금 높게(겹쳐 지글거리지 않게)
    Y = FB + 0.12
    profile_solid("브리지덱", [(-8.4, 0), (5.6, 0), (6.7, 0.5), (6.7, 0.62), (-8.4, 0.62)], BW, Y - 0.62, sup, root, bevel=0.05, shell=1)
    box("브리지덱_아래", (13.6, 0.05, 2 * off - 2.8), (-1.4, Y - 0.64, 0), MAT["frame"], root, shell=1)
    box("콕핏바닥", (3.6, 0.03, BW - 0.2), (-6.6, Y + 0.02, 0), MAT["teak"], root, uv_scale=(1, 3), shell=1)
    box("앞갑판바닥", (3.4, 0.03, BW - 0.4), (4.75, Y + 0.02, 0), MAT["teak"], root, uv_scale=(1, 3), shell=1)

    # 살롱: 낮은 흰 벽 위를 짙은 통유리로 두르고(앞은 크게 기울어진 앞유리), 지붕은 콕핏 위까지 그늘을 드리움
    house = group("살롱", root, shell=1)
    hx0, hx1, hw = -4.8, 2.9, BW - 0.1
    profile_solid("살롱_벽", [(hx0, 0), (hx1, 0), (hx1, 0.12), (hx1 - 0.9, 0.5), (hx0, 0.5)], hw, Y, sup, house, bevel=0.06, shell=1)
    gx0, gx1, gy0, gy1 = hx0 + 0.15, hx1 - 0.85, 0.46, 2.0
    profile_solid("살롱_유리", [(gx0, gy0), (gx1, gy0), (gx1 - 1.25, gy1), (gx0, gy1)], hw - 0.12, Y, MAT["glass"], house, bevel=0.02, shell=1)
    rake = math.atan2(gy1 - gy0, 1.25)
    rlen = math.hypot(1.25, gy1 - gy0)
    for z, w in ((hw / 2 - 0.05, 0.12), (-(hw / 2 - 0.05), 0.12), (0.0, 0.05)):  # 앞유리 기둥 + 가운데 가는 틀
        box(f"앞유리기둥{z:+.2f}", (rlen, 0.08, w), (gx1 - 0.625, Y + (gy0 + gy1) / 2, z), sup if z else MAT["frame"], house, rot=(0, rake, 0), shell=1)
    for s in (1, -1):
        for x in (-3.2, -1.5, 0.1):
            box(f"옆창틀{x}{s}", (0.06, gy1 - gy0, 0.03), (x, Y + (gy0 + gy1) / 2, s * (hw / 2 - 0.05)), MAT["frame"], house, shell=1)
        box(f"뒷문틀{s}", (0.03, gy1 - gy0, 0.06), (gx0 - 0.01, Y + (gy0 + gy1) / 2, s * 1.3), MAT["frame"], house, shell=1)
        box(f"포인트띠{s}", (hx1 - hx0 - 1.0, 0.07, 0.02), ((hx0 + hx1 - 0.9) / 2, Y + 0.36, s * (hw / 2 + 0.012)), accent, house, shell=1)
        sphere(f"현등{s}", 0.06, (hx1 - 0.5, Y + 0.35, s * (hw / 2 + 0.03)), MAT["green_light"] if s > 0 else MAT["red_light"], root)
    sym("door", gx0, Y, 0, root, w=2.4, facing=180)
    RY = Y + gy1 - 0.01  # 살롱 지붕(= 플라이브리지 바닥) 아래 면
    profile_solid("살롱_지붕", [(-6.5, 0), (gx1 - 1.1, 0), (gx1 - 1.35, 0.2), (-6.5, 0.2)], hw + 0.3, RY, sup, house, bevel=0.05, shell=1)
    FY = RY + 0.2  # 플라이브리지 바닥 윗면
    RZ = hw / 2 - 0.45  # 플라이브리지 난간 자리(스카이 라운지 유리 · 하드톱 기둥보다 안쪽)
    for s in (1, -1):
        box(f"지붕포인트{s}", (gx1 - 1.2 + 6.5, 0.05, 0.02), ((gx1 - 1.2 - 6.5) / 2, RY + 0.1, s * ((hw + 0.3) / 2 + 0.012)), accent, house, shell=1)
        tube(f"지붕받침{s}", [(-6.3, Y, s * (hw / 2 - 0.6)), (-6.3, RY, s * (hw / 2 - 0.6))], 0.05, pipe, house)  # 콕핏 위 지붕 끝 기둥(브리지덱 위에 서게)

    # 플라이브리지: 앞 조타석 · 낮은 앞유리 · 뒤 L자 소파 · 가운데 선베드. 그 위를 태양광 하드톱이 덮음
    fly = group("플라이브리지", root, label="플라이브리지")
    box("플라이바닥", (6.3, 0.03, hw - 0.2), (-3.1, FY + 0.015, 0), MAT["teak"], fly, uv_scale=(1, 3))
    box("조타대", (0.8, 1.0, 1.7), (-0.6, FY + 0.5, 1.5), sup, fly, bevel=0.06)
    box("조타화면", (0.04, 0.32, 1.1), (-0.3, FY + 1.05, 1.5), MAT["battery"], fly, rot=(0, math.radians(-28), 0))
    torus("타륜", 0.2, 0.025, (-1.05, FY + 0.95, 1.8), MAT["frame"], "x", fly)
    for z in (1.1, 1.9):
        seat(f"조타의자{z}", -1.6, FY, z, cush, fly)
    box("앞유리_플라이", (0.05, 0.42, hw - 0.4), (0.15, FY + 0.32, 0), MAT["glass"], fly, rot=(0, math.radians(-22), 0))
    # L자 소파: 좌현 옆(앞뒤로 긴 것) + 뒤(가로). 모서리가 겹치지 않게 옆 소파를 뒤 소파 앞에서 시작
    box("소파받침_옆", (2.6, 0.42, 0.6), (-4.0, FY + 0.21, -2.3), sup, fly, bevel=0.04)
    box("쿠션_옆", (2.55, 0.12, 0.58), (-4.0, FY + 0.48, -2.3), cush, fly, bevel=0.05)
    box("등쿠션_옆", (2.55, 0.42, 0.14), (-4.0, FY + 0.72, -2.55), cush, fly, bevel=0.05)
    box("소파받침_뒤", (0.6, 0.42, 2.6), (-5.6, FY + 0.21, -1.3), sup, fly, bevel=0.04)
    box("쿠션_뒤", (0.58, 0.12, 2.55), (-5.6, FY + 0.48, -1.3), cush, fly, bevel=0.05)
    box("등쿠션_뒤", (0.14, 0.42, 2.55), (-5.85, FY + 0.72, -1.3), cush, fly, bevel=0.05)
    box("탁자_플라이", (1.2, 0.05, 0.8), (-4.3, FY + 0.7, -1.3), MAT["teak"], fly, bevel=0.01)
    cylinder("탁자다리_플라이", 0.05, 0.68, (-4.3, FY + 0.35, -1.3), MAT["steel"], "h", fly)
    box("선베드_플라이", (2.0, 0.16, 2.2), (-3.4, FY + 0.1, 1.5), cush, fly, bevel=0.06)
    # 난간: 좌현 뒤 모서리는 계단이 올라오는 자리라 비움
    railing("플라이난간", [(0.05, RZ), (-3.0, RZ), (-6.2, RZ), (-6.25, 0.0), (-6.2, -1.9)], lambda x: FY, 0.9, fly)
    railing("플라이난간_좌", [(-5.4, -RZ), (-3.0, -RZ), (0.05, -RZ)], lambda x: FY, 0.9, fly)

    # 태양광 하드톱: 플라이브리지 전체를 덮는 넓은 지붕 + 윗면 태양광 판(이 유형의 상징). 가는 기둥 넷이 받침
    top = group("태양광 하드톱", root, label="태양광 하드톱")
    HT = FY + 2.2
    TW = hw + 1.0  # 하드톱 폭(옆 갑판 위까지 그늘)
    profile_solid("하드톱", [(-6.9, 0), (1.0, 0), (0.6, 0.14), (-6.9, 0.14)], TW, HT, sup, top, bevel=0.04, shell=1)
    box("하드톱태양광", (7.2, 0.03, TW - 0.4), (-2.95, HT + 0.155, 0), MAT["solar"], top, bevel=0.01)
    for s in (1, -1):
        box(f"하드톱포인트{s}", (7.8, 0.05, 0.02), (-2.95, HT + 0.07, s * (TW / 2 + 0.012)), accent, top)
        for x in (-6.4, -0.2):
            tube(f"하드톱기둥{x}{s}", [(x, FY, s * (hw / 2 - 0.2)), (x + 0.35, HT, s * (hw / 2 - 0.05))], 0.06, pipe, top)
    sphere("레이더돔", 0.3, (-5.4, HT + 0.17, 0), sup, top, hemi=True)
    cylinder("등마스트", 0.025, 0.5, (-4.6, HT + 0.4, 0), MAT["steel"], "h", top)
    sphere("마스트등", 0.06, (-4.6, HT + 0.68, 0), MAT["white_light"], top)

    # 콕핏 → 플라이브리지 계단(좌현 뒤): 살롱 지붕 뒤 끝 바로 뒤에서 가파르게 올라감(지붕을 뚫지 않게)
    for i in range(7):
        t = i / 6
        box(f"계단{i}", (0.3, 0.05, 0.9), (-7.35 + t * 0.8, Y + 0.12 + t * (FY - Y - 0.12), -(RZ - 0.45)), MAT["teak"], root)
    tube("계단손잡이", [(-7.45, Y + 1.0, -(RZ + 0.05)), (-6.5, FY + 0.9, -(RZ + 0.05))], 0.022, MAT["steel"], root)

    # 콕핏: 선미 쪽 U자 소파 · 탁자(살롱 지붕 그늘 아래)
    lounge = group("콕핏 라운지", root, label="콕핏 라운지")
    box("소파받침_콕핏", (0.6, 0.42, 4.0), (-8.0, Y + 0.21, 0), sup, lounge, bevel=0.04)
    box("쿠션_콕핏", (0.58, 0.12, 3.95), (-8.0, Y + 0.48, 0), cush, lounge, bevel=0.05)
    box("등쿠션_콕핏", (0.14, 0.42, 3.95), (-8.25, Y + 0.72, 0), cush, lounge, bevel=0.05)
    box("탁자_콕핏", (1.0, 0.05, 1.8), (-7.0, Y + 0.7, 0), MAT["teak"], lounge, bevel=0.01)
    cylinder("탁자다리_콕핏", 0.06, 0.68, (-7.0, Y + 0.35, 0), MAT["steel"], "h", lounge)

    # 앞 갑판 라운지: 살롱 앞 큰 선베드 둘 + 등받이 · 작은 탁자, 낮은 난간
    front = group("앞 갑판 라운지", root, label="앞 갑판 라운지")
    for s in (1, -1):
        box(f"선베드{s}", (2.4, 0.2, 2.2), (4.8, Y + 0.12, s * 1.3), cush, front, bevel=0.07)
        box(f"선베드등받이{s}", (0.3, 0.4, 2.2), (3.55, Y + 0.32, s * 1.3), cush, front, bevel=0.08, rot=(0, math.radians(-16), 0))
        for z in (s * 0.8, s * 1.8):
            box(f"베개{z}", (0.3, 0.1, 0.6), (3.85, Y + 0.28, z), sup, front, bevel=0.04)
    fz = BW / 2 - 0.3
    railing("앞난간", [(6.35, fz), (6.6, fz / 2), (6.65, 0.0), (6.6, -fz / 2), (6.35, -fz)], lambda x: Y, 0.6, front)

    # 선체 옆 갑판 난간 · 뱃머리 · 계선주
    for s in (1, -1):
        xs = [7.6, 5.8, 3.8, 1.8, -0.2, -2.2, -4.2, -6.2, -7.8]
        railing(f"옆난간{s}", [(x, s * (off + gunwale(q, x) - 0.12)) for x in xs], deck, 0.75, root)
        for x in (7.4, -8.2):
            cleat(f"계선주{x}{s}", x, deck(x), s * (off + gunwale(q, x) - 0.25), root)
        cylinder(f"닻롤러{s}", 0.06, 0.22, (tip + 0.06, deck(tip) + 0.05, s * off), MAT["steel"], "z", root)

    # 선미: 선체마다 티크 수영 발판 + 사다리, 두 선체 사이 텐더(작은 보트) 올리는 발판
    # option="..." 은 꾸미기 창에서 켜고 끄는 부품 묶음(lib/yacht.ts 의 visibleOptions 와 이름이 같아야 함)
    swim = group("선미 수영 발판", root, label="선미 수영 발판", option="stern_swim")
    for s in (1, -1):
        box(f"수영발판{s}", (0.8, 0.1, 1.8), (-9.35, 0.55, s * off), MAT["teak"], swim, bevel=0.02, uv_scale=(1, 2))
        for z in (-0.22, 0.22):
            tube(f"사다리{s}{z}", [(-9.7, 0.6, s * off + z), (-9.75, -0.7, s * off + z)], 0.02, MAT["steel"], swim)
        for i in range(1, 4):
            tube(f"사다리칸{s}{i}", [(-9.72, 0.6 - i * 0.32, s * off - 0.22), (-9.72, 0.6 - i * 0.32, s * off + 0.22)], 0.015, MAT["steel"], swim)
    sym("ladder", -9.7, 0.6, off, root, w=0.44, facing=180)
    box("텐더발판", (1.3, 0.12, 2 * off - 2.8), (-8.85, 0.62, 0), MAT["teak"], swim, bevel=0.02, uv_scale=(1, 3))

    # ── 꾸미기 창에서 고르는 부품(기본은 숨김, 웹이 고른 것만 켬) ──
    # 선미 유압 승강 플랫폼(현업 옵션 이름): 두 선체 뒤를 잇는 넓은 티크 발판이 물속까지 내려가 텐더(작은 보트)를 띄우고 수영 발판이 됨.
    # 여기서는 올려 둔 상태 + 가로로 실은 텐더 · 물속 사다리 · 선체 갑판으로 오르는 계단. 배 전체 길이가 약 1.5m 늘어남(가정)
    club = group("유압 승강 플랫폼", root, option="stern_platform")
    box("클럽발판", (1.5, 0.1, 2 * (off + 0.9)), (-9.75, 0.5, 0), MAT["teak"], club, bevel=0.02, uv_scale=(1, 4))
    # 텐더(고무 튜브 보트, 길이 약 3m 를 배 폭 방향으로): 튜브 · 바닥 · 작은 콘솔 · 전기 선외기
    tx, ty = -9.75, 0.82
    ring = [(tx - 0.5, ty, -1.35), (tx - 0.55, ty, 0.6), (tx - 0.35, ty, 1.15), (tx, ty, 1.35), (tx + 0.35, ty, 1.15), (tx + 0.55, ty, 0.6), (tx + 0.5, ty, -1.35)]
    tube("텐더튜브", ring, 0.2, MAT["rubber"], club)
    box("텐더바닥", (0.95, 0.12, 2.5), (tx, ty - 0.21, -0.1), MAT["white"], club, bevel=0.03)
    box("텐더콘솔", (0.4, 0.5, 0.35), (tx, ty + 0.1, 0.15), MAT["white"], club, bevel=0.03)
    box("텐더선외기", (0.25, 0.55, 0.22), (tx, ty - 0.05, -1.5), MAT["frame"], club, bevel=0.03)
    for s in (1, -1):
        n = 5  # 발판(0.55) → 선체 뒤 갑판(FB) 까지 다섯 칸
        for i in range(n):
            h = (FB - 0.55) * (i + 1) / n
            box(f"클럽계단{s}{i}", (0.13, h, 0.9), (-9.62 + i * 0.12, 0.55 + h / 2, s * off), MAT["teak"], club, bevel=0.01)
        tube(f"클럽손잡이{s}", [(-9.7, 1.4, s * (off + 0.5)), (-9.05, FB + 0.5, s * (off + 0.5))], 0.022, MAT["steel"], club)
    for z in (-0.22, 0.22):
        tube(f"클럽사다리{z}", [(-10.55, 0.55, z), (-10.62, -0.7, z)], 0.02, MAT["steel"], club)
    for i in range(1, 4):
        tube(f"클럽사다리칸{i}", [(-10.58, 0.55 - i * 0.32, -0.22), (-10.58, 0.55 - i * 0.32, 0.22)], 0.015, MAT["steel"], club)

    # 스카이 라운지: 플라이브리지를 짙은 유리로 둘러 막은 위층(하드톱이 있을 때만). 좌현 뒤는 계단 문
    # 현업 점검 4단계: 수직 상자 대신 앞이 하드톱 선을 따라 기울어진 통유리(살롱 유리와 같은 방식). 좌현 뒤 계단 쪽에 문틀
    glass = group("스카이 라운지 유리", root, option="upper_glass")
    gh, gy, gz = HT - FY - 0.03, FY + 0.03 + (HT - FY - 0.03) / 2, hw / 2 - 0.32
    gf0, gf1 = 0.55, -0.25  # 앞유리 아래 · 위 끝 x(위가 뒤로 물러남)
    profile_solid("라운지유리", [(-6.3, 0), (gf0, 0), (gf1, gh), (-6.3, gh)], 2 * gz, FY + 0.03, MAT["glass"], glass, bevel=0.02)
    for s in (1, -1):
        for x in (-4.6, -2.9, -1.2):
            box(f"라운지기둥{x}{s}", (0.07, gh, 0.07), (x, gy, s * gz), MAT["frame"], glass)
        box(f"라운지아래틀{s}", (gf0 + 6.3, 0.05, 0.05), ((gf0 - 6.3) / 2, FY + 0.05, s * gz), MAT["frame"], glass)
        box(f"라운지위틀{s}", (gf1 + 6.3, 0.05, 0.05), ((gf1 - 6.3) / 2, HT - 0.04, s * gz), MAT["frame"], glass)
    box("라운지문틀", (0.07, gh, 0.07), (-6.3, gy, -1.9), MAT["frame"], glass)

    # 태양광 확장 날개: 하드톱 양옆으로 펼친 태양광 판(지붕이 있을 때만)
    wings = group("태양광 확장 날개", root, option="solar_wings")
    for s in (1, -1):
        wz = TW / 2 + 0.66
        box(f"날개틀{s}", (7.0, 0.06, 1.3), (-2.9, HT + 0.08, s * wz), MAT["frame"], wings, bevel=0.01)
        box(f"날개태양광{s}", (6.9, 0.02, 1.22), (-2.9, HT + 0.12, s * wz), MAT["solar"], wings)
        for x in (-6.0, -2.9, 0.2):
            tube(f"날개받침{x}{s}", [(x, HT - 0.35, s * (TW / 2 - 0.15)), (x, HT + 0.05, s * (wz + 0.55))], 0.03, pipe, wings)

    # 전기 추진: 선체마다 모터 · 축 · 프로펠러 · 방향타
    for s in (1, -1):
        z = s * off
        tube(f"축{s}", [(-6.6, -0.45, z), (-7.9, -1.0, z)], 0.045, MAT["steel"], root)
        propeller(f"프로펠러{s}", (-8.0, -1.03, z), 0.32, root)
        box(f"방향타{s}", (0.5, 0.6, 0.05), (-8.45, -0.75, z), MAT["steel"], root, bevel=0.015)

    # 안쪽(내부 보기)
    salon_in = group("살롱 안", root, interior=1, label="살롱")
    box("살롱소파", (2.6, 0.45, 0.7), (-2.6, Y + 0.23, -2.4), MAT["seat"], salon_in, bevel=0.05, interior=1)
    box("살롱소파쿠션", (2.5, 0.1, 0.65), (-2.6, Y + 0.5, -2.4), cush, salon_in, bevel=0.04, interior=1)
    box("살롱탁자", (1.2, 0.05, 0.8), (-2.6, Y + 0.62, -1.4), MAT["teak"], salon_in, bevel=0.01, interior=1)
    box("주방", (2.2, 0.9, 0.65), (-1.2, Y + 0.45, 2.6), sup, salon_in, bevel=0.03, interior=1)
    for s, name in ((1, "오너 객실"), (-1, "게스트 객실")):
        cab = group(name, root, interior=1, label=name)
        box(f"침대{s}", (2.0, 0.4, 1.6), (-0.8, -0.2, s * off), cush, cab, bevel=0.05, interior=1)  # 바닥 -0.4 위 더블 침대
        for dz in (-0.4, 0.4):
            box(f"베개{s}{dz}", (0.3, 0.12, 0.6), (0.05, 0.06, s * off + dz), sup, cab, bevel=0.04, interior=1)
    bat = group("배터리 팩", root, interior=1, label="배터리 팩")
    for s in (1, -1):
        for i in range(4):
            box(f"배터리모듈{s}{i}", (0.55, 0.42, 0.75), (-5.2 + i * 0.62, -0.25, s * off), MAT["battery"], bat, bevel=0.03, interior=1)
    motors = group("전기 모터 2기", root, interior=1, label="전기 모터 2기")
    for s in (1, -1):
        cylinder(f"모터{s}", 0.26, 0.8, (-6.2, -0.3, s * off), MAT["motor"], "x", motors, interior=1)
    return root


BUILDERS = {
    "haenyeo_support": haenyeo_support,
    "floating_shelter": floating_shelter,
    "debris_drone": debris_drone,
    "wind_ctv": wind_ctv,
    "electric_yacht": electric_yacht,
    "solar_catamaran": solar_catamaran,  # 꾸미기 창 전용(쇼룸 5척 아님)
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


def check_overlaps(min_area=0.004, tol=0.004, quiet=False):
    """같은 평면에 겹친 면(z-fighting) 찾기 — 전수 검사용(--check).
    서로 다른 부품의 면이 같은 방향 · 같은 높이(tol m 이내)로 겹치면, 화면에서 두 면이 번갈아 그려져
    지글거리는 얼룩(QR 무늬처럼)이 생기고, 그늘 굽기에서도 빛이 새어 점박이가 됩니다.
    겹친 넓이가 min_area(m²)보다 큰 부품 쌍을 웹 좌표(x 길이, h 위, z 폭)와 함께 출력합니다."""
    def clip(poly, edge_a, edge_b):
        """볼록 다각형 poly 를 선분 a→b 왼쪽만 남게 자름(Sutherland–Hodgman)"""
        out = []
        side = lambda p: (edge_b[0] - edge_a[0]) * (p[1] - edge_a[1]) - (edge_b[1] - edge_a[1]) * (p[0] - edge_a[0])
        for i, p in enumerate(poly):
            q = poly[i - 1]
            sp, sq = side(p), side(q)
            if sp >= 0:
                if sq < 0:
                    t = sq / (sq - sp)
                    out.append((q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t))
                out.append(p)
            elif sq >= 0:
                t = sq / (sq - sp)
                out.append((q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t))
        return out

    def area2(poly):
        return sum(poly[i - 1][0] * p[1] - p[0] * poly[i - 1][1] for i, p in enumerate(poly)) / 2

    def overlap(p1, p2):
        res = p1
        for i, b in enumerate(p2):
            if len(res) < 3:
                return 0.0
            res = clip(res, p2[i - 1], b)
        return abs(area2(res)) if len(res) >= 3 else 0.0

    faces = {}
    for ob in bpy.context.scene.objects:
        if ob.type != "MESH" or not ob.data.polygons:
            continue
        M = ob.matrix_world
        R = M.to_3x3().inverted().transposed()
        for poly in ob.data.polygons:
            n = (R @ poly.normal).normalized()
            vs = [M @ ob.data.vertices[i].co for i in poly.vertices]
            if len(vs) < 3:
                continue
            key = (round(n.x, 2), round(n.y, 2), round(n.z, 2))
            kn = Vector(key).normalized()
            # 같은 방향 묶음은 같은 두 축으로 펼침(면마다 축이 다르면 겹침을 잘못 잼)
            a = kn.orthogonal().normalized()
            b = kn.cross(a)
            pts = [(a.dot(v), b.dot(v)) for v in vs]
            if area2(pts) < 0:
                pts.reverse()  # 반시계 방향으로 맞춤(자르기 계산의 '왼쪽'이 안쪽이 되게)
            if area2(pts) < 1e-6:
                continue
            c = sum(vs, Vector()) / len(vs)
            xs, ys = [p[0] for p in pts], [p[1] for p in pts]
            faces.setdefault(key, []).append((kn.dot(c), min(xs), max(xs), min(ys), max(ys), ob.name, c, pts))
    pairs = {}
    for key, fs in faces.items():
        fs.sort(key=lambda f: f[0])
        for i, f in enumerate(fs):
            for g in fs[i + 1 :]:
                if g[0] - f[0] > tol:
                    break
                if f[5] == g[5] or min(f[2], g[2]) <= max(f[1], g[1]) or min(f[4], g[4]) <= max(f[3], g[3]):
                    continue
                o = overlap(f[7], g[7])
                if o <= 1e-5:
                    continue
                k = tuple(sorted((f[5], g[5])))
                area, at, _ = pairs.get(k, (0.0, f[6], None))
                pairs[k] = (area + o, at, Vector(key).normalized())
    found = sorted(((a, k, at, n) for k, (a, at, n) in pairs.items() if a >= min_area), key=lambda t: -t[0])
    if not quiet:
        for a, (n1, n2), at, _ in found:
            print(f"  겹친 면 {a:6.3f}m²  {n1} ↔ {n2}  (x {at.x:.2f}, h {at.z:.2f}, z {-at.y:.2f})")
        print(f"겹친 면 검사: {len(found)}쌍")
    return found


def separate_overlaps(gap=0.005, rounds=8):
    """겹친 면을 자동으로 떼어 냅니다: 두 부품 중 겉넓이가 작은 쪽을 면이 바라보는 방향으로 gap(5mm) 옮김.
    5mm 는 배 크기에서 눈에 보이지 않지만, 화면의 깊이 계산(카메라 1~120m)에서는 충분히 떨어진 거리입니다.
    옮긴 쪽 면이 앞에 오므로 작은 부품(문 · 띠 · 바닥판 · 의자)이 큰 부품(벽 · 갑판 · 선체) 위에 깨끗하게 보입니다.
    부품을 손으로 하나씩 고치면 새 부품을 더할 때마다 다시 생기므로, 내보내기 전에 늘 이 단계를 거칩니다."""
    surf = {}
    for ob in bpy.context.scene.objects:
        if ob.type == "MESH":
            sc = ob.matrix_world.to_scale()
            surf[ob.name] = sum(p.area for p in ob.data.polygons) * abs(sc.x * sc.y * sc.z) ** (2 / 3)
    moved_total = 0
    for _ in range(rounds):
        found = check_overlaps(quiet=True)
        if not found:
            break
        moved = set()
        for _, (n1, n2), _, n in found:
            if n1 in moved or n2 in moved:
                continue  # 한 번에 한 부품은 한 번만(같이 옮기면 다시 겹침)
            name = n1 if surf.get(n1, 0) <= surf.get(n2, 0) else n2
            ob = bpy.data.objects[name]
            ob.matrix_world.translation += n * gap
            moved.add(name)
        bpy.context.view_layer.update()
        moved_total += len(moved)
    print(f"겹친 면 떼어 내기: 부품 {moved_total}번 옮김")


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


def inside_flag(ob, key):
    while ob is not None:
        if ob.get(key):
            return True
        ob = ob.parent
    return False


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
    scene.cycles.samples = 96  # 48 은 좁은 틈에서 점박이가 남음
    world = bpy.data.worlds.new("그늘굽기")
    world.light_settings.distance = 0.9  # 이 거리(m) 안에 다른 물체가 있으면 그늘
    scene.world = world
    cands = []
    for ob in scene.objects:
        if ob.type != "MESH" or inside_interior(ob) or inside_flag(ob, "outsideOnly") or inside_flag(ob, "option") or not ob.data.polygons:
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
        size = 2 ** round(math.log2(min(1024, max(64, math.sqrt(area) * 64))))  # 1m 당 약 64 점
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
    # 꾸미기 창에서 켜고 끄는 부품은 굽는 동안 숨김: 꺼 둔 부품의 그늘이 다른 부품에 남지 않게
    optional = [o for o in scene.objects if inside_flag(o, "option") and not o.hide_render]
    for o in optional:
        o.hide_render = True
    bpy.ops.object.bake(type="AO", margin=8, use_clear=True)  # 여백을 넉넉히: 멀리서 작은 그림(밉맵)으로 볼 때 조각 경계의 검은 빈칸이 번지지 않게  # 고른 부품을 한 번에 각자의 그림으로
    for o in optional:
        o.hide_render = False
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
    check = "--check" in argv  # 겹친 면만 검사하고 내보내지 않음
    argv = [a for a in argv if a not in ("--no-ao", "--check")]
    slugs = argv or list(BUILDERS)
    for slug in slugs:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        MAT.clear()
        TILE.clear()
        _IMAGES.clear()
        mats()
        BUILDERS[slug]()
        bake_all()
        if check:
            print(f"── {slug} (떼어 내기 전)")
            check_overlaps(quiet=True) and print(f"겹친 면 {len(check_overlaps(quiet=True))}쌍")
        separate_overlaps()
        if check:
            print(f"── {slug} (떼어 낸 뒤 — 남은 것)")
            check_overlaps()
            continue
        merge_parts()
        project_uvs()
        if not no_ao:
            bake_ao()
        export(slug)
        if folder:
            preview(slug, folder)


main()
