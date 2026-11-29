import math
import os
import bpy
import bmesh
from mathutils import Vector, Euler, Matrix

# ==============================================================================
# SDN TEJA II - 3D Architectural Model Generator (Blender 5.3+)
# Based on Denah (denah.jpg) & DED (ARS-01 .. ARS-43, RAB)
# Units: 1 Blender Unit = 1 Meter
# Orientation: +Y = North (Utara), +X = East (Timur), +Z = Up
# ==============================================================================

# Semua path relatif terhadap folder script ini (kunjungan-3d/ di repo website)
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
OUTPUT_BLEND = os.path.join(SCRIPT_DIR, "SDN_Teja_II.blend")
# Model web dipakai halaman /kunjungan
OUTPUT_GLB = os.path.join(SCRIPT_DIR, "..", "public", "models", "sdn_teja_ii.glb")
PREVIEW_PNG = os.path.join(SCRIPT_DIR, "preview_school.png")
# Gambar peta mini (tampak atas ortografis) untuk mode Jelajah di web
OUTPUT_MINIMAP = os.path.join(SCRIPT_DIR, "..", "public", "models", "minimap.jpg")
MINIMAP_CENTER = (-1.65, -6.0)   # tengah halaman sekolah (Blender X, Y)
MINIMAP_SIZE = (38.0, 76.0)      # lebar x tinggi area peta dalam meter (harus sama dengan app/utils/kunjungan.ts)

# Variabel lingkungan untuk iterasi cepat / pengujian:
#   KUNJUNGAN_SKIP_PREVIEW=1  lewati render pratinjau
#   KUNJUNGAN_DRACO=0         ekspor GLB tanpa kompresi Draco
#   KUNJUNGAN_GLB_OUT=path    tulis GLB ke lokasi lain
SKIP_PREVIEW = os.environ.get("KUNJUNGAN_SKIP_PREVIEW") == "1"
USE_DRACO = os.environ.get("KUNJUNGAN_DRACO", "1") != "0"
OUTPUT_GLB = os.environ.get("KUNJUNGAN_GLB_OUT", OUTPUT_GLB)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0


def get_or_create_collection(name, parent=None):
    if name in bpy.data.collections:
        return bpy.data.collections[name]
    col = bpy.data.collections.new(name)
    if parent is None:
        bpy.context.scene.collection.children.link(col)
    else:
        parent.children.link(col)
    return col


def link_obj(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


# ------------------------------------------------------------------------------
# PROCEDURAL MATERIALS (100% self-contained for Google Colab rendering)
# ------------------------------------------------------------------------------
def make_principled_mat(name, base_color, roughness=0.5, metallic=0.0, ior=1.45, transmission=0.0, bump_scale=0.0, bump_strength=0.0):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (400, 0)

    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (100, 0)
    bsdf.inputs["Base Color"].default_value = (*base_color[:3], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["IOR"].default_value = ior
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = transmission
    elif "Transmission" in bsdf.inputs:
        bsdf.inputs["Transmission"].default_value = transmission

    if bump_strength > 0.0 and bump_scale > 0.0:
        tex_coord = nt.nodes.new("ShaderNodeTexCoord")
        tex_coord.location = (-500, -200)
        noise = nt.nodes.new("ShaderNodeTexNoise")
        noise.location = (-300, -200)
        noise.inputs["Scale"].default_value = bump_scale
        noise.inputs["Detail"].default_value = 6.0
        bump = nt.nodes.new("ShaderNodeBump")
        bump.location = (-100, -200)
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.02
        nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])
        nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_roof_tile_mat():
    name = "MAT_Roof_Genteng_Glazur"
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (500, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (200, 0)
    # Glazed Palentong clay tile: Bruno Simon stylized vibrant coral-terracotta
    bsdf.inputs["Base Color"].default_value = (0.78, 0.22, 0.12, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.68
    if "Coat Weight" in bsdf.inputs:
        bsdf.inputs["Coat Weight"].default_value = 0.08
        bsdf.inputs["Coat Roughness"].default_value = 0.35

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")
    tex_coord.location = (-550, -150)
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.location = (-300, -150)
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'X'
    wave.inputs["Scale"].default_value = 18.0
    wave.inputs["Distortion"].default_value = 0.2
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-50, -150)
    bump.inputs["Strength"].default_value = 0.35
    bump.inputs["Distance"].default_value = 0.03

    nt.links.new(tex_coord.outputs["Object"], wave.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_paving_herringbone_mat():
    """Paving block abu-abu pola herringbone 45 derajat (bata 20x10 cm), tekstur ter-pack di .blend & .glb.

    Pola dihitung di koordinat yang diputar 45 derajat. Bata horizontal H_k menempati [k, k+2] x [k, k+1]
    dan bata vertikal V_k menempati [k, k+1] x [k+1, k+3] (satuan = lebar bata 10 cm), diulang dengan
    vektor (1, 1) dan (2, -2). Ukuran tile dipilih supaya kedua sumbu dunia jatuh tepat di kisi pola,
    sehingga tekstur menyambung tanpa sambungan.
    """
    name = "MAT_Paving_Herringbone"
    if name in bpy.data.materials:
        return bpy.data.materials[name]

    import numpy as np

    size = 1024
    unit = 0.10  # lebar bata (m); panjang bata = 2 * unit
    reps = 8
    s = math.sqrt(2.0) * unit
    period = 2.0 * reps * s  # ~2.26 m per tile

    y_idx, x_idx = np.mgrid[0:size, 0:size]
    xw = (x_idx + 0.5) / size * period
    yw = (y_idx + 0.5) / size * period
    a = (xw + yw) / s
    b = (yw - xw) / s
    ai = np.floor(a).astype(np.int64)
    bi = np.floor(b).astype(np.int64)
    fa = a - ai
    fb = b - bi

    # Normalisasi tiap kotak satuan ke bata induknya
    d = bi - ai
    r = np.mod(d, 4)
    m = (d - r) // 4
    a_n = ai + 2 * m
    # r=0: setengah kiri H, r=3: setengah kanan H, r=1: bawah V, r=2: atas V
    k = np.where(r == 3, a_n - 1, a_n)
    is_h = (r == 0) | (r == 3)

    # Pusat bata (koordinat terputar, sebelum translasi balik)
    ca = np.where(is_h, k + 1.0, k + 0.5) - 2 * m
    cb = np.where(is_h, k + 0.5, k + 2.0) + 2 * m
    cx = np.mod(s * (ca - cb) / 2.0, period)
    cy = np.mod(s * (ca + cb) / 2.0, period)
    key = (np.round(cx * 100).astype(np.int64) * 7919 + np.round(cy * 100).astype(np.int64) * 104729) & 0xFFFF
    shade = ((key * 2654435761) % 1000) / 1000.0  # 0..1 per bata

    # Jarak ke tepi bata (tepi internal antara dua setengah bata diabaikan)
    big = 9.0
    dist_l = np.where(r == 3, big, fa)
    dist_r = np.where(r == 0, big, 1.0 - fa)
    dist_b = np.where(r == 2, big, fb)
    dist_t = np.where(r == 1, big, 1.0 - fb)
    dist = np.minimum(np.minimum(dist_l, dist_r), np.minimum(dist_b, dist_t))

    joint_half = 0.05  # 5 mm tiap sisi -> nat 1 cm
    is_brick = dist > joint_half
    bevel = np.clip((dist - joint_half) / 0.12, 0.0, 1.0)

    rng = np.random.default_rng(7)
    grain = rng.normal(0.0, 0.025, size=(size, size))
    speck = rng.random((size, size))
    base = 0.53 + shade * 0.09 + grain
    base = np.where(speck < 0.006, 0.85, base)          # bintik putih seperti di foto
    base = np.where(speck > 0.996, base - 0.12, base)    # bintik gelap
    base = base * (0.88 + 0.12 * bevel)                  # tepi bata sedikit lebih gelap
    val = np.where(is_brick, np.clip(base, 0.30, 0.90), 0.24)

    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[:, :, 0] = val * 0.98
    rgba[:, :, 1] = val
    rgba[:, :, 2] = val * 1.02
    img_col = bpy.data.images.new("TEX_Paving_Herringbone_Color", width=size, height=size)
    img_col.pixels.foreach_set(rgba.ravel())
    img_col.pack()

    height = np.where(is_brick, 0.55 + 0.45 * bevel + grain, 0.0)
    rgba_b = np.ones((size, size, 4), dtype=np.float32)
    rgba_b[:, :, 0] = height
    rgba_b[:, :, 1] = height
    rgba_b[:, :, 2] = height
    img_bmp = bpy.data.images.new("TEX_Paving_Herringbone_Bump", width=size, height=size, is_data=True)
    img_bmp.pixels.foreach_set(rgba_b.ravel())
    img_bmp.pack()

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (550, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (250, 0)
    bsdf.inputs["Roughness"].default_value = 0.9

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-600, 0)
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.location = (-400, 0)
    # UV halaman = meter dunia; 1 tile = period meter
    inv = 1.0 / period
    mp.inputs["Scale"].default_value = (inv, inv, inv)

    tex_c = nt.nodes.new("ShaderNodeTexImage")
    tex_c.location = (-120, 140)
    tex_c.image = img_col

    tex_b = nt.nodes.new("ShaderNodeTexImage")
    tex_b.location = (-120, -160)
    tex_b.image = img_bmp

    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (80, -160)
    bump.inputs["Strength"].default_value = 0.5
    bump.inputs["Distance"].default_value = 0.01

    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex_c.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex_b.inputs["Vector"])
    nt.links.new(tex_c.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_b.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_granit_60_mat():
    """Generate a seamless 60x60cm polished granite tile material, packed into .blend for Colab & GLB."""
    name = "MAT_Floor_Granit60"
    if name in bpy.data.materials:
        return bpy.data.materials[name]

    import numpy as np

    size = 256
    y_idx, x_idx = np.mgrid[0:size, 0:size]
    u = x_idx / float(size)
    v = y_idx / float(size)

    # Thin grout line around 0.60m x 0.60m tile border
    border = 0.015
    is_tile = (u > border) & (u < 1.0 - border) & (v > border) & (v < 1.0 - border)

    rng = np.random.default_rng(77)
    vein = rng.normal(0.0, 0.012, size=(size, size))

    # Warm cream polished granite (Bruno Simon palette) with subtle dark-cream grout
    r_val = np.where(is_tile, np.clip(0.95 + vein, 0.85, 0.99), 0.72)
    g_val = np.where(is_tile, np.clip(0.89 + vein, 0.80, 0.96), 0.66)
    b_val = np.where(is_tile, np.clip(0.80 + vein, 0.72, 0.90), 0.58)

    rgba = np.ones((size, size, 4), dtype=np.float32)
    rgba[:, :, 0] = r_val
    rgba[:, :, 1] = g_val
    rgba[:, :, 2] = b_val
    img_col = bpy.data.images.new("TEX_Granit60_Color", width=size, height=size)
    img_col.pixels.foreach_set(rgba.ravel())
    img_col.pack()

    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (500, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (220, 0)
    bsdf.inputs["Roughness"].default_value = 0.25

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-550, 0)
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.location = (-350, 0)
    # 1 / 0.60m = 1.6667 tiles per meter
    mp.inputs["Scale"].default_value = (1.6667, 1.6667, 1.6667)

    tex_c = nt.nodes.new("ShaderNodeTexImage")
    tex_c.location = (-100, 0)
    tex_c.image = img_col

    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    nt.links.new(mp.outputs["Vector"], tex_c.inputs["Vector"])
    nt.links.new(tex_c.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def create_materials():
    # Bruno Simon inspired warm stylized diorama palette
    return {
        "wall_ext": make_principled_mat("MAT_Wall_White", (0.98, 0.93, 0.85), roughness=0.82),
        "wall_blue": make_principled_mat("MAT_Paint_Blue_Teja", (0.10, 0.56, 0.84), roughness=0.68),
        "wall_white": make_principled_mat("MAT_Column_White", (0.98, 0.93, 0.85), roughness=0.78),
        "plinth": make_principled_mat("MAT_Plinth_Concrete", (0.74, 0.64, 0.54), roughness=0.88),
        "granit": make_granit_60_mat(),
        "ceramic_wc": make_principled_mat("MAT_Wall_Keramik_WC", (0.72, 0.88, 0.90), roughness=0.45),
        "roof": make_roof_tile_mat(),
        "ridge": make_principled_mat("MAT_Roof_Bubungan", (0.68, 0.17, 0.09), roughness=0.65),
        "lisplank": make_principled_mat("MAT_Lisplank_DarkBrown", (0.26, 0.13, 0.09), roughness=0.72),
        "frame": make_principled_mat("MAT_Kusen_Aluminium_Black", (0.13, 0.15, 0.21), roughness=0.50, metallic=0.15),
        "door": make_principled_mat("MAT_Door_Aluminium_Black", (0.16, 0.19, 0.25), roughness=0.52, metallic=0.15),
        "glass": make_principled_mat("MAT_Glass_Window", (0.11, 0.25, 0.34), roughness=0.14, metallic=0.35, ior=1.52, transmission=0.0),
        "paving": make_principled_mat("MAT_Lapangan_Paving", (0.94, 0.84, 0.70), roughness=0.88),
        "court_line": make_principled_mat("MAT_Court_Line", (1.0, 0.98, 0.95), roughness=0.75),
        "grass": make_principled_mat("MAT_Ground_Grass", (0.86, 0.50, 0.25), roughness=0.92),
        "paving_yard": make_paving_herringbone_mat(),
        "metal_pole": make_principled_mat("MAT_Metal_Pole", (0.90, 0.88, 0.84), roughness=0.30, metallic=0.80),
        "flag_red": make_principled_mat("MAT_Flag_Red", (0.88, 0.14, 0.12), roughness=0.78),
        "flag_white": make_principled_mat("MAT_Flag_White", (0.98, 0.96, 0.93), roughness=0.78),
        "bark": make_principled_mat("MAT_Tree_Bark", (0.45, 0.25, 0.14), roughness=0.90),
        "foliage": make_principled_mat("MAT_Tree_Foliage", (0.20, 0.64, 0.38), roughness=0.78),
        "fence": make_principled_mat("MAT_Fence_Wall", (0.96, 0.90, 0.81), roughness=0.84),
        "iron": make_principled_mat("MAT_Fence_Iron", (0.15, 0.17, 0.22), roughness=0.45, metallic=0.65),
        "tandon": make_principled_mat("MAT_Tandon_Orange", (0.86, 0.24, 0.10), roughness=0.35),
        "bench_rose": make_principled_mat("MAT_Bench_Terracotta", (0.76, 0.42, 0.39), roughness=0.45),
        "bench_cream": make_principled_mat("MAT_Bench_Cream", (0.93, 0.89, 0.82), roughness=0.45),
        "planter": make_principled_mat("MAT_Planter_Dark", (0.28, 0.30, 0.33), roughness=0.85),
        "sign_bg": make_principled_mat("MAT_Sign_Board", (0.06, 0.34, 0.62), roughness=0.45),
        "sign_text": make_principled_mat("MAT_Sign_Text", (0.98, 0.98, 0.96), roughness=0.35),
        "plang_white": make_principled_mat("MAT_Plang_Putih", (0.97, 0.97, 0.95), roughness=0.40),
        "plang_text": make_principled_mat("MAT_Plang_Tulisan_Hitam", (0.03, 0.03, 0.03), roughness=0.50),
        # Perabot ruangan
        "wood_light": make_principled_mat("MAT_Kayu_Terang", (0.80, 0.58, 0.36), roughness=0.60),
        "wood_dark": make_principled_mat("MAT_Kayu_Gelap", (0.42, 0.26, 0.15), roughness=0.55),
        "furniture_frame": make_principled_mat("MAT_Rangka_Perabot", (0.20, 0.22, 0.26), roughness=0.45, metallic=0.40),
        "whiteboard": make_principled_mat("MAT_Papan_Tulis", (0.97, 0.97, 0.96), roughness=0.15),
        "cork": make_principled_mat("MAT_Papan_Gabus", (0.72, 0.52, 0.32), roughness=0.90),
        "paper": make_principled_mat("MAT_Kertas", (0.97, 0.96, 0.92), roughness=0.85),
        "paper_yellow": make_principled_mat("MAT_Kertas_Kuning", (0.98, 0.86, 0.35), roughness=0.85),
        "binder_red": make_principled_mat("MAT_Map_Merah", (0.80, 0.18, 0.16), roughness=0.55),
        "binder_blue": make_principled_mat("MAT_Map_Biru", (0.14, 0.36, 0.72), roughness=0.55),
        "binder_green": make_principled_mat("MAT_Map_Hijau", (0.18, 0.56, 0.32), roughness=0.55),
        "steel_grey": make_principled_mat("MAT_Besi_Abu", (0.62, 0.64, 0.66), roughness=0.40, metallic=0.55),
        "plastic_dark": make_principled_mat("MAT_Plastik_Gelap", (0.06, 0.07, 0.08), roughness=0.35),
        "kasur": make_principled_mat("MAT_Kasur_Putih", (0.95, 0.95, 0.97), roughness=0.80),
        "keramik_putih": make_principled_mat("MAT_Keramik_Putih", (0.96, 0.97, 0.97), roughness=0.18),
        "lubang_kloset": make_principled_mat("MAT_Lubang_Kloset", (0.12, 0.16, 0.18), roughness=0.10),
        "ember": make_principled_mat("MAT_Ember_Biru", (0.12, 0.42, 0.82), roughness=0.40),
        "gayung": make_principled_mat("MAT_Gayung_Merah", (0.86, 0.20, 0.18), roughness=0.40),
        "air": make_principled_mat("MAT_Air", (0.30, 0.55, 0.70), roughness=0.05),
        "tebing": make_principled_mat("MAT_Tebing_Tanah", (0.58, 0.36, 0.22), roughness=0.95),
        "aspal": make_principled_mat("MAT_Jalan_Aspal", (0.20, 0.21, 0.23), roughness=0.92),
        "sprei": make_principled_mat("MAT_Sprei_Biru", (0.55, 0.78, 0.86), roughness=0.85),
    }


# ------------------------------------------------------------------------------
# GEOMETRY HELPERS
# ------------------------------------------------------------------------------
def create_box(name, size, loc, col, mat=None, rot=(0, 0, 0)):
    """Create a box with bottom-center or center? Here loc is exact center."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    if mat:
        obj.data.materials.append(mat)
    link_obj(obj, col)
    return obj


def create_gable_roof(name, span_x, length_y, wall_top_z, overhang_x, overhang_y, slope_deg, col, mats, hip=False):
    """
    Create a pitched roof (pelana or limasan/hip) centered at (0,0) in local parent space.
    Ridge runs along Y if length_y >= span_x, else along X.
    Actually, for our school buildings, the building's long axis is local X (length),
    and depth (front-to-back) is local Y (span). So ridge runs along local X!
    """
    rx = length_y / 2.0 + overhang_y  # half-length along local X
    ry = span_x / 2.0 + overhang_x    # half-width along local Y (depth)
    slope = math.tan(math.radians(slope_deg))
    rise = ry * slope                 # dari ujung overhang sampai bubungan
    thickness = 0.12
    # Bidang atap tepat setinggi puncak dinding di garis dinding (±span_x/2), jadi ujung overhang lebih rendah
    eave_z = wall_top_z - overhang_x * slope

    # Roof surface mesh
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm = bmesh.new()

    if not hip:
        # True Gable (Pelana) roof: ONLY 2 sloped planes (front & back), NO triangular end caps
        v_fl = bm.verts.new((-rx, -ry, eave_z))
        v_fr = bm.verts.new((rx, -ry, eave_z))
        v_bl = bm.verts.new((-rx, ry, eave_z))
        v_br = bm.verts.new((rx, ry, eave_z))
        v_rl = bm.verts.new((-rx, 0.0, eave_z + rise))
        v_rr = bm.verts.new((rx, 0.0, eave_z + rise))

        bm.faces.new((v_fl, v_fr, v_rr, v_rl))
        bm.faces.new((v_br, v_bl, v_rl, v_rr))
    else:
        # Hip (Limasan) roof with ridge along X
        inset = min(ry * 0.85, rx * 0.45)
        v_fl = bm.verts.new((-rx, -ry, eave_z))
        v_fr = bm.verts.new((rx, -ry, eave_z))
        v_bl = bm.verts.new((-rx, ry, eave_z))
        v_br = bm.verts.new((rx, ry, eave_z))
        v_rl = bm.verts.new((-rx + inset, 0.0, eave_z + rise))
        v_rr = bm.verts.new((rx - inset, 0.0, eave_z + rise))

        bm.faces.new((v_fl, v_fr, v_rr, v_rl))
        bm.faces.new((v_fr, v_br, v_rr))
        bm.faces.new((v_br, v_bl, v_rl, v_rr))
        bm.faces.new((v_bl, v_fl, v_rl))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()

    roof_obj = bpy.data.objects.new(name, mesh)
    roof_obj.data.materials.append(mats["roof"])
    sol = roof_obj.modifiers.new("Solidify", 'SOLIDIFY')
    sol.thickness = thickness
    sol.offset = 1.0
    link_obj(roof_obj, col)

    # Ridge cap (bubungan)
    if not hip:
        ridge_len = rx * 2.0
        # Closed white gable end walls (ampig) on Left (-rx) and Right (+rx)
        for sign_x, side_name in [(-1.0, "L"), (1.0, "R")]:
            g_mesh = bpy.data.meshes.new(f"{name}_Gable_{side_name}_Mesh")
            gbm = bmesh.new()
            gx = sign_x * (length_y / 2.0 - 0.075)
            # Triangle from -span_x/2 to +span_x/2 at wall_top_z up to ridge
            g_rise = (span_x / 2.0) * math.tan(math.radians(slope_deg))
            v1 = gbm.verts.new((gx, -span_x / 2.0, wall_top_z))
            v2 = gbm.verts.new((gx, span_x / 2.0, wall_top_z))
            # Puncak segitiga tepat di bawah sisi bawah atap (bubungan)
            v3 = gbm.verts.new((gx, 0.0, wall_top_z + g_rise))
            gbm.faces.new((v1, v2, v3))
            bmesh.ops.recalc_face_normals(gbm, faces=gbm.faces)
            gbm.to_mesh(g_mesh)
            gbm.free()
            g_obj = bpy.data.objects.new(f"{name}_Gable_{side_name}", g_mesh)
            g_obj.data.materials.append(mats["wall_ext"])
            g_sol = g_obj.modifiers.new("Solidify", 'SOLIDIFY')
            g_sol.thickness = 0.15
            g_sol.offset = 0.0
            link_obj(g_obj, col)
    else:
        inset = min(ry * 0.85, rx * 0.45)
        ridge_len = (rx - inset) * 2.0
    create_box(name + "_Bubungan", (ridge_len + 0.1, 0.22, 0.16), (0.0, 0.0, eave_z + rise + thickness + 0.04), col, mats["ridge"])

    # Lisplank fascia around eaves (horizontal on F/B; horizontal on L/R only for hip roofs)
    lp_h = 0.22
    lp_t = 0.03
    create_box(name + "_Lisplank_F", (rx * 2.0, lp_t, lp_h), (0.0, -ry - lp_t * 0.5, eave_z + 0.02), col, mats["lisplank"])
    create_box(name + "_Lisplank_B", (rx * 2.0, lp_t, lp_h), (0.0, ry + lp_t * 0.5, eave_z + 0.02), col, mats["lisplank"])
    if hip:
        create_box(name + "_Lisplank_L", (lp_t, ry * 2.0, lp_h), (-rx - lp_t * 0.5, 0.0, eave_z + 0.02), col, mats["lisplank"])
        create_box(name + "_Lisplank_R", (lp_t, ry * 2.0, lp_h), (rx + lp_t * 0.5, 0.0, eave_z + 0.02), col, mats["lisplank"])
    else:
        # Slanted lisplank along the 2 gable edges on Left (-rx) & Right (+rx)
        rafter_len = math.hypot(ry, rise)
        slope_rad = math.atan2(rise, ry)
        for sign_x, s_tag in [(-1.0, "L"), (1.0, "R")]:
            # Front slope edge (-ry to 0)
            create_box(f"{name}_Lisplank_{s_tag}F", (lp_t, rafter_len, lp_h), (sign_x * (rx + lp_t * 0.5), -ry / 2.0, eave_z + rise / 2.0 + 0.02), col, mats["lisplank"], rot=(slope_rad, 0.0, 0.0))
            # Back slope edge (0 to +ry)
            create_box(f"{name}_Lisplank_{s_tag}B", (lp_t, rafter_len, lp_h), (sign_x * (rx + lp_t * 0.5), ry / 2.0, eave_z + rise / 2.0 + 0.02), col, mats["lisplank"], rot=(-slope_rad, 0.0, 0.0))

    return roof_obj


def add_window_unit(parent, prefix, x, y, z_sill, width, height, col, mats, wall_thick=0.15, bays=2, rot_z=0.0):
    """Create aluminum window frame + glass + bovenlicht divider."""
    frame_t = 0.05
    # Outer frame (top, bottom, left, right)
    objs = []
    objs.append(create_box(f"{prefix}_Frame_B", (width, wall_thick + 0.02, frame_t), (x, y, z_sill + frame_t / 2), col, mats["frame"]))
    objs.append(create_box(f"{prefix}_Frame_T", (width, wall_thick + 0.02, frame_t), (x, y, z_sill + height - frame_t / 2), col, mats["frame"]))
    objs.append(create_box(f"{prefix}_Frame_L", (frame_t, wall_thick + 0.02, height), (x - width / 2 + frame_t / 2, y, z_sill + height / 2), col, mats["frame"]))
    objs.append(create_box(f"{prefix}_Frame_R", (frame_t, wall_thick + 0.02, height), (x + width / 2 - frame_t / 2, y, z_sill + height / 2), col, mats["frame"]))
    # Mullions
    for i in range(1, bays):
        mx = x - width / 2 + (width / bays) * i
        objs.append(create_box(f"{prefix}_Mullion_{i}", (frame_t * 0.8, wall_thick + 0.01, height), (mx, y, z_sill + height / 2), col, mats["frame"]))
    # Glass pane
    objs.append(create_box(f"{prefix}_Glass", (width - frame_t, 0.015, height - frame_t), (x, y, z_sill + height / 2), col, mats["glass"]))
    for o in objs:
        o.parent = parent
        if rot_z != 0.0:
            o.rotation_euler = (0, 0, rot_z)


def add_unified_window_unit(parent, prefix, x, y, z_sill, width, height, col, mats, wall_thick=0.15, bays=3, transom_ratio=0.28):
    """Unified aluminum window with integrated top bovenlicht transom inside one frame (matches real SDN Teja II photo)."""
    frame_t = 0.05
    objs = []
    objs.append(create_box(f"{prefix}_Frame_B", (width, wall_thick + 0.02, frame_t), (x, y, z_sill + frame_t / 2), col, mats["frame"]))
    objs.append(create_box(f"{prefix}_Frame_T", (width, wall_thick + 0.02, frame_t), (x, y, z_sill + height - frame_t / 2), col, mats["frame"]))
    objs.append(create_box(f"{prefix}_Frame_L", (frame_t, wall_thick + 0.02, height), (x - width / 2 + frame_t / 2, y, z_sill + height / 2), col, mats["frame"]))
    objs.append(create_box(f"{prefix}_Frame_R", (frame_t, wall_thick + 0.02, height), (x + width / 2 - frame_t / 2, y, z_sill + height / 2), col, mats["frame"]))
    # Horizontal transom bar separating lower panes and upper bovenlicht
    transom_z = z_sill + height * (1.0 - transom_ratio)
    objs.append(create_box(f"{prefix}_Transom", (width, wall_thick + 0.02, frame_t), (x, y, transom_z), col, mats["frame"]))
    for i in range(1, bays):
        mx = x - width / 2 + (width / bays) * i
        objs.append(create_box(f"{prefix}_Mullion_{i}", (frame_t * 0.85, wall_thick + 0.015, height), (mx, y, z_sill + height / 2), col, mats["frame"]))
    objs.append(create_box(f"{prefix}_Glass", (width - frame_t, 0.018, height - frame_t), (x, y, z_sill + height / 2), col, mats["glass"]))
    for o in objs:
        o.parent = parent


def add_room_sign(parent, prefix, label, x, y, z_center, col, mats):
    """Create a 60x20cm room nameplate above the door."""
    board = create_box(f"{prefix}_SignBoard", (0.60, 0.025, 0.20), (x, y, z_center), col, mats["sign_bg"])
    board.parent = parent
    # Blue trim frame around 60x20 board
    trim = create_box(f"{prefix}_SignTrim", (0.62, 0.018, 0.22), (x, y + 0.004, z_center), col, mats["wall_blue"])
    trim.parent = parent

    # 3D Text converted to mesh so it exports cleanly to GLB/Three.js
    txt_data = bpy.data.curves.new(name=f"{prefix}_SignText_Curve", type='FONT')
    txt_data.body = label
    txt_data.align_x = 'CENTER'
    txt_data.align_y = 'CENTER'
    txt_data.size = 0.068
    txt_data.extrude = 0.004
    txt_obj = bpy.data.objects.new(f"{prefix}_SignText", txt_data)
    txt_obj.location = (x, y - 0.014, z_center)
    txt_obj.rotation_euler = (math.radians(90.0), 0.0, 0.0)
    txt_obj.data.materials.append(mats["sign_text"])
    link_obj(txt_obj, col)
    # Convert text curve to mesh for GLB compatibility
    bpy.context.view_layer.objects.active = txt_obj
    txt_obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    txt_obj.select_set(False)
    txt_obj.parent = parent


def add_room_zone(parent, name, label, x0, x1, y0, y1, z0, height, col):
    """Zona ruangan tak terlihat (Empty kubus) untuk web: menentukan ruangan tempat pengunjung berada.

    Empty CUBE berukuran ±1 dikali skala, jadi di Three.js kotak dunianya = sudut (±1, ±1, ±1) x matrixWorld.
    """
    zone = bpy.data.objects.new(f"ROOM_{name}", None)
    zone.empty_display_type = 'CUBE'
    zone.location = ((x0 + x1) / 2.0, (y0 + y1) / 2.0, z0 + height / 2.0)
    zone.scale = ((x1 - x0) / 2.0, (y1 - y0) / 2.0, height / 2.0)
    zone.parent = parent
    link_obj(zone, col)
    zone["room_zone"] = 1
    zone["room"] = label
    return zone


def add_door_unit(parent, prefix, x, y, z_floor, width, height, col, mats, wall_thick=0.15, double=True, swing=1, room=""):
    """Kusen + daun pintu yang bisa dibuka.

    Setiap daun pintu digantung pada Empty engsel bernama ``DOOR_<prefix>_<L|R>``. Di web cukup memutar
    engsel itu pada sumbu tegak (Blender Z / Three.js Y) sebesar nilai custom property ``open_angle``.
    swing: +1 bila ruangan ada di sisi +Y lokal dinding, -1 bila di sisi -Y (pintu selalu membuka ke dalam).
    """
    frame_t = 0.06
    frames = [
        create_box(f"{prefix}_Frame_T", (width, wall_thick + 0.03, frame_t), (x, y, z_floor + height - frame_t / 2), col, mats["frame"]),
        create_box(f"{prefix}_Frame_L", (frame_t, wall_thick + 0.03, height), (x - width / 2 + frame_t / 2, y, z_floor + height / 2), col, mats["frame"]),
        create_box(f"{prefix}_Frame_R", (frame_t, wall_thick + 0.03, height), (x + width / 2 - frame_t / 2, y, z_floor + height / 2), col, mats["frame"]),
    ]
    for o in frames:
        o.parent = parent

    leaf_w = width - 2 * frame_t
    leaf_h = height - frame_t
    lower_h = leaf_h * 0.45
    upper_h = leaf_h * 0.50
    stile = 0.045

    # (tag, posisi engsel, lebar daun, arah daun dari engsel: +1 ke +X, -1 ke -X)
    if double:
        leaves = [("L", x - leaf_w / 2, leaf_w / 2, 1), ("R", x + leaf_w / 2, leaf_w / 2, -1)]
    else:
        leaves = [("L", x - leaf_w / 2, leaf_w, 1)]

    for tag, hx, lw, d in leaves:
        hinge = bpy.data.objects.new(f"DOOR_{prefix}_{tag}", None)
        hinge.empty_display_type = 'SINGLE_ARROW'
        hinge.empty_display_size = 0.3
        # Engsel sedikit ke sisi ruangan agar daun yang terbuka rapat ke dinding dalam
        hinge.location = (hx, y + swing * 0.05, z_floor)
        hinge.parent = parent
        link_obj(hinge, col)
        hinge["door"] = 1
        hinge["open_angle"] = d * swing * math.radians(90.0)
        hinge["room"] = room

        def part(suffix, size, cx, cy, cz, mat):
            o = create_box(f"{prefix}_{tag}_{suffix}", size, (cx, cy, cz), col, mat)
            o.parent = hinge

        mid = d * lw / 2  # pusat daun relatif terhadap engsel
        part("Leaf_Lower", (lw - 0.006, 0.045, lower_h), mid, 0.0, lower_h / 2, mats["door"])
        part("Leaf_MidRail", (lw - 0.006, 0.055, 0.08), mid, 0.0, lower_h + 0.04, mats["frame"])
        part("Leaf_TopRail", (lw - 0.006, 0.055, 0.08), mid, 0.0, leaf_h - 0.04, mats["frame"])
        part("Leaf_StileHinge", (stile, 0.055, leaf_h), d * stile / 2, 0.0, leaf_h / 2, mats["frame"])
        part("Leaf_StileFree", (stile, 0.055, leaf_h), d * (lw - stile / 2), 0.0, leaf_h / 2, mats["frame"])
        part("Leaf_Glass", (lw - 2 * stile, 0.02, upper_h - 0.08), mid, 0.0, lower_h + 0.04 + upper_h / 2, mats["glass"])
        # Gagang di kedua sisi daun, dekat tepi bebas
        hx_rel = d * (lw - 0.08)
        for side, hy in (("Out", -0.04), ("In", 0.04)):
            part(f"Handle_{side}", (0.025, 0.03, 0.24), hx_rel, hy, 1.05, mats["metal_pole"])


def build_wall_segment_with_openings(parent, name, length, height, thick, y_pos, col, mats, openings=None):
    """
    Build a horizontal wall along X centered at x=0, at y=y_pos, from z=0 to z=height (relative to parent).
    openings: list of dicts {'x': center_x, 'w': width, 'z0': bottom, 'z1': top}
    Groups vertically stacked openings (e.g., window + bovenlicht) at the same X span so they never overwrite each other.
    """
    if not openings:
        w = create_box(name, (length, thick, height), (0.0, y_pos, height / 2.0), col, mats["wall_ext"])
        w.parent = parent
        return

    # Group openings by X-column (ox0, ox1)
    columns = []
    for op in sorted(openings, key=lambda o: (o["x"] - o["w"] / 2.0, o["z0"])):
        ox0 = op["x"] - op["w"] / 2.0
        ox1 = op["x"] + op["w"] / 2.0
        if columns and abs(columns[-1]["x0"] - ox0) < 0.05 and abs(columns[-1]["x1"] - ox1) < 0.05:
            columns[-1]["holes"].append((op["z0"], op["z1"]))
        else:
            columns.append({"x0": ox0, "x1": ox1, "cx": op["x"], "w": op["w"], "holes": [(op["z0"], op["z1"])]})

    x_cur = -length / 2.0
    idx = 0
    for col_item in columns:
        ox0 = col_item["x0"]
        ox1 = col_item["x1"]
        if ox0 > x_cur + 0.01:
            sw = ox0 - x_cur
            w = create_box(f"{name}_Pillar_{idx}", (sw, thick, height), (x_cur + sw / 2.0, y_pos, height / 2.0), col, mats["wall_ext"])
            w.parent = parent
            idx += 1

        # Fill only the vertical solid segments between holes in this X-column
        z_cur = 0.0
        for hz0, hz1 in sorted(col_item["holes"]):
            if hz0 > z_cur + 0.01:
                sh = hz0 - z_cur
                w_seg = create_box(f"{name}_Seg_{idx}", (col_item["w"], thick, sh), (col_item["cx"], y_pos, z_cur + sh / 2.0), col, mats["wall_ext"])
                w_seg.parent = parent
                idx += 1
            z_cur = max(z_cur, hz1)

        if z_cur < height - 0.01:
            top_h = height - z_cur
            w_top = create_box(f"{name}_Header_{idx}", (col_item["w"], thick, top_h), (col_item["cx"], y_pos, z_cur + top_h / 2.0), col, mats["wall_ext"])
            w_top.parent = parent
            idx += 1

        x_cur = max(x_cur, ox1)

    if x_cur < length / 2.0 - 0.01:
        sw = length / 2.0 - x_cur
        w = create_box(f"{name}_Pillar_{idx}", (sw, thick, height), (x_cur + sw / 2.0, y_pos, height / 2.0), col, mats["wall_ext"])
        w.parent = parent


# ------------------------------------------------------------------------------
# PERABOT RUANGAN (meja, bangku, papan tulis, meja guru, lemari)
# ------------------------------------------------------------------------------
class BoxBatch:
    """Kumpulkan banyak kotak, lalu gabungkan jadi satu mesh per material.

    Satu kelas berisi ratusan kotak kecil (kaki meja, kaki kursi, dst.). Kalau dibiarkan sebagai objek
    terpisah, web harus menggambar ratusan draw call; setelah digabung cukup beberapa per gedung.
    """

    def __init__(self, name, parent, col):
        self.name = name
        self.parent = parent
        self.col = col
        self.groups = {}
        self.colliders = []

    def add_collider(self, origin, rot_z, half_x, half_y, height):
        """Catat kotak penghalang perabot untuk mode jalan di web.

        Disimpan sebagai [min_x, min_y, min_z, max_x, max_y, max_z] dalam koordinat lokal objek (Blender).
        """
        xs, ys = [], []
        for sx in (-half_x, half_x):
            for sy in (-half_y, half_y):
                px, py, _ = local_point(origin, rot_z, (sx, sy, 0.0))
                xs.append(px)
                ys.append(py)
        self.colliders.append((min(xs), min(ys), origin[2], max(xs), max(ys), origin[2] + height))

    def place(self, mat, size, offset, origin, rot_z=0.0):
        """Tambah kotak berukuran ``size`` di ``offset`` relatif terhadap ``origin`` yang diputar ``rot_z``."""
        if mat.name not in self.groups:
            self.groups[mat.name] = (mat, bmesh.new())
        bm = self.groups[mat.name][1]
        verts = bmesh.ops.create_cube(bm, size=1.0)["verts"]
        bmesh.ops.scale(bm, vec=size, verts=verts)
        if rot_z:
            bmesh.ops.rotate(bm, cent=(0.0, 0.0, 0.0), matrix=Matrix.Rotation(rot_z, 3, 'Z'), verts=verts)
        bmesh.ops.translate(bm, vec=local_point(origin, rot_z, offset), verts=verts)

    def place_cylinder(self, mat, radius_bottom, radius_top, height, offset, origin, rot_z=0.0, segments=14):
        """Tambah silinder/kerucut terpancung tegak (dasar di offset z) relatif terhadap origin."""
        if mat.name not in self.groups:
            self.groups[mat.name] = (mat, bmesh.new())
        bm = self.groups[mat.name][1]
        verts = bmesh.ops.create_cone(bm, cap_ends=True, segments=segments, radius1=radius_bottom, radius2=radius_top, depth=height)["verts"]
        cx, cy, cz = local_point(origin, rot_z, offset)
        bmesh.ops.translate(bm, vec=(cx, cy, cz + height / 2.0), verts=verts)

    def build(self):
        objs = []
        for mat_name, (mat, bm) in self.groups.items():
            mesh = bpy.data.meshes.new(f"{self.name}_{mat_name}_Mesh")
            bm.to_mesh(mesh)
            bm.free()
            obj = bpy.data.objects.new(f"{self.name}_{mat_name}", mesh)
            obj.data.materials.append(mat)
            link_obj(obj, self.col)
            obj.parent = self.parent
            objs.append(obj)
        if objs and self.colliders:
            # Ikut ke glTF sebagai extras -> userData.colliders di Three.js
            objs[0]["colliders"] = [round(v, 3) for box in self.colliders for v in box]
        self.groups = {}
        self.colliders = []
        return objs


class MirroredBatch:
    """Bungkus BoxBatch yang mencerminkan tata letak terhadap sumbu X ruangan.

    Fungsi penataan perabot ditulis untuk pintu di dekat x0. Untuk ruangan yang pintunya di dekat x1,
    semua koordinat dicerminkan (x -> xa + xb - x, rotasi -> -rotasi), jadi tata letaknya ikut pindah sisi.
    """

    def __init__(self, batch, xa, xb):
        self.batch = batch
        self.xa = xa
        self.xb = xb

    def place(self, mat, size, offset, origin, rot_z=0.0):
        mirrored_origin = (self.xa + self.xb - origin[0], origin[1], origin[2])
        mirrored_offset = (-offset[0], offset[1], offset[2])
        self.batch.place(mat, size, mirrored_offset, mirrored_origin, -rot_z)

    def add_collider(self, origin, rot_z, half_x, half_y, height):
        self.batch.add_collider((self.xa + self.xb - origin[0], origin[1], origin[2]), -rot_z, half_x, half_y, height)

    def place_cylinder(self, mat, radius_bottom, radius_top, height, offset, origin, rot_z=0.0, segments=14):
        mirrored_origin = (self.xa + self.xb - origin[0], origin[1], origin[2])
        mirrored_offset = (-offset[0], offset[1], offset[2])
        self.batch.place_cylinder(mat, radius_bottom, radius_top, height, mirrored_offset, mirrored_origin, -rot_z, segments)


def local_point(origin, rot_z, offset):
    """Titik ``offset`` (koordinat perabot) dalam koordinat induk."""
    c, s = math.cos(rot_z), math.sin(rot_z)
    ox, oy, oz = offset
    return (origin[0] + ox * c - oy * s, origin[1] + ox * s + oy * c, origin[2] + oz)


# Arah hadap perabot: sumbu +Y lokal perabot = arah pandang orang yang memakainya.
FACE_POS_X = -math.pi / 2.0
FACE_NEG_X = math.pi / 2.0
FACE_POS_Y = 0.0
FACE_NEG_Y = math.pi


def add_student_desk(batch, mats, origin, rot):
    """Meja siswa ganda 120 x 50 cm, tinggi 66 cm (ukuran SD)."""
    top_h = 0.66
    batch.place(mats["wood_light"], (1.20, 0.50, 0.03), (0.0, 0.0, top_h - 0.015), origin, rot)
    batch.place(mats["wood_dark"], (1.12, 0.40, 0.02), (0.0, 0.02, 0.50), origin, rot)  # rak bawah
    batch.place(mats["wood_dark"], (1.12, 0.02, 0.30), (0.0, 0.23, 0.48), origin, rot)  # panel depan
    leg_h = top_h - 0.03
    for lx in (-0.56, 0.56):
        for ly in (-0.21, 0.21):
            batch.place(mats["furniture_frame"], (0.04, 0.04, leg_h), (lx, ly, leg_h / 2.0), origin, rot)
    batch.add_collider(origin, rot, 0.60, 0.25, top_h)


def add_chair(batch, mats, origin, rot, seat_h=0.38, scale=1.0, mat_key="wood_light"):
    """Bangku dengan sandaran di sisi -Y lokal (di belakang orang yang duduk)."""
    w = 0.38 * scale
    d = 0.36 * scale
    back_h = 0.32 * scale
    batch.place(mats[mat_key], (w, d, 0.025), (0.0, 0.0, seat_h), origin, rot)
    batch.place(mats[mat_key], (w, 0.025, back_h * 0.55), (0.0, -d / 2.0 + 0.0125, seat_h + back_h * 0.58), origin, rot)
    for lx in (-w / 2.0 + 0.02, w / 2.0 - 0.02):
        for ly in (-d / 2.0 + 0.02, d / 2.0 - 0.02):
            leg_h = seat_h if ly > 0 else seat_h + back_h * 0.86
            batch.place(mats["furniture_frame"], (0.03, 0.03, leg_h), (lx, ly, leg_h / 2.0), origin, rot)
    batch.add_collider(origin, rot, w / 2.0, d / 2.0, seat_h + back_h)


def add_teacher_desk(batch, mats, origin, rot, with_chair=True):
    """Meja guru 130 x 65 cm dengan laci di kanan dan panel depan menghadap siswa (+Y lokal)."""
    top_h = 0.76
    body_h = top_h - 0.035
    batch.place(mats["wood_dark"], (1.30, 0.65, 0.035), (0.0, 0.0, top_h - 0.0175), origin, rot)
    batch.place(mats["wood_dark"], (0.42, 0.60, body_h), (0.42, 0.0, body_h / 2.0), origin, rot)
    batch.place(mats["wood_dark"], (0.04, 0.60, body_h), (-0.61, 0.0, body_h / 2.0), origin, rot)
    batch.place(mats["wood_dark"], (1.22, 0.02, 0.45), (0.0, 0.30, top_h - 0.26), origin, rot)
    for i in range(3):
        batch.place(mats["metal_pole"], (0.12, 0.02, 0.015), (0.42, -0.31, 0.16 + i * 0.21), origin, rot)
    batch.add_collider(origin, rot, 0.65, 0.33, top_h)
    if with_chair:
        add_chair(batch, mats, local_point(origin, rot, (0.0, -0.58, 0.0)), rot, seat_h=0.45, scale=1.2, mat_key="wood_dark")


def add_whiteboard(batch, mats, origin, rot, width=2.40, height=1.20, bottom=0.85):
    """Papan tulis yang menempel di dinding; ``origin`` di muka dinding, papan menghadap +Y lokal."""
    zc = bottom + height / 2.0
    batch.place(mats["metal_pole"], (width, 0.03, height), (0.0, 0.015, zc), origin, rot)
    batch.place(mats["whiteboard"], (width - 0.06, 0.035, height - 0.06), (0.0, 0.02, zc), origin, rot)
    batch.place(mats["metal_pole"], (width * 0.8, 0.07, 0.025), (0.0, 0.05, bottom - 0.01), origin, rot)


def add_cupboard(batch, mats, origin, rot, width=1.00, depth=0.45, height=1.80):
    """Lemari kelas dua pintu; ``origin`` di tengah alas, pintu menghadap +Y lokal."""
    batch.place(mats["wood_dark"], (width, depth, height), (0.0, 0.0, height / 2.0), origin, rot)
    for side in (-1, 1):
        batch.place(mats["wood_light"], (width / 2.0 - 0.03, 0.02, height - 0.12), (side * width / 4.0, depth / 2.0 + 0.01, height / 2.0 + 0.02), origin, rot)
        batch.place(mats["metal_pole"], (0.02, 0.02, 0.16), (side * 0.05, depth / 2.0 + 0.03, height * 0.55), origin, rot)
    batch.add_collider(origin, rot, width / 2.0, depth / 2.0 + 0.04, height)


def add_squat_toilet(batch, mats, origin, rot):
    """Kloset jongkok keramik putih dengan pijakan kaki; lubang di sisi +Y lokal."""
    batch.place(mats["keramik_putih"], (0.44, 0.58, 0.05), (0.0, 0.0, 0.025), origin, rot)
    batch.place(mats["lubang_kloset"], (0.20, 0.30, 0.008), (0.0, 0.08, 0.052), origin, rot)
    for side in (-1, 1):
        batch.place(mats["keramik_putih"], (0.11, 0.24, 0.03), (side * 0.15, -0.14, 0.065), origin, rot)
    # Rendah sekali, tapi tetap dicatat agar pengunjung tidak berdiri di atas kloset
    batch.add_collider(origin, rot, 0.22, 0.29, 0.50)


def add_bucket_with_scoop(batch, mats, origin, rot):
    """Ember plastik biru berisi air dengan gayung merah."""
    batch.place_cylinder(mats["ember"], 0.13, 0.16, 0.32, (0.0, 0.0, 0.0), origin, rot)
    batch.place_cylinder(mats["air"], 0.145, 0.145, 0.01, (0.0, 0.0, 0.27), origin, rot)
    batch.place_cylinder(mats["gayung"], 0.07, 0.08, 0.09, (0.03, 0.02, 0.26), origin, rot)
    batch.place(mats["gayung"], (0.03, 0.16, 0.025), (0.03, 0.15, 0.33), origin, rot)
    # Lebih tinggi dari ember aslinya agar tidak dianggap anak tangga oleh mode jalan
    batch.add_collider(origin, rot, 0.17, 0.17, 0.60)


def add_washbasin(batch, mats, origin, rot):
    """Wastafel berkaki dengan keran dan cermin di dinding; menghadap +Y lokal, origin di muka dinding."""
    batch.place(mats["keramik_putih"], (0.16, 0.16, 0.72), (0.0, 0.18, 0.36), origin, rot)  # kaki
    batch.place(mats["keramik_putih"], (0.52, 0.40, 0.16), (0.0, 0.22, 0.80), origin, rot)  # mangkuk
    batch.place(mats["air"], (0.40, 0.28, 0.01), (0.0, 0.24, 0.885), origin, rot)
    batch.place(mats["metal_pole"], (0.04, 0.04, 0.14), (0.0, 0.06, 0.95), origin, rot)  # keran
    batch.place(mats["metal_pole"], (0.03, 0.12, 0.03), (0.0, 0.11, 1.01), origin, rot)
    batch.place(mats["metal_pole"], (0.50, 0.02, 0.64), (0.0, 0.01, 1.55), origin, rot)  # bingkai cermin
    batch.place(mats["glass"], (0.46, 0.02, 0.60), (0.0, 0.02, 1.55), origin, rot)
    batch.add_collider(local_point(origin, rot, (0.0, 0.22, 0.0)), rot, 0.27, 0.21, 0.95)


def furnish_toilet_stalls(batch, mats, stalls, y_back, z):
    """Isi tiap bilik toilet: kloset jongkok di tengah dekat dinding belakang, ember di pojok."""
    for sx0, sx1 in stalls:
        cx = (sx0 + sx1) / 2.0
        add_squat_toilet(batch, mats, (cx, y_back - 0.70, z), FACE_NEG_Y)
        add_bucket_with_scoop(batch, mats, (sx1 - 0.24, y_back - 0.26, z), FACE_NEG_Y)


def add_uks_bed(batch, mats, origin, rot):
    """Tempat tidur UKS 90 x 190 cm; kepala di sisi +Y lokal."""
    for lx in (-0.42, 0.42):
        for ly in (-0.92, 0.92):
            batch.place(mats["steel_grey"], (0.04, 0.04, 0.50), (lx, ly, 0.25), origin, rot)
    for lx in (-0.42, 0.42):
        batch.place(mats["steel_grey"], (0.04, 1.88, 0.05), (lx, 0.0, 0.47), origin, rot)
    batch.place(mats["steel_grey"], (0.88, 0.04, 0.45), (0.0, 0.94, 0.72), origin, rot)  # kepala
    batch.place(mats["kasur"], (0.84, 1.84, 0.14), (0.0, 0.0, 0.56), origin, rot)
    batch.place(mats["sprei"], (0.86, 1.20, 0.02), (0.0, -0.30, 0.64), origin, rot)
    batch.place(mats["kasur"], (0.58, 0.32, 0.10), (0.0, 0.70, 0.68), origin, rot)  # bantal
    batch.add_collider(origin, rot, 0.46, 0.96, 0.95)


def add_medicine_cabinet(batch, mats, origin, rot):
    """Lemari obat putih berpintu kaca dengan tanda palang merah; menghadap +Y lokal."""
    w, d, h = 0.90, 0.40, 1.80
    batch.place(mats["whiteboard"], (w, d, h), (0.0, 0.0, h / 2.0), origin, rot)
    for side in (-1, 1):
        batch.place(mats["glass"], (w / 2.0 - 0.05, 0.02, 0.95), (side * w / 4.0, d / 2.0 + 0.01, 1.20), origin, rot)
        batch.place(mats["whiteboard"], (w / 2.0 - 0.05, 0.02, 0.55), (side * w / 4.0, d / 2.0 + 0.01, 0.36), origin, rot)
    batch.place(mats["flag_red"], (0.22, 0.02, 0.07), (0.0, d / 2.0 + 0.025, 1.62), origin, rot)
    batch.place(mats["flag_red"], (0.07, 0.02, 0.22), (0.0, d / 2.0 + 0.025, 1.62), origin, rot)
    batch.add_collider(origin, rot, w / 2.0, d / 2.0 + 0.03, h)


def add_side_table_p3k(batch, mats, origin, rot):
    """Meja kecil dengan kotak P3K putih bertanda palang merah."""
    batch.place(mats["wood_light"], (0.80, 0.45, 0.03), (0.0, 0.0, 0.735), origin, rot)
    for lx in (-0.37, 0.37):
        for ly in (-0.19, 0.19):
            batch.place(mats["furniture_frame"], (0.03, 0.03, 0.72), (lx, ly, 0.36), origin, rot)
    batch.place(mats["whiteboard"], (0.36, 0.22, 0.20), (-0.12, 0.0, 0.85), origin, rot)
    batch.place(mats["flag_red"], (0.12, 0.01, 0.04), (-0.12, 0.115, 0.86), origin, rot)
    batch.place(mats["flag_red"], (0.04, 0.01, 0.12), (-0.12, 0.115, 0.86), origin, rot)
    batch.add_collider(origin, rot, 0.40, 0.23, 0.95)


def add_body_scale(batch, mats, origin, rot):
    """Timbangan badan berdiri dengan tiang pengukur tinggi."""
    batch.place(mats["steel_grey"], (0.36, 0.40, 0.06), (0.0, 0.0, 0.03), origin, rot)
    batch.place(mats["steel_grey"], (0.04, 0.04, 1.45), (0.0, 0.18, 0.75), origin, rot)
    batch.place(mats["plastic_dark"], (0.22, 0.08, 0.14), (0.0, 0.16, 1.10), origin, rot)
    batch.add_collider(origin, rot, 0.20, 0.22, 1.50)


def add_bookshelf(batch, mats, origin, rot, width=1.20, height=1.80, depth=0.35, variant=0):
    """Rak buku kayu 5 tingkat berisi deretan buku warna-warni; menghadap +Y lokal."""
    t = 0.03
    batch.place(mats["wood_dark"], (width, t, height), (0.0, -depth / 2.0 + t / 2.0, height / 2.0), origin, rot)  # punggung
    for sx in (-1, 1):
        batch.place(mats["wood_dark"], (t, depth, height), (sx * (width / 2.0 - t / 2.0), 0.0, height / 2.0), origin, rot)
    shelf_z = [0.06, 0.42, 0.78, 1.14, 1.50, height - t / 2.0]
    for sz in shelf_z:
        batch.place(mats["wood_dark"], (width - 2 * t, depth, t), (0.0, 0.0, sz), origin, rot)
    colors = ["binder_red", "binder_blue", "binder_green", "paper_yellow", "wood_light"]
    inner = width - 2 * t - 0.04
    for level, sz in enumerate(shelf_z[:-1]):
        segs = 4
        seg_w = inner / segs
        for i in range(segs):
            key = colors[(i + level + variant) % len(colors)]
            book_h = 0.24 + 0.05 * ((i * 7 + level * 3 + variant) % 3)
            bx = -inner / 2.0 + seg_w * (i + 0.5)
            batch.place(mats[key], (seg_w - 0.02, depth - 0.08, book_h), (bx, 0.01, sz + t / 2.0 + book_h / 2.0), origin, rot)
    batch.add_collider(origin, rot, width / 2.0, depth / 2.0, height)


def add_reading_table(batch, mats, origin, seats_per_side=2):
    """Meja baca 160 x 80 cm memanjang di sumbu X lokal, kursi di kedua sisi panjang."""
    top_h = 0.72
    batch.place(mats["wood_light"], (1.60, 0.80, 0.04), (0.0, 0.0, top_h - 0.02), origin, 0.0)
    for lx in (-0.74, 0.74):
        for ly in (-0.34, 0.34):
            batch.place(mats["furniture_frame"], (0.05, 0.05, top_h - 0.04), (lx, ly, (top_h - 0.04) / 2.0), origin, 0.0)
    batch.add_collider(origin, 0.0, 0.80, 0.40, top_h)
    offsets = [-0.40, 0.40] if seats_per_side == 2 else [0.0]
    for cx in offsets:
        add_chair(batch, mats, (origin[0] + cx, origin[1] - 0.62, origin[2]), FACE_POS_Y)
        add_chair(batch, mats, (origin[0] + cx, origin[1] + 0.62, origin[2]), FACE_NEG_Y)


def furnish_uks(batch, mats, x0, x1, y0, y1, z):
    """Ruang UKS (koordinat lokal gedung 5).

    Pintu barat (y0) dan timur (y1) ada di tengah ruangan, jadi lajur x di tengah dibiarkan kosong:
    2 tempat tidur di dinding utara (x0), lemari obat, meja P3K, dan timbangan di dinding sekat (x1).
    """
    for by in (-1.15, 1.05):
        add_uks_bed(batch, mats, (x0 + 0.48, by, z), FACE_POS_Y)
    add_medicine_cabinet(batch, mats, (x1 - 0.21, 1.35, z), FACE_NEG_X)
    add_side_table_p3k(batch, mats, (x1 - 0.24, -1.20, z), FACE_NEG_X)
    add_body_scale(batch, mats, (x1 - 0.24, 0.05, z), FACE_NEG_X)


def furnish_library(batch, mats, x0, x1, y0, y1, z):
    """Perpustakaan (koordinat lokal gedung 5).

    Pintu ganda di dinding barat (y0) dekat sekat UKS (x0). Rak buku di dinding selatan (x1) dan sekat (x0),
    4 meja baca di tengah, meja pustakawan dengan komputer di dinding barat dekat pintu.
    """
    for i, ry in enumerate((-2.6, -1.3, 0.0, 1.3, 2.6)):
        add_bookshelf(batch, mats, (x1 - 0.18, ry, z), FACE_NEG_X, variant=i)
    for i, ry in enumerate((0.6, 1.9)):
        add_bookshelf(batch, mats, (x0 + 0.18, ry, z), FACE_POS_X, variant=i + 2)
    for tx in (0.9, 3.2):
        for ty in (-0.9, 1.4):
            add_reading_table(batch, mats, (tx, ty, z))
    desk = (0.3, y0 + 0.90, z)
    add_teacher_desk(batch, mats, desk, FACE_POS_Y)
    add_computer(batch, mats, desk, FACE_POS_Y)


def furnish_classroom(batch, mats, x0, x1, y0, y1, z, n_students, row_start=2.45, row_pitch=1.05, cupboards="right"):
    """Isi ruang kelas.

    Papan tulis dan meja guru di dinding kiri (x0), siswa menghadap -X, lemari di dinding kanan (x1).
    Pintu ada di dinding depan (y0) dekat x0, jadi kolom meja digeser sedikit ke belakang.
    """
    ymid = (y0 + y1) / 2.0
    add_whiteboard(batch, mats, (x0, ymid, z), FACE_POS_X)
    add_teacher_desk(batch, mats, (x0 + 1.15, y1 - 1.45, z), FACE_POS_X)
    if cupboards == "right":
        for cy in (y1 - 0.75, y1 - 1.80):
            add_cupboard(batch, mats, (x1 - 0.23, cy, z), FACE_NEG_X)
    else:
        # Dinding kanan dipakai hal lain (mis. komputer): satu lemari di pojok belakang dekat papan tulis
        add_cupboard(batch, mats, (x0 + 0.70, y1 - 0.23, z), FACE_NEG_Y)

    n_desks = math.ceil(n_students / 2)
    cols = [ymid - 1.8, ymid + 0.2, ymid + 2.2]
    seats_left = n_students
    placed = 0
    row = 0
    while placed < n_desks:
        dx = x0 + row_start + row * row_pitch
        for cy in cols:
            if placed >= n_desks:
                break
            origin = (dx, cy, z)
            add_student_desk(batch, mats, origin, FACE_NEG_X)
            for sx in (-0.30, 0.30):
                if seats_left > 0:
                    add_chair(batch, mats, local_point(origin, FACE_NEG_X, (sx, -0.42, 0.0)), FACE_NEG_X)
                    seats_left -= 1
            placed += 1
        row += 1


def add_admin_items(batch, mats, origin, rot, variant=0):
    """Perlengkapan administrasi di atas meja guru: map berdiri, tumpukan kertas, dan wadah pulpen."""
    top = 0.76
    colors = ["binder_red", "binder_blue", "binder_green"]
    for i in range(3):
        key = colors[(i + variant) % 3]
        batch.place(mats[key], (0.05, 0.26, 0.31), (-0.52 + i * 0.065, 0.12, top + 0.155), origin, rot)
    batch.place(mats["paper"], (0.30, 0.22, 0.03 + 0.01 * (variant % 3)), (0.02, 0.02, top + 0.02), origin, rot)
    batch.place(mats["paper_yellow"], (0.22, 0.16, 0.012), (0.10, 0.06, top + 0.045), origin, rot)
    batch.place(mats["plastic_dark"], (0.07, 0.07, 0.10), (0.48, 0.20, top + 0.05), origin, rot)


def add_computer(batch, mats, origin, rot):
    """Monitor, keyboard, dan CPU untuk meja operator."""
    top = 0.76
    batch.place(mats["plastic_dark"], (0.18, 0.14, 0.012), (0.10, 0.17, top + 0.006), origin, rot)
    batch.place(mats["plastic_dark"], (0.05, 0.04, 0.12), (0.10, 0.19, top + 0.07), origin, rot)
    batch.place(mats["plastic_dark"], (0.54, 0.03, 0.34), (0.10, 0.19, top + 0.30), origin, rot)
    batch.place(mats["glass"], (0.50, 0.01, 0.30), (0.10, 0.17, top + 0.30), origin, rot)
    batch.place(mats["plastic_dark"], (0.42, 0.14, 0.02), (0.10, -0.12, top + 0.01), origin, rot)
    batch.place(mats["plastic_dark"], (0.18, 0.42, 0.40), (-0.40, 0.02, 0.20), origin, rot)


def add_printer(batch, mats, origin, rot):
    """Printer di atas meja kecil."""
    batch.place(mats["wood_dark"], (0.60, 0.45, 0.03), (0.0, 0.0, 0.715), origin, rot)
    for lx in (-0.27, 0.27):
        for ly in (-0.19, 0.19):
            batch.place(mats["furniture_frame"], (0.03, 0.03, 0.70), (lx, ly, 0.35), origin, rot)
    batch.place(mats["plastic_dark"], (0.45, 0.35, 0.20), (0.0, 0.0, 0.83), origin, rot)
    batch.place(mats["paper"], (0.22, 0.12, 0.01), (0.0, 0.20, 0.80), origin, rot)
    batch.add_collider(origin, rot, 0.30, 0.23, 0.95)


def add_filing_cabinet(batch, mats, origin, rot):
    """Lemari arsip besi 4 laci; laci menghadap +Y lokal."""
    w, d, h = 0.47, 0.62, 1.32
    batch.place(mats["steel_grey"], (w, d, h), (0.0, 0.0, h / 2.0), origin, rot)
    for i in range(4):
        zc = 0.17 + i * 0.32
        batch.place(mats["steel_grey"], (w - 0.04, 0.015, 0.28), (0.0, d / 2.0 + 0.008, zc), origin, rot)
        batch.place(mats["plastic_dark"], (0.14, 0.02, 0.025), (0.0, d / 2.0 + 0.02, zc + 0.08), origin, rot)
    batch.add_collider(origin, rot, w / 2.0, d / 2.0 + 0.03, h)


def add_notice_board(batch, mats, origin, rot, width=1.80, height=1.00, bottom=1.00):
    """Papan informasi gabus berbingkai kayu dengan beberapa lembar pengumuman."""
    zc = bottom + height / 2.0
    batch.place(mats["wood_dark"], (width, 0.03, height), (0.0, 0.015, zc), origin, rot)
    batch.place(mats["cork"], (width - 0.08, 0.035, height - 0.08), (0.0, 0.02, zc), origin, rot)
    sheets = [(-0.62, 0.18, "paper"), (-0.22, 0.20, "paper_yellow"), (0.20, 0.16, "paper"), (0.60, 0.22, "paper"),
              (-0.45, -0.22, "paper_yellow"), (0.02, -0.20, "paper"), (0.45, -0.18, "paper_yellow")]
    for sx, sz, key in sheets:
        batch.place(mats[key], (0.21, 0.01, 0.29), (sx, 0.04, zc + sz), origin, rot)


def add_water_dispenser(batch, mats, origin, rot):
    """Dispenser air dengan galon."""
    batch.place(mats["whiteboard"], (0.30, 0.30, 0.95), (0.0, 0.0, 0.475), origin, rot)
    batch.place(mats["plastic_dark"], (0.18, 0.02, 0.14), (0.0, 0.16, 0.72), origin, rot)
    batch.place(mats["glass"], (0.26, 0.26, 0.40), (0.0, 0.0, 1.15), origin, rot)
    batch.add_collider(origin, rot, 0.16, 0.16, 1.35)


def furnish_teacher_room(batch, mats, x0, x1, y0, y1, z):
    """Ruang guru: meja administrasi tiap guru, meja operator, arsip, papan informasi, dan dispenser.

    Pintu ada di dinding depan (y0) dekat x0, jendela di dinding belakang (y1).
    - 4 meja guru berjajar di bawah jendela belakang, menghadap dinding.
    - 1 pulau berisi 4 meja saling membelakangi di tengah: 3 meja guru + 1 meja operator (komputer).
    - 2 lemari kayu dan 2 lemari arsip besi di dinding kanan (x1), printer di sebelah meja operator.
    - 2 lemari kayu dan papan informasi di dinding kiri (x0), dispenser di pojok depan kanan.
    """
    ym = (y0 + y1) / 2.0
    variant = 0

    # Deretan meja di bawah jendela belakang
    for i in range(4):
        origin = (x0 + 1.00 + i * 1.45, y1 - 0.40, z)
        add_teacher_desk(batch, mats, origin, FACE_POS_Y)
        add_admin_items(batch, mats, origin, FACE_POS_Y, variant)
        variant += 1

    # Pulau meja di tengah (saling membelakangi)
    yc = ym - 0.35
    xc = x0 + 3.55
    island = [
        ((xc - 0.68, yc - 0.33), FACE_POS_Y),
        ((xc + 0.68, yc - 0.33), FACE_POS_Y),
        ((xc - 0.68, yc + 0.33), FACE_NEG_Y),
        ((xc + 0.68, yc + 0.33), FACE_NEG_Y),
    ]
    for idx, ((dx, dy), rot) in enumerate(island):
        # Baris depan duduk menghadap jendela (+Y), baris belakang menghadap pintu (-Y);
        # panel depan keduanya bertemu di tengah pulau.
        origin = (dx, dy, z)
        add_teacher_desk(batch, mats, origin, rot)
        if idx == 1:
            add_computer(batch, mats, origin, rot)
        else:
            add_admin_items(batch, mats, origin, rot, variant)
            variant += 1
    add_printer(batch, mats, (xc + 1.75, yc - 0.33, z), FACE_POS_Y)

    # Dinding kanan: lemari kayu dan lemari arsip besi
    add_cupboard(batch, mats, (x1 - 0.23, ym + 0.75, z), FACE_NEG_X)
    add_cupboard(batch, mats, (x1 - 0.23, ym - 0.30, z), FACE_NEG_X)
    for cy in (ym - 1.10, ym - 1.62):
        add_filing_cabinet(batch, mats, (x1 - 0.32, cy, z), FACE_NEG_X)

    # Dinding kiri: 2 lemari di sisi belakang, papan informasi & jadwal piket di sisi pintu
    for cy in (ym + 1.35, ym + 0.30):
        add_cupboard(batch, mats, (x0 + 0.23, cy, z), FACE_POS_X)
    add_notice_board(batch, mats, (x0, ym - 1.55, z), FACE_POS_X, width=1.60)

    # Pojok depan kanan: dispenser air
    add_water_dispenser(batch, mats, (x1 - 0.30, y0 + 0.35, z), FACE_POS_Y)


def furnish_headmaster_room(batch, mats, x0, x1, y0, y1, z):
    """Ruang kepala sekolah: meja kerja menghadap pintu, 2 kursi tamu, dan lemari."""
    xm = (x0 + x1) / 2.0 + 0.2
    desk = (xm, y1 - 1.25, z)
    add_teacher_desk(batch, mats, desk, FACE_NEG_Y)
    for sx in (-0.35, 0.35):
        add_chair(batch, mats, local_point(desk, FACE_NEG_Y, (sx, 0.95, 0.0)), FACE_POS_Y, seat_h=0.45, scale=1.2, mat_key="wood_dark")
    add_cupboard(batch, mats, (x0 + 0.23, y1 - 0.75, z), FACE_POS_X)


# ------------------------------------------------------------------------------
# BUILDING ASSEMBLER (Modular Indonesian SD Building based on DED)
# ------------------------------------------------------------------------------
def build_uks_perpus_block(world_pos, col, mats):
    """
    Build Bangunan 5 (UKS 3.0m North + Perpustakaan 8.0m South = 11.0m N-S x 7.0m E-W)
    matching all 3 photos & ARS-23:
      - Main Pelana roof (ridge N-S), North wall has 1x 3-pane BV-1, South wall has NO glass.
      - West side (yard): veranda with columns + dark doors & windows.
      - East side (road): 2 protruding gable porticos (UKS & Perpus) with blue columns & concrete canopy.
    """
    name = "Bangunan5_UKS_Perpus"
    root = bpy.data.objects.new(f"BLD_{name}_Root", None)
    root.location = world_pos
    # Local +X = North-South (length 11.0m), Local -Y = West (yard), Local +Y = East (road)
    root.rotation_euler = (0.0, 0.0, math.radians(-90.0))
    link_obj(root, col)

    total_len = 11.00
    depth = 7.00
    west_ver = 1.60
    east_ver = 1.80
    wall_h = 3.45
    plinth_h = 0.40
    wall_t = 0.15

    # Full floor slab & plinth covering main room + West veranda + East veranda
    full_d = depth + west_ver + east_ver
    center_y = (east_ver - west_ver) / 2.0

    plinth = create_box(f"{name}_Plinth", (total_len + 0.20, full_d + 0.20, plinth_h), (0.0, center_y, plinth_h / 2.0), col, mats["plinth"])
    plinth.parent = root

    floor = create_box(f"{name}_Floor_Granit", (total_len, full_d, 0.03), (0.0, center_y, plinth_h + 0.015), col, mats["granit"])
    floor.parent = root
    f_uv = floor.data.uv_layers.new(name="UVMap")
    for poly in floor.data.polygons:
        for loop_idx in poly.loop_indices:
            v = floor.data.vertices[floor.data.loops[loop_idx].vertex_index].co
            f_uv.data[loop_idx].uv = (v.x, v.y)

    # Partition wall between UKS (3.0m North -> x=-5.5..-2.5) and Perpus (8.0m South -> x=-2.5..+5.5)
    part = create_box(f"{name}_PartWall", (wall_t, depth - 2 * wall_t, wall_h), (-2.50, 0.0, plinth_h + wall_h / 2.0), col, mats["wall_ext"])
    part.parent = root

    # West Wall (facing yard, local y = -depth/2): 2 doors + windows
    west_y = -depth / 2.0 + wall_t / 2.0
    west_openings = [
        {"x": -3.80, "w": 1.00, "z0": 0.0, "z1": 2.25},
        {"x": -1.40, "w": 1.20, "z0": 0.0, "z1": 2.25},
        {"x": 1.20, "w": 1.80, "z0": 0.85, "z1": 2.45},
        {"x": 3.60, "w": 1.80, "z0": 0.85, "z1": 2.45},
    ]
    add_door_unit(root, f"{name}_WestDoor_UKS", -3.80, west_y, plinth_h, 1.00, 2.25, col, mats, double=False, swing=1, room="UKS")
    add_door_unit(root, f"{name}_WestDoor_Perpus", -1.40, west_y, plinth_h, 1.20, 2.25, col, mats, double=True, swing=1, room="Perpustakaan")
    add_unified_window_unit(root, f"{name}_WestWin_1", 1.20, west_y, plinth_h + 0.85, 1.80, 1.60, col, mats, bays=3, transom_ratio=0.26)
    add_unified_window_unit(root, f"{name}_WestWin_2", 3.60, west_y, plinth_h + 0.85, 1.80, 1.60, col, mats, bays=3, transom_ratio=0.26)

    # East Wall (facing road, local y = +depth/2): UKS door+window & Perpus windows
    east_y = depth / 2.0 - wall_t / 2.0
    east_openings = [
        {"x": -4.00, "w": 1.10, "z0": 0.0, "z1": 2.35},
        {"x": -2.40, "w": 1.30, "z0": 0.85, "z1": 2.35},
        {"x": 0.40, "w": 1.80, "z0": 0.85, "z1": 2.35},
        {"x": 3.50, "w": 1.80, "z0": 0.85, "z1": 2.35},
    ]
    add_door_unit(root, f"{name}_EastDoor_UKS", -4.00, east_y, plinth_h, 1.10, 2.35, col, mats, double=False, swing=-1, room="UKS")
    add_unified_window_unit(root, f"{name}_EastWin_UKS", -2.40, east_y, plinth_h + 0.85, 1.30, 1.50, col, mats, bays=2, transom_ratio=0.26)
    add_unified_window_unit(root, f"{name}_EastWin_Perp1", 0.40, east_y, plinth_h + 0.85, 1.80, 1.50, col, mats, bays=3, transom_ratio=0.26)
    add_unified_window_unit(root, f"{name}_EastWin_Perp2", 3.50, east_y, plinth_h + 0.85, 1.80, 1.50, col, mats, bays=3, transom_ratio=0.26)

    w_anchor = bpy.data.objects.new(f"{name}_Walls_Anchor", None)
    w_anchor.location = (0.0, 0.0, plinth_h)
    w_anchor.parent = root
    link_obj(w_anchor, col)
    build_wall_segment_with_openings(w_anchor, f"{name}_WestWall", total_len, wall_h, wall_t, west_y, col, mats, west_openings)
    build_wall_segment_with_openings(w_anchor, f"{name}_EastWall", total_len, wall_h, wall_t, east_y, col, mats, east_openings)

    # North wall (local x = -5.5, facing car gate): 1x 3-pane high BV-1 transom window
    n_anchor = bpy.data.objects.new(f"{name}_NorthWall_Anchor", None)
    n_anchor.location = (-total_len / 2.0 + wall_t / 2.0, 0.0, plinth_h)
    n_anchor.rotation_euler = (0.0, 0.0, math.radians(90.0))
    n_anchor.parent = root
    link_obj(n_anchor, col)
    n_openings = [{"x": 0.0, "w": 1.60, "z0": 2.15, "z1": 2.55}]
    build_wall_segment_with_openings(n_anchor, f"{name}_NorthWall", depth, wall_h, wall_t, 0.0, col, mats, n_openings)
    add_window_unit(n_anchor, f"{name}_NorthBV", 0.0, 0.0, 2.15, 1.60, 0.40, col, mats, bays=3)

    # South wall (local x = +5.5): SOLID WHITE, NO GLASS/WINDOWS
    south_w = create_box(f"{name}_SouthWall", (wall_t, depth, wall_h), (total_len / 2.0 - wall_t / 2.0, 0.0, plinth_h + wall_h / 2.0), col, mats["wall_ext"])
    south_w.parent = root

    # West veranda thin steel columns with blue pedestals (matching photo 3)
    w_col_y = -depth / 2.0 - west_ver + 0.15
    for c_idx, cx in enumerate([-5.2, -2.5, 0.2, 2.8, 5.2]):
        ped = create_box(f"{name}_WColPed_{c_idx}", (0.24, 0.24, 0.42), (cx, w_col_y, plinth_h + 0.21), col, mats["wall_blue"])
        ped.parent = root
        post = create_box(f"{name}_WCol_{c_idx}", (0.10, 0.10, wall_h - 0.10), (cx, w_col_y, plinth_h + (wall_h - 0.10) / 2.0), col, mats["metal_pole"])
        post.parent = root
    # Balok teras barat di atas tiang besi, puncaknya menyentuh sisi bawah atap
    w_beam = create_box(f"{name}_WestBeam", (total_len, 0.16, 0.22), (0.0, w_col_y, plinth_h + wall_h - 0.03), col, mats["wall_white"])
    w_beam.parent = root

    # Main Pelana Roof (covering main body + West veranda)
    main_roof_anchor = bpy.data.objects.new(f"{name}_Roof_Anchor", None)
    main_roof_anchor.location = (0.0, -west_ver / 2.0, 0.0)
    main_roof_anchor.parent = root
    link_obj(main_roof_anchor, col)
    main_roof = create_gable_roof(
        f"{name}_Roof",
        span_x=depth + west_ver,
        length_y=total_len,
        wall_top_z=plinth_h + wall_h,
        overhang_x=0.70,
        overhang_y=0.75,
        slope_deg=27.0,
        col=col,
        mats=mats,
        hip=False,
    )
    main_roof.parent = main_roof_anchor
    for obj in list(col.objects):
        if obj.name.startswith(f"{name}_Roof_") and obj != main_roof_anchor:
            obj.parent = main_roof_anchor

    # East side: TWO protruding gable porticos (UKS at x=-3.8, Perpus at x=+2.2) matching photo 2!
    e_col_y = depth / 2.0 + east_ver - 0.18
    for p_idx, (px, pw) in enumerate([(-3.6, 3.2), (2.2, 4.2)]):
        # 2 bright-blue columns
        for s_idx, sx in enumerate([px - pw / 2.0 + 0.22, px + pw / 2.0 - 0.22]):
            col_b = create_box(f"{name}_PorticoCol_{p_idx}_{s_idx}", (0.28, 0.28, wall_h - 0.05), (sx, e_col_y, plinth_h + (wall_h - 0.05) / 2.0), col, mats["wall_blue"])
            col_b.parent = root
        # Horizontal white concrete canopy slab (topi-topi)
        canopy_top = plinth_h + wall_h + 0.09
        canopy = create_box(f"{name}_PorticoCanopy_{p_idx}", (pw + 0.30, east_ver + 0.40, 0.14), (px, depth / 2.0 + east_ver / 2.0, canopy_top - 0.07), col, mats["wall_white"])
        canopy.parent = root
        # Small perpendicular Pelana gable roof for each portico
        p_anchor = bpy.data.objects.new(f"{name}_PorticoRoof_Anchor_{p_idx}", None)
        p_anchor.location = (px, depth / 2.0 + east_ver / 2.0, 0.0)
        p_anchor.rotation_euler = (0.0, 0.0, math.radians(90.0))
        p_anchor.parent = root
        link_obj(p_anchor, col)
        p_roof = create_gable_roof(
            f"{name}_PorticoRoof_{p_idx}",
            span_x=pw + 0.30,
            length_y=east_ver + 0.60,
            wall_top_z=canopy_top,
            overhang_x=0.35,
            overhang_y=0.35,
            slope_deg=26.0,
            col=col,
            mats=mats,
            hip=False,
        )
        p_roof.parent = p_anchor
        for obj in list(col.objects):
            if obj.name.startswith(f"{name}_PorticoRoof_{p_idx}_") and obj != p_anchor:
                obj.parent = p_anchor

    # Perabot: UKS (x -5.5..-2.5) dan Perpustakaan (x -2.5..+5.5), lantai di plinth + 0.03
    furniture = BoxBatch(f"{name}_Perabot", root, col)
    fz = plinth_h + 0.03
    fy0 = -depth / 2.0 + wall_t
    fy1 = depth / 2.0 - wall_t
    furnish_uks(furniture, mats, -total_len / 2.0 + wall_t, -2.5 - wall_t / 2.0, fy0, fy1, fz)
    furnish_library(furniture, mats, -2.5 + wall_t / 2.0, total_len / 2.0 - wall_t, fy0, fy1, fz)
    furniture.build()
    add_room_zone(root, f"{name}_UKS", "UKS", -total_len / 2.0, -2.5, -depth / 2.0, depth / 2.0, plinth_h, wall_h, col)
    add_room_zone(root, f"{name}_Perpus", "Perpustakaan", -2.5, total_len / 2.0, -depth / 2.0, depth / 2.0, plinth_h, wall_h, col)

    return root


def build_school_block(name, world_pos, rot_z_deg, rooms, depth, veranda_depth, wall_h, col, mats, is_toilet=False, labkom_mode=False, hip_roof=True, bench_mat=None, has_planter=False):
    """
    Create a complete multi-room school building block.
    Local orientation:
      +X = along building length
      -Y = FRONT (facing Lapangan / veranda side)
      +Y = BACK
      +Z = Up (z=0 is ground, plinth is 0.40m high)
    rooms: list of dicts {'name': str, 'len': float, 'doors': int, 'windows': int}
    """
    root = bpy.data.objects.new(f"BLD_{name}_Root", None)
    root.location = world_pos
    root.rotation_euler = (0.0, 0.0, math.radians(rot_z_deg))
    link_obj(root, col)

    total_len = sum(r["len"] for r in rooms)
    plinth_h = 0.40
    wall_t = 0.15
    furniture = BoxBatch(f"{name}_Perabot", root, col)

    # 1. Foundation Plinth & Floor Slab (Granit Tile 60x60)
    # Main room footprint: y from -depth/2 to +depth/2
    # Veranda footprint: y from -depth/2 - veranda_depth to -depth/2
    full_depth = depth + veranda_depth
    center_y = -veranda_depth / 2.0

    plinth = create_box(f"{name}_Plinth", (total_len + 0.20, full_depth + 0.20, plinth_h), (0.0, center_y, plinth_h / 2.0), col, mats["plinth"])
    plinth.parent = root

    floor = create_box(f"{name}_Floor_Granit", (total_len, full_depth, 0.03), (0.0, center_y, plinth_h + 0.015), col, mats["granit"])
    floor.parent = root
    f_uv = floor.data.uv_layers.new(name="UVMap")
    for poly in floor.data.polygons:
        for loop_idx in poly.loop_indices:
            v = floor.data.vertices[floor.data.loops[loop_idx].vertex_index].co
            f_uv.data[loop_idx].uv = (v.x, v.y)

    # Front entry steps
    if labkom_mode or is_toilet:
        step = create_box(f"{name}_Step_Full", (total_len + 0.20, 0.45, 0.18), (0.0, -depth / 2.0 - veranda_depth - 0.225, 0.09), col, mats["plinth"])
        step.parent = root
    else:
        for s_idx, (sh, sd) in enumerate([(0.20, 0.60), (0.10, 0.30)]):
            step = create_box(f"{name}_Step_{s_idx}", (2.40, sd, 0.15), (0.0, -depth / 2.0 - veranda_depth - sd / 2.0, 0.075 + s_idx * 0.13), col, mats["plinth"])
            step.parent = root

    # 2. Front & Back Walls with Openings
    front_y = -depth / 2.0 + wall_t / 2.0
    back_y = depth / 2.0 - wall_t / 2.0
    front_openings = []
    back_openings = []

    x_start = -total_len / 2.0
    for r_idx, room in enumerate(rooms):
        rlen = room["len"]
        rcx = x_start + rlen / 2.0
        room_label = room.get("label", room["name"].replace("_", " "))

        # Partition wall between rooms
        if r_idx > 0:
            part = create_box(f"{name}_PartWall_{r_idx}", (wall_t, depth - 2 * wall_t, wall_h), (x_start, 0.0, plinth_h + wall_h / 2.0), col, mats["wall_ext"])
            part.parent = root

        if is_toilet:
            # Toilet Siswa: 2 doors directly on outside front wall
            # Toilet Guru: 1 wide open entryway (no outer door leaf) leading to 2 inner doors inside!
            if room.get("recessed_entry", False):
                front_openings.append({"x": rcx, "w": 1.45, "z0": 0.0, "z1": 2.20})
                # Recessed inner wall 1.1m inside with 2 inner toilet doors
                inner_y = front_y + 1.10
                inner_openings = [
                    {"x": rcx - 0.48, "w": 0.72, "z0": 0.0, "z1": 2.05},
                    {"x": rcx + 0.48, "w": 0.72, "z0": 0.0, "z1": 2.05},
                ]
                # Dinding dalam dibangun relatif terhadap tengah ruangan ini (rcx), bukan tengah gedung
                inner_anchor = bpy.data.objects.new(f"{name}_InnerWC_Anchor_{r_idx}", None)
                inner_anchor.location = (rcx, 0.0, plinth_h)
                inner_anchor.parent = root
                link_obj(inner_anchor, col)
                inner_local = [{**iop, "x": iop["x"] - rcx} for iop in inner_openings]
                build_wall_segment_with_openings(inner_anchor, f"{name}_InnerWC_{r_idx}", rlen - 0.15, wall_h, wall_t, inner_y, col, mats, inner_local)
                for i_idx, iop in enumerate(inner_openings):
                    add_door_unit(root, f"{name}_InnerDoor_{r_idx}_{i_idx}", iop["x"], inner_y, plinth_h, iop["w"], 2.05, col, mats, double=False, room=room_label)
            else:
                n_doors = room.get("doors", 1)
                for d in range(n_doors):
                    dx = x_start + (rlen / (n_doors + 1)) * (d + 1)
                    front_openings.append({"x": dx, "w": 0.80, "z0": 0.0, "z1": 2.10})
                    add_door_unit(root, f"{name}_Door_{r_idx}_{d}", dx, front_y, plinth_h, 0.80, 2.10, col, mats, double=False, room=room_label)
            back_openings.append({"x": rcx, "w": 0.80, "z0": 2.00, "z1": 2.45})
            add_window_unit(root, f"{name}_BVB_{r_idx}", rcx, back_y, plinth_h + 2.00, 0.80, 0.45, col, mats, bays=2)

            # Bilik toilet: sekat keramik, kloset jongkok, dan ember; wastafel di ruang depan WC Guru
            tx0 = x_start + (wall_t if r_idx == 0 else wall_t / 2.0)
            tx1 = x_start + rlen - (wall_t if r_idx == len(rooms) - 1 else wall_t / 2.0)
            ty_back = back_y - wall_t / 2.0
            tz = plinth_h + 0.03
            if room.get("recessed_entry", False):
                ty_front = inner_y + wall_t / 2.0
                split = rcx
            else:
                ty_front = front_y + wall_t / 2.0
                split = x_start + rlen / 2.0
            sekat = create_box(f"{name}_Sekat_{r_idx}", (0.10, ty_back - ty_front, wall_h - 0.05), (split, (ty_front + ty_back) / 2.0, plinth_h + (wall_h - 0.05) / 2.0), col, mats["ceramic_wc"])
            sekat.parent = root
            furnish_toilet_stalls(furniture, mats, [(tx0, split - 0.05), (split + 0.05, tx1)], ty_back, tz)
            if room.get("recessed_entry", False):
                lobby_y = (front_y + wall_t / 2.0 + inner_y - wall_t / 2.0) / 2.0
                add_washbasin(furniture, mats, (tx0, lobby_y, tz), FACE_POS_X)
        elif labkom_mode:
            # Labkom / Kelas I (8.00m): 3 symmetrical 2.67m bays matching real photo & ARS-40/41
            # Center bay: double door + integrated transom (0.0 .. 2.50m)
            front_openings.append({"x": 0.0, "w": 1.50, "z0": 0.0, "z1": 2.50})
            add_door_unit(root, f"{name}_Door_{r_idx}", 0.0, front_y, plinth_h, 1.50, 2.12, col, mats, double=True, room=room_label)
            add_window_unit(root, f"{name}_DoorBV_{r_idx}", 0.0, front_y, plinth_h + 2.12, 1.50, 0.38, col, mats, bays=2)
            add_room_sign(root, f"{name}_Sign_{r_idx}", "LAB. KOMPUTER", 0.0, -depth / 2.0 - 0.015, plinth_h + 2.70, col, mats)

            # Left & Right bays: unified 3-pane windows with integrated top transom (0.85 .. 2.50m)
            for wx, side_tag in [(-2.62, "L"), (2.62, "R")]:
                front_openings.append({"x": wx, "w": 2.00, "z0": 0.85, "z1": 2.50})
                add_unified_window_unit(root, f"{name}_WinF_{side_tag}", wx, front_y, plinth_h + 0.85, 2.00, 1.65, col, mats, bays=3, transom_ratio=0.26)

            # Back wall: 3 high small transom windows (BV-1) matching ARS-41
            for bw, bx in enumerate([-2.62, 0.0, 2.62]):
                back_openings.append({"x": bx, "w": 1.20, "z0": 2.12, "z1": 2.50})
                add_window_unit(root, f"{name}_BVB_{bw}", bx, back_y, plinth_h + 2.12, 1.20, 0.38, col, mats, bays=2)
        else:
            # Standard Classroom / Ruang Guru / Kepsek: unified 3-pane windows + integrated bovenlicht + optional bench
            door_w = 1.40 if rlen >= 5.0 else 1.25
            # Pintu di ujung +X lokal ruangan: ujung timur di Bangunan 1, ujung selatan di Bangunan 2
            door_x = x_start + rlen - 1.15 if rlen >= 5.0 else rcx + 0.90
            front_openings.append({"x": door_x, "w": door_w, "z0": 0.0, "z1": 2.45})
            add_door_unit(root, f"{name}_Door_{r_idx}", door_x, front_y, plinth_h, door_w, 2.10, col, mats, double=(door_w > 1.0), room=room_label)
            add_window_unit(root, f"{name}_DoorBV_{r_idx}", door_x, front_y, plinth_h + 2.10, door_w, 0.35, col, mats, bays=2)
            add_room_sign(root, f"{name}_Sign_{r_idx}", room["name"].replace("_", " ").upper(), door_x, -depth / 2.0 - 0.015, plinth_h + 2.65, col, mats)

            # Front unified windows (J1) + optional veranda bench below windows
            if rlen >= 6.5:
                for w_idx, w_off in enumerate([-0.45, -2.35]):
                    wx = rcx + w_off
                    front_openings.append({"x": wx, "w": 1.65, "z0": 0.85, "z1": 2.45})
                    add_unified_window_unit(root, f"{name}_WinF_{r_idx}_{w_idx}", wx, front_y, plinth_h + 0.85, 1.65, 1.60, col, mats, bays=3, transom_ratio=0.26)
                if bench_mat is not None:
                    b_start = x_start + 0.15
                    b_end = door_x - door_w / 2.0 - 0.12
                    bw = b_end - b_start
                    if bw > 0.6:
                        bcx = (b_start + b_end) / 2.0
                        bench = create_box(f"{name}_Bench_{r_idx}", (bw, 0.45, 0.48), (bcx, -depth / 2.0 - 0.225, plinth_h + 0.24), col, bench_mat)
                        bench.parent = root
                        dado = create_box(f"{name}_BenchDado_{r_idx}", (bw, 0.02, 0.85), (bcx, -depth / 2.0 - 0.008, plinth_h + 0.425), col, bench_mat)
                        dado.parent = root
            else:
                # Narrow room (e.g. R. Kepsek 4.0m): window on left, door on right, bench under window
                wx = x_start + 1.15
                front_openings.append({"x": wx, "w": 1.55, "z0": 0.85, "z1": 2.45})
                add_unified_window_unit(root, f"{name}_WinF_{r_idx}_0", wx, front_y, plinth_h + 0.85, 1.55, 1.60, col, mats, bays=3, transom_ratio=0.26)
                if bench_mat is not None:
                    bench = create_box(f"{name}_Bench_{r_idx}", (1.85, 0.45, 0.48), (wx, -depth / 2.0 - 0.225, plinth_h + 0.24), col, bench_mat)
                    bench.parent = root
                    dado = create_box(f"{name}_BenchDado_{r_idx}", (1.85, 0.02, 0.85), (wx, -depth / 2.0 - 0.008, plinth_h + 0.425), col, bench_mat)
                    dado.parent = root

            # Dinding belakang: hanya jendela kecil tinggi (BV-1) seperti Labkom, sesuai foto lapangan
            n_back_win = 3 if rlen >= 7.0 else (2 if rlen >= 4.5 else 1)
            for bw in range(n_back_win):
                bx = x_start + (rlen / (n_back_win + 1)) * (bw + 1)
                win_w = 1.20 if rlen >= 4.5 else 1.00
                back_openings.append({"x": bx, "w": win_w, "z0": 2.12, "z1": 2.50})
                add_window_unit(root, f"{name}_BVB_{r_idx}_{bw}", bx, back_y, plinth_h + 2.12, win_w, 0.38, col, mats, bays=2)

        # Perabot: koordinat muka dalam dinding ruangan ini
        fx0 = x_start + (wall_t if r_idx == 0 else wall_t / 2.0)
        fx1 = x_start + rlen - (wall_t if r_idx == len(rooms) - 1 else wall_t / 2.0)
        fy0 = -depth / 2.0 + wall_t
        fy1 = depth / 2.0 - wall_t
        fz = plinth_h + 0.03
        furnish = room.get("furnish")
        # Ruangan lebar (bukan Labkom) pintunya di ujung +X, jadi tata letak perabot dicerminkan
        room_batch = MirroredBatch(furniture, fx0, fx1) if (rlen >= 5.0 and not labkom_mode and not is_toilet) else furniture
        if furnish == "kelas":
            furnish_classroom(room_batch, mats, fx0, fx1, fy0, fy1, fz, room.get("students", 20))
        elif furnish == "guru":
            furnish_teacher_room(room_batch, mats, fx0, fx1, fy0, fy1, fz)
        elif furnish == "kepsek":
            furnish_headmaster_room(room_batch, mats, fx0, fx1, fy0, fy1, fz)

        add_room_zone(root, f"{name}_{r_idx}", room_label, x_start, x_start + rlen, -depth / 2.0, depth / 2.0, plinth_h, wall_h, col)

        x_start += rlen

    furniture.build()

    # Shift wall segments up by plinth_h using an empty or direct Z offset
    wall_base = bpy.data.objects.new(f"{name}_Walls_Anchor", None)
    wall_base.location = (0.0, 0.0, plinth_h)
    wall_base.parent = root
    link_obj(wall_base, col)

    build_wall_segment_with_openings(wall_base, f"{name}_FrontWall", total_len, wall_h, wall_t, front_y, col, mats, front_openings)
    build_wall_segment_with_openings(wall_base, f"{name}_BackWall", total_len, wall_h, wall_t, back_y, col, mats, back_openings)

    # Left & Right side walls (solid white, small BV-1 windows are only on the back wall)
    left_w = create_box(f"{name}_Wall_Left", (wall_t, depth, wall_h), (-total_len / 2.0 + wall_t / 2.0, 0.0, plinth_h + wall_h / 2.0), col, mats["wall_ext"])
    left_w.parent = root
    right_w = create_box(f"{name}_Wall_Right", (wall_t, depth, wall_h), (total_len / 2.0 - wall_t / 2.0, 0.0, plinth_h + wall_h / 2.0), col, mats["wall_ext"])
    right_w.parent = root

    # Toilet lower wall blue dado (1.15m high, matching photo 1), cleanly cut around door openings
    if is_toilet:
        dado_front_anchor = bpy.data.objects.new(f"{name}_DadoFront_Anchor", None)
        dado_front_anchor.location = (0.0, 0.0, plinth_h)
        dado_front_anchor.parent = root
        link_obj(dado_front_anchor, col)
        build_wall_segment_with_openings(
            dado_front_anchor,
            f"{name}_BlueDado_Front",
            total_len + 0.02,
            1.15,
            0.02,
            -depth / 2.0 - 0.006,
            col,
            {**mats, "wall_ext": mats["wall_blue"]},
            front_openings,
        )
        dado_b = create_box(f"{name}_BlueDado_Back", (total_len + 0.02, 0.02, 1.15), (0.0, depth / 2.0 + 0.006, plinth_h + 0.575), col, mats["wall_blue"])
        dado_b.parent = root

    # 3. Veranda Columns (K1) & Wall Pilasters painted Bright Blue (matching photo 2)
    if veranda_depth > 0.2:
        col_y = -depth / 2.0 - veranda_depth + 0.15
        if labkom_mode:
            col_xs = [-3.85, -1.32, 1.32, 3.85]
        else:
            n_cols = max(2, int(round(total_len / 3.6)) + 1)
            col_xs = [-total_len / 2.0 + 0.15 + (total_len - 0.30) * (c / (n_cols - 1)) for c in range(n_cols)]
        col_h = wall_h - 0.15
        for c, cx in enumerate(col_xs):
            if not is_toilet:
                # Front veranda column painted solid bright blue
                shaft = create_box(f"{name}_Col_{c}", (0.28, 0.28, col_h), (cx, col_y, plinth_h + col_h / 2.0), col, mats["wall_blue"])
                shaft.parent = root
                # Matching blue wall pilaster on main front wall behind each column
                pil = create_box(f"{name}_Pilaster_{c}", (0.26, 0.06, wall_h), (cx, -depth / 2.0 - 0.015, plinth_h + wall_h / 2.0), col, mats["wall_blue"])
                pil.parent = root
        # Balok teras di atas tiang; puncaknya menyentuh sisi bawah atap (atap ±0,08 m di atas puncak dinding di garis tiang)
        if not is_toilet:
            v_beam = create_box(f"{name}_Veranda_Beam", (total_len, 0.24, 0.24), (0.0, col_y, plinth_h + wall_h - 0.04), col, mats["wall_white"])
            v_beam.parent = root

    # 4. Ceiling & Roof (Atap Genteng Palentong Glazur)
    ceil = create_box(f"{name}_Ceiling", (total_len - 0.1, depth - 0.1, 0.05), (0.0, 0.0, plinth_h + wall_h - 0.05), col, mats["lisplank"])
    ceil.parent = root

    roof_anchor = bpy.data.objects.new(f"{name}_Roof_Anchor", None)
    roof_anchor.location = (0.0, center_y, 0.0)
    roof_anchor.parent = root
    link_obj(roof_anchor, col)

    roof_obj = create_gable_roof(
        f"{name}_Roof",
        span_x=full_depth,
        length_y=total_len,
        wall_top_z=plinth_h + wall_h,
        overhang_x=0.80,
        overhang_y=0.90,
        slope_deg=28.0,
        col=col,
        mats=mats,
        hip=hip_roof,
    )
    roof_obj.parent = roof_anchor
    # Parent all roof children (bubungan, lisplank) to roof_anchor as well
    for obj in list(col.objects):
        if obj.name.startswith(f"{name}_Roof_") and obj != roof_anchor:
            obj.parent = roof_anchor

    # Optional dark-grey planter strip (tempat tanaman) along front veranda edge (Bangunan 1 & 2)
    if has_planter:
        py = -depth / 2.0 - veranda_depth - 0.34
        x_cur = -total_len / 2.0
        for r_idx, room in enumerate(rooms):
            rlen = room["len"]
            # Leave 1.4m entry gap at the door side of each room, place planter box along the rest
            door_x_local = (x_cur + rlen - 1.15) if rlen >= 5.0 else (x_cur + rlen / 2.0 + 0.90)
            if rlen >= 5.0:
                p_x0 = x_cur + 0.15
                p_x1 = door_x_local - 0.85
            else:
                p_x0 = x_cur + 0.15
                p_x1 = door_x_local - 0.75
            pw = p_x1 - p_x0
            if pw > 1.0:
                pcx = (p_x0 + p_x1) / 2.0
                # Dark-grey concrete curb box + dark soil top
                pbox = create_box(f"{name}_Planter_{r_idx}", (pw, 0.44, 0.24), (pcx, py, 0.12), col, mats["planter"])
                pbox.parent = root
                # Two square corner pots at ends of planter strip
                for end_tag, ex in [("L", p_x0 + 0.25), ("R", p_x1 - 0.25)]:
                    pot = create_box(f"{name}_PlanterPot_{r_idx}_{end_tag}", (0.58, 0.58, 0.32), (ex, py, 0.16), col, mats["planter"])
                    pot.parent = root
                    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.22, location=(0, 0, 0))
                    bush = bpy.context.active_object
                    bush.name = f"{name}_PotBush_{r_idx}_{end_tag}"
                    bush.data.materials.append(mats["foliage"])
                    link_obj(bush, col)
                    bush.parent = root
                    bush.location = (ex, py, 0.48)
                # Row of small green shrubs along the planter bed
                n_shrubs = max(2, int(pw / 0.75))
                for s_i in range(n_shrubs):
                    sx = p_x0 + 0.65 + (pw - 1.30) * (s_i / max(1, n_shrubs - 1)) if n_shrubs > 1 else pcx
                    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.14, location=(0, 0, 0))
                    shrub = bpy.context.active_object
                    shrub.name = f"{name}_Shrub_{r_idx}_{s_i}"
                    shrub.data.materials.append(mats["foliage"])
                    link_obj(shrub, col)
                    shrub.parent = root
                    shrub.location = (sx, py, 0.32)
            x_cur += rlen

    return root


# ------------------------------------------------------------------------------
# SITE PROPS (Flagpole, Trees, Fence, Gate)
# ------------------------------------------------------------------------------
def build_tandon_tower(loc, col, mats):
    """Build black steel water-tank tower + orange Penguin tank next to WC (matching real photo)."""
    x, y, z = loc
    # 4 inclined/vertical steel legs + cross braces (1.1m x 1.1m base, 2.5m tall)
    leg_h = 2.50
    for dx in [-0.52, 0.52]:
        for dy in [-0.52, 0.52]:
            create_box(f"PRP_Tandon_Leg_{int((dx+1)*10)}_{int((dy+1)*10)}", (0.05, 0.05, leg_h), (x + dx, y + dy, z + leg_h / 2.0), col, mats["iron"])
    # Horizontal steel frame levels
    for hz in [0.90, 1.80, leg_h]:
        create_box(f"PRP_Tandon_RingF_{int(hz*10)}", (1.10, 0.05, 0.05), (x, y - 0.52, z + hz), col, mats["iron"])
        create_box(f"PRP_Tandon_RingB_{int(hz*10)}", (1.10, 0.05, 0.05), (x, y + 0.52, z + hz), col, mats["iron"])
        create_box(f"PRP_Tandon_RingL_{int(hz*10)}", (0.05, 1.10, 0.05), (x - 0.52, y, z + hz), col, mats["iron"])
        create_box(f"PRP_Tandon_RingR_{int(hz*10)}", (0.05, 1.10, 0.05), (x + 0.52, y, z + hz), col, mats["iron"])
    # Platform
    create_box("PRP_Tandon_Deck", (1.15, 1.15, 0.05), (x, y, z + leg_h + 0.025), col, mats["iron"])
    # Orange Penguin water tank (cylinder)
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.52, depth=1.35, location=(x, y, z + leg_h + 0.72))
    tank = bpy.context.active_object
    tank.name = "PRP_Tandon_Tank"
    tank.data.materials.append(mats["tandon"])
    link_obj(tank, col)


def build_school_signboard(loc, col, mats, label="SD NEGERI TEJA II"):
    """Plang sekolah: papan putih bertulisan hitam di atas dua tiang, menghadap jalan timur (+X).

    Tulisan dipasang di kedua muka papan agar terbaca dari jalan maupun dari dalam halaman.
    """
    x, y = loc
    board_w, board_h, board_t = 3.00, 0.90, 0.06
    bottom = 1.90
    zc = bottom + board_h / 2.0
    for side, py in (("S", y - board_w / 2.0 + 0.12), ("N", y + board_w / 2.0 - 0.12)):
        create_box(f"PRP_Plang_Tiang_{side}", (0.10, 0.10, bottom + board_h), (x, py, (bottom + board_h) / 2.0), col, mats["metal_pole"])
    create_box("PRP_Plang_Bingkai", (board_t, board_w + 0.08, board_h + 0.08), (x, y, zc), col, mats["metal_pole"])
    create_box("PRP_Plang_Papan", (board_t + 0.01, board_w, board_h), (x, y, zc), col, mats["plang_white"])

    for face, sign in (("Timur", 1.0), ("Barat", -1.0)):
        txt_data = bpy.data.curves.new(name=f"PRP_Plang_Teks_{face}_Curve", type='FONT')
        txt_data.body = label
        txt_data.align_x = 'CENTER'
        txt_data.align_y = 'CENTER'
        txt_data.size = 0.30
        txt_data.extrude = 0.006
        txt_obj = bpy.data.objects.new(f"PRP_Plang_Teks_{face}", txt_data)
        txt_obj.location = (x + sign * (board_t / 2.0 + 0.012), y, zc)
        # Teks berdiri (X 90°) lalu diputar agar menghadap +X (timur) atau -X (barat)
        txt_obj.rotation_euler = (math.radians(90.0), 0.0, math.radians(90.0 * sign))
        txt_obj.data.materials.append(mats["plang_text"])
        link_obj(txt_obj, col)
        bpy.context.view_layer.objects.active = txt_obj
        txt_obj.select_set(True)
        bpy.ops.object.convert(target='MESH')
        txt_obj.select_set(False)


def build_flagpole(loc, col, mats):
    # Concrete base
    create_box("PRP_Flagpole_Base1", (1.4, 1.4, 0.25), (loc[0], loc[1], 0.125), col, mats["plinth"])
    create_box("PRP_Flagpole_Base2", (0.8, 0.8, 0.25), (loc[0], loc[1], 0.375), col, mats["wall_white"])
    # Pole
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=0.045, depth=7.5, location=(loc[0], loc[1], 4.0))
    pole = bpy.context.active_object
    pole.name = "PRP_Flagpole_Shaft"
    pole.data.materials.append(mats["metal_pole"])
    link_obj(pole, col)
    # Merah Putih Flag
    create_box("PRP_Flag_Merah", (1.35, 0.02, 0.45), (loc[0] + 0.70, loc[1], 7.40), col, mats["flag_red"])
    create_box("PRP_Flag_Putih", (1.35, 0.02, 0.45), (loc[0] + 0.70, loc[1], 6.95), col, mats["flag_white"])


def build_tree(name, loc, scale, col, mats, base_z=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.16 * scale, depth=2.2 * scale, location=(loc[0], loc[1], base_z + 1.1 * scale))
    trunk = bpy.context.active_object
    trunk.name = f"{name}_Trunk"
    trunk.data.materials.append(mats["bark"])
    link_obj(trunk, col)

    for i, (dx, dy, dz, rad) in enumerate([
        (0.0, 0.0, 2.8, 1.3),
        (0.5, 0.3, 2.4, 0.9),
        (-0.5, -0.2, 2.5, 0.95),
    ]):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=rad * scale, location=(loc[0] + dx * scale, loc[1] + dy * scale, base_z + dz * scale))
        canopy = bpy.context.active_object
        canopy.name = f"{name}_Canopy_{i}"
        canopy.data.materials.append(mats["foliage"])
        link_obj(canopy, col)


# Batas barat daya halaman (koordinat Blender: X timur, Y utara), dari tembok selatan ke tembok barat.
# Di luar garis ini (sisi barat daya) tanahnya jurang.
JURANG_LINE = [
    (0.0, -42.0), (0.2, -34.5), (0.3, -27.5), (-1.5, -23.5), (-5.0, -18.5),
    (-8.6, -15.0), (-11.8, -10.7), (-15.8, -7.2), (-19.0, -4.2),
]
# Garis diperpanjang lurus ke luar halaman agar tepi jurang menerus di luar tembok
JURANG_EDGE = [(0.0, -70.0)] + JURANG_LINE + [(-70.0, 43.6)]
JURANG_REGION = JURANG_EDGE + [(-70.0, -70.0)]
JURANG_MAX_DEPTH = 12.0


def _dist_to_polyline(px, py, pts):
    best = float("inf")
    for (ax, ay), (bx, by) in zip(pts, pts[1:]):
        dx, dy = bx - ax, by - ay
        t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
        best = min(best, math.hypot(px - (ax + t * dx), py - (ay + t * dy)))
    return best


def _point_in_polygon(px, py, poly):
    inside = False
    j = len(poly) - 1
    for i in range(len(poly)):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if (yi > py) != (yj > py) and px < (xj - xi) * (py - yi) / (yj - yi) + xi:
            inside = not inside
        j = i
    return inside


def jurang_depth(x, y):
    """Kedalaman tanah di (x, y): 0 di dalam halaman, makin dalam menjauhi tembok jurang (maks. 12 m)."""
    if not _point_in_polygon(x, y, JURANG_REGION):
        return 0.0
    d = _dist_to_polyline(x, y, JURANG_EDGE)
    return min(JURANG_MAX_DEPTH, max(0.0, d - 0.8) * 0.9)


def build_ground_with_ravine(col, mats, x_range=(-45.0, 45.0), y_range=(-60.0, 50.0), step=1.0):
    """Tanah sekitar sekolah sebagai grid; sisi barat daya garis jurang menurun membentuk tebing."""
    nx = int((x_range[1] - x_range[0]) / step)
    ny = int((y_range[1] - y_range[0]) / step)
    mesh = bpy.data.meshes.new("ENV_Ground_Mesh")
    bm = bmesh.new()
    grid = []
    for j in range(ny + 1):
        row = []
        y = y_range[0] + j * step
        for i in range(nx + 1):
            x = x_range[0] + i * step
            row.append(bm.verts.new((x, y, -0.01 - jurang_depth(x, y))))
        grid.append(row)
    for j in range(ny):
        for i in range(nx):
            v00, v10 = grid[j][i], grid[j][i + 1]
            v01, v11 = grid[j + 1][i], grid[j + 1][i + 1]
            # Dibelah sejajar arah tepi jurang (barat laut - tenggara) agar tepinya tidak bergerigi
            for tri in ((v00, v10, v01), (v10, v11, v01)):
                face = bm.faces.new(tri)
                # Lereng & dasar jurang berwarna tanah, permukaan datar tetap warna halaman luar
                if max(-v.co.z for v in tri) > 0.3:
                    face.material_index = 1
    bm.to_mesh(mesh)
    bm.free()
    ground = bpy.data.objects.new("ENV_Ground_Grass", mesh)
    ground.data.materials.append(mats["grass"])
    ground.data.materials.append(mats["tebing"])
    link_obj(ground, col)
    return ground


def build_jurang_wall(col, mats, height=1.8, thick=0.25):
    """Tembok putih mengikuti garis jurang, digabung jadi satu mesh.

    Penghalang mode jalan dicatat per potongan 0,5 m: kotak pembatas sumbu-sejajar dari segmen diagonal
    yang panjang akan menutup area yang jauh lebih luas dari temboknya.
    """
    batch = BoxBatch("ENV_Tembok_Jurang", None, col)
    for (ax, ay), (bx, by) in zip(JURANG_LINE, JURANG_LINE[1:]):
        length = math.hypot(bx - ax, by - ay)
        angle = math.atan2(by - ay, bx - ax)
        mid = ((ax + bx) / 2.0, (ay + by) / 2.0, 0.0)
        batch.place(mats["fence"], (length + thick, thick, height), (0.0, 0.0, height / 2.0), mid, angle)
        pieces = max(1, math.ceil(length / 0.5))
        for k in range(pieces):
            t = (k + 0.5) / pieces
            batch.add_collider((ax + (bx - ax) * t, ay + (by - ay) * t, 0.0), angle, length / pieces / 2.0 + 0.02, thick / 2.0, height)
    batch.build()


def build_site_and_fence(col, mats):
    # Tanah sekitar sekolah, menurun menjadi jurang di luar garis barat daya
    build_ground_with_ravine(col, mats)
    # Halaman paving: persegi panjang 34,7 x 72 m (X -19..+15,7; Y -42..+30) dipotong garis jurang
    yard_outline = [(-19.0, 30.0)] + list(reversed(JURANG_LINE)) + [(15.7, -42.0), (15.7, 30.0)]
    yard_mesh = bpy.data.meshes.new("ENV_School_Yard_Mesh")
    ybm = bmesh.new()
    yverts = [ybm.verts.new((x, y, 0.01)) for x, y in yard_outline]
    yface = ybm.faces.new(yverts)
    ybm.normal_update()
    if yface.normal.z < 0:
        yface.normal_flip()
    ybm.to_mesh(yard_mesh)
    ybm.free()
    yard = bpy.data.objects.new("ENV_School_Yard", yard_mesh)
    yard.data.materials.append(mats["paving_yard"])
    link_obj(yard, col)
    # UV planar 1:1 meter agar tekstur paving terekspor rapi ke GLB/Three.js
    uv_layer = yard.data.uv_layers.new(name="UVMap")
    for poly in yard.data.polygons:
        for loop_idx in poly.loop_indices:
            v = yard.data.vertices[yard.data.loops[loop_idx].vertex_index].co
            uv_layer.data[loop_idx].uv = (v.x, v.y)

    # Lapangan Upacara (Center courtyard between Bangunan 4, 1, and 2)
    create_box("ENV_Lapangan_Upacara", (12.0, 19.0, 0.08), (-1.0, 6.0, 0.02), col, mats["paving"])
    create_box("ENV_Lapangan_Line_N", (11.2, 0.12, 0.01), (-1.0, 15.0, 0.065), col, mats["court_line"])
    create_box("ENV_Lapangan_Line_S", (11.2, 0.12, 0.01), (-1.0, -3.0, 0.065), col, mats["court_line"])
    create_box("ENV_Lapangan_Line_W", (0.12, 18.0, 0.01), (-6.6, 6.0, 0.065), col, mats["court_line"])
    create_box("ENV_Lapangan_Line_E", (0.12, 18.0, 0.01), (4.6, 6.0, 0.065), col, mats["court_line"])
    create_box("ENV_Lapangan_Line_Mid", (11.2, 0.12, 0.01), (-1.0, 6.0, 0.065), col, mats["court_line"])

    # Flagpole on North side of Lapangan Upacara
    build_flagpole((-1.0, 14.2, 0.0), col, mats)

    # Tembok putih keliling: selatan (Y=-42) dan barat (X=-19, dari tembok selatan sampai pagar utara Y=+30)
    # Tembok selatan dari garis jurang (X=0) sampai batas timur, tembok barat dari garis jurang sampai pagar utara
    sx0 = JURANG_LINE[0][0] - 0.12
    create_box("ENV_Fence_S", (15.8 - sx0, 0.25, 1.8), ((sx0 + 15.8) / 2.0, -42.0, 0.9), col, mats["fence"])
    wy0 = JURANG_LINE[-1][1] - 0.12
    create_box("ENV_Fence_W", (0.25, 30.0 - wy0, 1.8), (-19.0, (wy0 + 30.0) / 2.0, 0.9), col, mats["fence"])
    build_jurang_wall(col, mats)

    # Jalan desa di sisi timur: lebar 3,5 m (muat 1 mobil + 1 motor), tepinya 0,5 m dari dinding bangunan (X=+15,7)
    road_x0 = 15.7 + 0.5
    road_w = 3.5
    create_box("ENV_Jalan_Timur", (road_w, 110.0, 0.04), (road_x0 + road_w / 2.0, -5.0, 0.0), col, mats["aspal"])

    # North Fence behind Bangunan 1 (Y=+30.0, X from -19.0 to +15.7):
    # Blue pillars + low blue curb + black vertical & horizontal iron grid bars (besi kecil bergaris)
    create_box("ENV_Fence_N_Curb", (34.7, 0.24, 0.45), (-1.65, 30.0, 0.225), col, mats["wall_blue"])
    for hz in [0.75, 1.05, 1.35]:
        create_box(f"ENV_Fence_N_HRail_{int(hz*100)}", (34.7, 0.04, 0.035), (-1.65, 30.0, hz), col, mats["iron"])
    for px in [-19.0, -15.5, -12.0, -8.5, -5.0, -1.5, 2.0, 5.5, 9.0, 12.5, 15.7]:
        create_box(f"ENV_Fence_N_Pillar_{int((px+20)*10)}", (0.34, 0.34, 1.55), (px, 30.0, 0.775), col, mats["wall_blue"])
    vx = -18.5
    while vx < 15.5:
        create_box(f"ENV_Fence_N_VBar_{int((vx+20)*10)}", (0.025, 0.025, 0.95), (vx, 30.0, 0.92), col, mats["iron"])
        vx += 0.55

    # EAST BOUNDARY (X=+15.7):
    # - Bangunan 2 & 3 back walls sit flush on X=+15.7 (no fence behind them).
    # - Small Blue Gate runs North-South along X=+15.7, attached to Bangunan 2 NE corner (Y=14.4),
    #   and continues as blue-pillar fence around Bangunan 1 (North) up to ENV_Fence_N (Y=30.0).
    # South-to-North along X=+15.7 from Y=14.4 to Y=30.0:
    # 1) Blue concrete-slat wing attached to Bangunan 2 (Y=14.4..16.2)
    create_box("ENV_Gate_Kecil_Base_S", (0.24, 1.8, 0.28), (15.7, 15.3, 0.14), col, mats["wall_blue"])
    create_box("ENV_Gate_Kecil_Top_S", (0.24, 1.8, 0.14), (15.7, 15.3, 1.48), col, mats["wall_blue"])
    for sy in [14.6, 14.9, 15.2, 15.5, 15.8]:
        create_box(f"ENV_Gate_Kecil_SlatS_{int(sy*10)}", (0.14, 0.10, 1.20), (15.7, sy, 0.85), col, mats["wall_blue"])
    create_box("ENV_Gate_Kecil_Pillar_S", (0.36, 0.36, 1.75), (15.7, 16.2, 0.875), col, mats["wall_blue"])

    # 2) Black iron pedestrian gate (Y=16.2..17.8)
    create_box("ENV_Gate_Kecil_Frame_B", (0.06, 1.6, 0.30), (15.7, 17.0, 0.18), col, mats["iron"])
    create_box("ENV_Gate_Kecil_Frame_T", (0.06, 1.6, 0.06), (15.7, 17.0, 1.55), col, mats["iron"])
    for gy in [16.4, 16.6, 16.8, 17.0, 17.2, 17.4, 17.6]:
        create_box(f"ENV_Gate_Kecil_Bar_{int(gy*100)}", (0.035, 0.035, 1.35), (15.7, gy, 0.88), col, mats["iron"])

    # 3) Blue concrete-slat wing North of gate (Y=17.8..19.6)
    create_box("ENV_Gate_Kecil_Pillar_N", (0.36, 0.36, 1.75), (15.7, 17.8, 0.875), col, mats["wall_blue"])
    create_box("ENV_Gate_Kecil_Base_N", (0.24, 1.8, 0.28), (15.7, 18.7, 0.14), col, mats["wall_blue"])
    create_box("ENV_Gate_Kecil_Top_N", (0.24, 1.8, 0.14), (15.7, 18.7, 1.48), col, mats["wall_blue"])
    for sy in [18.1, 18.4, 18.7, 19.0, 19.3]:
        create_box(f"ENV_Gate_Kecil_SlatN_{int(sy*10)}", (0.14, 0.10, 1.20), (15.7, sy, 0.85), col, mats["wall_blue"])

    # 4) Blue-pillar + curb + striped iron grid fence continuing North around Bangunan 1 (Y=19.6..30.0)
    create_box("ENV_Fence_E_NorthCurb", (0.24, 10.4, 0.45), (15.7, 24.8, 0.225), col, mats["wall_blue"])
    for hz in [0.75, 1.05, 1.35]:
        create_box(f"ENV_Fence_E_NorthHRail_{int(hz*100)}", (0.04, 10.4, 0.035), (15.7, 24.8, hz), col, mats["iron"])
    vy = 19.9
    while vy < 29.9:
        create_box(f"ENV_Fence_E_NorthVBar_{int(vy*10)}", (0.025, 0.025, 0.95), (15.7, vy, 0.92), col, mats["iron"])
        vy += 0.45
    for py in [19.6, 22.2, 24.8, 27.4, 30.0]:
        create_box(f"ENV_Fence_E_NorthPillar_{int(py*10)}", (0.34, 0.34, 1.55), (15.7, py, 0.775), col, mats["wall_blue"])

    # 2. Main Car Gate (between WC/Bangunan 3 South end Y=-19.0 and UKS/Bangunan 5 North end Y=-26.7)
    #    Short white wing wall attached to WC + black iron sliding grid gate at X=+15.7
    create_box("ENV_Gate_Mobil_Wing_WC", (0.25, 1.8, 1.8), (15.7, -19.9, 0.9), col, mats["fence"])
    create_box("ENV_Gate_Mobil_Rail_Bot", (0.12, 6.0, 0.35), (15.7, -23.8, 0.175), col, mats["iron"])
    create_box("ENV_Gate_Mobil_Rail_Top", (0.06, 6.0, 0.06), (15.7, -23.8, 1.75), col, mats["iron"])
    for gy in [-26.5, -25.9, -25.3, -24.7, -24.1, -23.5, -22.9, -22.3, -21.7, -21.1]:
        create_box(f"ENV_Gate_Mobil_Bar_{int((gy+30)*10)}", (0.04, 0.04, 1.55), (15.7, gy, 0.95), col, mats["iron"])

    # Tandon Air (Penguin orange tank on black steel tower) beside South wall of WC, clear of roof overhang
    build_tandon_tower((13.6, -20.65, 0.0), col, mats)

    # 3. East white slotted wall along UKS & Perpus (X=+15.7, Y=-26.7 to -42.0) matching photo 2!
    wall_y = -27.2
    slot_idx = 0
    while wall_y > -41.5:
        create_box(f"ENV_Fence_E_UKS_{slot_idx}", (0.20, 0.95, 1.55), (15.7, wall_y, 0.775), col, mats["fence"])
        # Lower & upper cap around thin vertical slot
        create_box(f"ENV_Fence_E_UKS_Bot_{slot_idx}", (0.20, 0.18, 0.65), (15.7, wall_y - 0.56, 0.325), col, mats["fence"])
        create_box(f"ENV_Fence_E_UKS_Top_{slot_idx}", (0.20, 0.18, 0.25), (15.7, wall_y - 0.56, 1.425), col, mats["fence"])
        wall_y -= 1.13
        slot_idx += 1
    # Tutup sisa celah antara segmen terakhir dan tembok selatan (muka utara tembok selatan di Y=-41.875)
    fill_top = wall_y + 1.13 - 0.65
    fill_bot = -41.875
    if fill_top - fill_bot > 0.01:
        create_box("ENV_Fence_E_UKS_End", (0.20, fill_top - fill_bot, 1.55), (15.7, (fill_top + fill_bot) / 2.0, 0.775), col, mats["fence"])

    # Plang sekolah di samping pohon dekat gerbang kecil
    # Di dalam pagar timur, di samping pohon; papan (tinggi 1,9 m) menghadap jalan di atas pagar (1,55 m)
    build_school_signboard((15.2, 26.2), col, mats)

    # Trees around perimeter (clear of all roofs and gates)
    tree_spots = [
        (-15.5, 22.0, 1.10),
        (15.5, 23.0, 1.05),
        (-15.5, -5.0, 1.15),
        (-15.5, -22.0, 1.10),
        (-15.5, -36.0, 1.05),
        (-8.5, -36.5, 0.95),
        # Pohon di lereng dan dasar jurang
        (-24.0, -28.0, 1.25),
        (-6.0, -50.0, 1.15),
        (-28.0, -6.0, 1.20),
        (-26.0, -45.0, 1.05),
    ]
    for i, (tx, ty, ts) in enumerate(tree_spots):
        build_tree(f"PRP_Tree_{i+1}", (tx, ty), ts, col, mats, base_z=-jurang_depth(tx, ty))


# ------------------------------------------------------------------------------
# LIGHTING & CAMERAS (Ready for Colab Cycles Render)
# ------------------------------------------------------------------------------
def setup_lighting_and_cameras(col_lights, col_cams):
    # Nishita Sky World Shader
    world = bpy.data.worlds.new("WLD_SDN_Teja_II")
    bpy.context.scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    out.location = (300, 0)
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.location = (100, 0)
    bg.inputs["Strength"].default_value = 0.22
    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.location = (-150, 0)
    sky_types = [e.identifier for e in sky.bl_rna.properties["sky_type"].enum_items]
    if "NISHITA" in sky_types:
        sky.sky_type = "NISHITA"
    elif "MULTIPLE_SCATTERING" in sky_types:
        sky.sky_type = "MULTIPLE_SCATTERING"
    else:
        sky.sky_type = sky_types[0]
    sky.sun_elevation = math.radians(48.0)
    sky.sun_rotation = math.radians(35.0)
    nt.links.new(sky.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # Main Sun Light
    sun_data = bpy.data.lights.new(name="LGT_Sun_Main", type='SUN')
    sun_data.energy = 1.8
    sun_data.angle = math.radians(1.5)
    sun_obj = bpy.data.objects.new("LGT_Sun_Main", sun_data)
    sun_obj.rotation_euler = (math.radians(42.0), math.radians(12.0), math.radians(-35.0))
    link_obj(sun_obj, col_lights)

    def add_camera(name, loc, target, lens=28.0):
        cam_data = bpy.data.cameras.new(name)
        cam_data.lens = lens
        cam_data.clip_end = 500.0
        cam_obj = bpy.data.objects.new(name, cam_data)
        cam_obj.location = loc
        direction = Vector(target) - Vector(loc)
        cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        link_obj(cam_obj, col_cams)
        return cam_obj

    cam_aerial = add_camera("CAM_Aerial_Overview", (-28.0, -48.0, 28.0), (0.0, -5.0, 2.0), lens=24.0)
    cam_top = add_camera("CAM_Top_View", (0.0, -6.0, 98.0), (0.0, -5.99, 0.0), lens=28.0)
    cam_labkom = add_camera("CAM_Labkom_Front", (-1.0, 4.0, 2.1), (-11.0, 9.5, 2.4), lens=28.0)
    add_camera("CAM_Lapangan_EyeLevel", (-5.5, -10.0, 1.7), (2.0, 12.0, 2.5), lens=24.0)
    add_camera("CAM_Bangunan_1_Front", (-1.0, -2.0, 2.2), (-1.0, 18.0, 2.5), lens=26.0)
    add_camera("CAM_Perpus_UKS", (-8.0, -16.0, 2.2), (8.0, -14.0, 2.5), lens=28.0)

    bpy.context.scene.camera = cam_aerial
    return cam_aerial, cam_top, cam_labkom


def configure_render_for_colab():
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 128
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    if hasattr(scene.view_settings, "view_transform"):
        scene.view_settings.view_transform = 'AgX'


def main():
    clear_scene()
    mats = create_materials()

    col_site = get_or_create_collection("COL_Site")
    col_b1 = get_or_create_collection("COL_Bangunan_1_Utara")
    col_b2 = get_or_create_collection("COL_Bangunan_2_Timur")
    col_b3 = get_or_create_collection("COL_Bangunan_3_Toilet_Gudang")
    col_b4 = get_or_create_collection("COL_Bangunan_4_Labkom")
    col_b5 = get_or_create_collection("COL_Bangunan_5_UKS_Perpus")
    col_lights = get_or_create_collection("COL_Lights")
    col_cams = get_or_create_collection("COL_Cameras")

    # Site, Lapangan Upacara, Fence, Flagpole, Trees
    build_site_and_fence(col_site, mats)

    # BANGUNAN 1 (North, facing South -Y, rot_z=0):
    # Kelas V (7.25m) | Kelas VI (7.25m) | R. Guru (7.25m) -> 21.75m x 7.25m + 2.08m veranda
    # Pelana roof + built-in veranda benches (tempat duduk) under windows!
    build_school_block(
        "Bangunan1_Utara",
        world_pos=(-1.0, 21.8, 0.0),
        rot_z_deg=0.0,
        rooms=[
            {"name": "Kelas_V", "len": 7.25, "furnish": "kelas", "students": 14},
            {"name": "Kelas_VI", "len": 7.25, "furnish": "kelas", "students": 16},
            {"name": "R_Guru", "len": 7.25, "label": "Ruang Guru", "furnish": "guru"},
        ],
        depth=7.25,
        veranda_depth=2.08,
        wall_h=3.45,
        col=col_b1,
        mats=mats,
        hip_roof=False,
        bench_mat=mats["bench_rose"],
        has_planter=True,
    )

    # BANGUNAN 2 (East, facing West -X -> rot_z=-90 deg):
    # Rooms from North to South: R. Kepsek (4.0m) | Kelas II (7.25m) | Kelas III (7.25m) | Kelas IV (7.25m) = 25.75m
    build_school_block(
        "Bangunan2_Timur",
        world_pos=(12.2, 1.5, 0.0),
        rot_z_deg=-90.0,
        rooms=[
            {"name": "R_Kepsek", "len": 4.00, "label": "Ruang Kepala Sekolah", "furnish": "kepsek"},
            {"name": "Kelas_II", "len": 7.25, "furnish": "kelas", "students": 16},
            {"name": "Kelas_III", "len": 7.25, "furnish": "kelas", "students": 21},
            {"name": "Kelas_IV", "len": 7.25, "furnish": "kelas", "students": 20},
        ],
        depth=7.00,
        veranda_depth=2.03,
        wall_h=3.45,
        col=col_b2,
        mats=mats,
        hip_roof=False,
        bench_mat=mats["bench_cream"],
        has_planter=True,
    )

    # BANGUNAN 3 (East, attached to South end of Bangunan 2, facing West -> rot_z=-90 deg):
    # Back wall at X=13.95+1.75=15.70 (flush with Bangunan 2 East boundary)
    # Gudang (2.15m) + Toilet Siswa & Guru (5.50m) = 7.65m x 3.50m + 1.00m overhang, Pelana roof
    build_school_block(
        "Bangunan3_Toilet_Gudang",
        world_pos=(13.95, -15.2, 0.0),
        rot_z_deg=-90.0,
        rooms=[
            {"name": "Toilet_Siswa", "len": 4.25, "doors": 2},
            {"name": "Toilet_Guru", "len": 3.40, "recessed_entry": True},
        ],
        depth=3.50,
        veranda_depth=1.00,
        wall_h=3.10,
        col=col_b3,
        mats=mats,
        is_toilet=True,
        hip_roof=False,
    )

    # BANGUNAN 4 (West of Lapangan, facing East +X -> rot_z=+90 deg):
    # Kelas I (Pagi) / Lab. Komputer: 8.00m x 7.00m + 2.03m veranda, Pelana roof, 3-bay facade
    build_school_block(
        "Bangunan4_Labkom",
        world_pos=(-12.5, 9.5, 0.0),
        rot_z_deg=90.0,
        rooms=[
            {"name": "Labkom_Kelas_I", "len": 8.00, "label": "Kelas I / Lab. Komputer", "furnish": "kelas", "students": 22},
        ],
        depth=7.00,
        veranda_depth=2.03,
        wall_h=3.45,
        col=col_b4,
        mats=mats,
        labkom_mode=True,
        hip_roof=False,
    )

    # BANGUNAN 5 (South-East area): UKS (3.0m) + Perpustakaan (8.0m)
    # East porticos along X=+15.7 road, West veranda facing school yard, South wall solid (no glass)
    build_uks_perpus_block((10.2, -32.2, 0.0), col_b5, mats)

    cam_aerial, cam_top, cam_labkom = setup_lighting_and_cameras(col_lights, col_cams)
    configure_render_for_colab()

    # Save the .blend file
    bpy.ops.wm.save_as_mainfile(filepath=OUTPUT_BLEND)
    print(f"SAVED BLEND: {OUTPUT_BLEND}")

    # Export GLB for Nuxt / Three.js / TresJS
    glb_path = os.path.normpath(OUTPUT_GLB)
    os.makedirs(os.path.dirname(glb_path), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        export_apply=True,
        export_cameras=True,
        export_lights=False,
        export_extras=True,
        export_image_format='JPEG',
        export_jpeg_quality=85,
        # Draco memperkecil geometri berkali lipat; Three.js membukanya dengan DRACOLoader (/draco/)
        export_draco_mesh_compression_enable=USE_DRACO,
        export_draco_mesh_compression_level=6,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
    )
    print(f"EXPORTED GLB: {glb_path}")

    scene = bpy.context.scene
    if SKIP_PREVIEW:
        return
    render_minimap(scene)

    # Quick low-res EEVEE preview for visual verification (does not affect saved Cycles settings)
    scene.render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in scene.render.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    scene.render.resolution_x = 960
    scene.render.resolution_y = 540
    scene.camera = cam_aerial
    scene.render.filepath = PREVIEW_PNG
    bpy.ops.render.render(write_still=True)

    scene.camera = cam_top
    scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", "preview_top.png")
    bpy.ops.render.render(write_still=True)

    scene.camera = cam_labkom
    scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", "preview_bangunan4.png")
    bpy.ops.render.render(write_still=True)

    # Preview WC + Tandon Air + Car Gate (matching photo 1)
    cam_labkom.location = (2.5, -24.5, 2.2)
    cam_labkom.rotation_euler = (Vector((13.0, -17.5, 2.2)) - Vector((2.5, -24.5, 2.2))).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", "preview_wc_gate.png")
    bpy.ops.render.render(write_still=True)

    # Preview Small Blue Gate along East road looking NW so both gate & striped fence wrapping North are visible
    cam_labkom.location = (22.0, 15.5, 2.2)
    cam_labkom.rotation_euler = (Vector((10.0, 21.0, 1.4)) - Vector((22.0, 15.5, 2.2))).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", "preview_small_gate.png")
    bpy.ops.render.render(write_still=True)

    # Previews for Bangunan 5 (UKS & Perpus) from 3 angles matching user photos:
    # 1. From North (near car gate)
    cam_labkom.location = (15.5, -21.5, 2.0)
    cam_labkom.rotation_euler = (Vector((12.0, -32.0, 2.0)) - Vector((15.5, -21.5, 2.0))).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", "preview_b5_north.png")
    bpy.ops.render.render(write_still=True)

    # 2. From East road (side-front with 2 porticos & slotted white wall)
    cam_labkom.location = (22.5, -23.0, 2.5)
    cam_labkom.rotation_euler = (Vector((12.5, -32.0, 2.2)) - Vector((22.5, -23.0, 2.5))).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", "preview_b5_east.png")
    bpy.ops.render.render(write_still=True)

    # 3. From West (school yard side)
    cam_labkom.location = (-2.0, -24.0, 2.3)
    cam_labkom.rotation_euler = (Vector((10.0, -32.0, 2.2)) - Vector((-2.0, -24.0, 2.3))).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", "preview_b5_west.png")
    bpy.ops.render.render(write_still=True)

    # Preview R. Guru (Bangunan 1) & R. Kepsek (Bangunan 2) corner matching user photo
    cam_labkom.location = (-1.5, 7.5, 1.9)
    cam_labkom.rotation_euler = (Vector((8.5, 17.5, 2.0)) - Vector((-1.5, 7.5, 1.9))).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", "preview_guru_kepsek.png")
    bpy.ops.render.render(write_still=True)

    render_detail_previews(scene, cam_labkom)
    print(f"SAVED PREVIEW: {PREVIEW_PNG}")


def render_minimap(scene):
    """Render tampak atas ortografis halaman sekolah untuk peta mini di web (JPEG kecil)."""
    cam_data = bpy.data.cameras.new("CAM_Minimap")
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = max(MINIMAP_SIZE)
    cam_data.clip_end = 200.0
    cam = bpy.data.objects.new("CAM_Minimap", cam_data)
    cam.location = (MINIMAP_CENTER[0], MINIMAP_CENTER[1], 60.0)
    cam.rotation_euler = (0.0, 0.0, 0.0)  # melihat ke bawah, utara di atas
    scene.collection.objects.link(cam)

    render = scene.render
    prev = (render.engine, render.resolution_x, render.resolution_y, render.image_settings.file_format, render.filepath)
    render.engine = 'BLENDER_EEVEE_NEXT' if 'BLENDER_EEVEE_NEXT' in [e.identifier for e in render.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE'
    render.resolution_x = int(600 * MINIMAP_SIZE[0] / MINIMAP_SIZE[1])
    render.resolution_y = 600
    render.image_settings.file_format = 'JPEG'
    render.image_settings.quality = 82
    render.filepath = os.path.normpath(OUTPUT_MINIMAP)
    scene.camera = cam
    bpy.ops.render.render(write_still=True)
    print(f"SAVED MINIMAP: {render.filepath}")

    render.engine, render.resolution_x, render.resolution_y, render.image_settings.file_format, render.filepath = prev
    bpy.data.objects.remove(cam)


def look_at(cam, loc, target):
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()


def render_detail_previews(scene, cam):
    """Pratinjau paving, pintu terbuka, dan isi kelas.

    Dijalankan setelah .blend dan .glb tersimpan, jadi perubahan di sini (pintu dibuka, atap disembunyikan,
    lampu sementara) tidak ikut tersimpan.
    """
    def shot(filename, loc, target, lens=26.0):
        look_at(cam, loc, target)
        cam.data.lens = lens
        scene.camera = cam
        scene.render.filepath = PREVIEW_PNG.replace("preview_school.png", filename)
        bpy.ops.render.render(write_still=True)

    # Paving herringbone dari dekat
    shot("preview_paving.png", (-9.0, -12.0, 1.5), (-7.0, -16.5, 0.0), lens=30.0)

    # Buka semua pintu sesuai custom property engselnya
    for obj in bpy.data.objects:
        if obj.get("door"):
            obj.rotation_euler.z = obj["open_angle"]

    # Pintu Kelas V (Bangunan 1) dilihat dari selasar
    shot("preview_pintu_terbuka.png", (-3.4, 15.6, 1.6), (-5.8, 19.2, 1.2), lens=24.0)

    # Lampu sementara di dalam Kelas V untuk pratinjau interior
    lamp_data = bpy.data.lights.new("LGT_Preview_Kelas", type='AREA')
    lamp_data.energy = 900.0
    lamp_data.size = 4.0
    lamp = bpy.data.objects.new("LGT_Preview_Kelas", lamp_data)
    lamp.location = (-8.25, 21.8, 3.6)
    scene.collection.objects.link(lamp)
    shot("preview_kelas_dalam.png", (-11.2, 19.6, 1.7), (-5.0, 22.4, 1.0), lens=20.0)

    lamp2 = bpy.data.objects.new("LGT_Preview_Guru", lamp_data)
    lamp2.location = (6.25, 21.8, 3.6)
    scene.collection.objects.link(lamp2)
    shot("preview_ruang_guru_dalam.png", (9.2, 18.9, 1.7), (3.8, 23.6, 0.8), lens=20.0)
    shot("preview_belakang_b1.png", (-1.0, 44.0, 4.0), (-1.0, 24.0, 2.0), lens=24.0)
    shot("preview_depan_b1.png", (-1.0, 4.0, 3.0), (-1.0, 20.0, 2.0), lens=20.0)
    shot("preview_fix_sudut_tenggara.png", (19.0, -46.0, 3.0), (14.5, -40.0, 0.8), lens=26.0)
    shot("preview_fix_teras_uks.png", (3.0, -24.0, 2.2), (6.0, -36.0, 3.2), lens=24.0)
    shot("preview_fix_ampig_b1.png", (4.0, 11.0, 1.8), (9.9, 22.0, 4.6), lens=24.0)
    shot("preview_fix_teras_b2.png", (7.0, -8.0, 2.0), (8.0, 8.0, 3.8), lens=24.0)
    shot("preview_fix_portiko.png", (21.0, -26.0, 2.0), (12.0, -32.0, 3.5), lens=24.0)
    shot("preview_fix_tembok_barat.png", (-30.0, -20.0, 9.0), (-19.0, 0.0, 0.5), lens=24.0)
    shot("preview_jurang.png", (-26.0, -52.0, 16.0), (-4.0, -24.0, -2.0), lens=22.0)
    shot("preview_jurang_dalam.png", (-2.0, -14.0, 1.7), (-8.0, -22.0, 0.6), lens=22.0)
    shot("preview_plang.png", (27.0, 20.0, 2.0), (16.0, 24.8, 2.2), lens=28.0)
    shot("preview_depan_b2.png", (-2.0, 1.5, 3.0), (12.0, 1.5, 2.0), lens=20.0)
    shot("preview_belakang_b2.png", (34.0, 1.5, 4.0), (14.0, 1.5, 2.0), lens=24.0)

    # Bangunan 1 & 2 tanpa atap dan plafon, dilihat dari atas
    for obj in bpy.data.objects:
        n = obj.name
        if n.startswith(("Bangunan1_Utara_Roof", "Bangunan1_Utara_Ceiling", "Bangunan2_Timur_Roof", "Bangunan2_Timur_Ceiling")):
            obj.hide_render = True
    shot("preview_kelas_atas.png", (-1.0, 7.5, 19.0), (-1.0, 21.5, 0.5), lens=22.0)
    shot("preview_kelas_atas_b2.png", (-4.0, 1.5, 21.0), (12.2, 1.5, 0.5), lens=20.0)
    shot("preview_ruang_guru_atas.png", (6.25, 14.0, 10.5), (6.25, 21.9, 0.5), lens=24.0)
    for obj in bpy.data.objects:
        if obj.name.startswith(("Bangunan5_UKS_Perpus_Roof", "Bangunan5_UKS_Perpus_PorticoRoof", "Bangunan5_UKS_Perpus_PorticoCanopy",
                                "Bangunan4_Labkom_Roof", "Bangunan4_Labkom_Ceiling")):
            obj.hide_render = True
    shot("preview_perpus_uks_atas.png", (1.0, -32.2, 14.0), (10.2, -32.2, 0.5), lens=24.0)
    shot("preview_wc_dalam.png", (10.9, -17.4, 1.6), (13.0, -15.9, 1.0), lens=20.0)
    for obj in bpy.data.objects:
        if obj.name.startswith(("Bangunan3_Toilet_Gudang_Roof", "Bangunan3_Toilet_Gudang_Ceiling")):
            obj.hide_render = True
    shot("preview_wc_atas.png", (7.5, -15.2, 9.0), (13.95, -15.2, 0.5), lens=24.0)
    shot("preview_labkom_atas.png", (-12.5, 0.5, 13.0), (-12.5, 9.5, 0.5), lens=24.0)


if __name__ == "__main__":
    main()
