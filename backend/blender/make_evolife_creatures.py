# -*- coding: utf-8 -*-
"""
make_evolife_creatures.py
=========================
Tạo 9 sinh vật LOW-POLY có xương + animation cho dự án EvoLife ngay trong Blender,
cùng một quy trình với Brachiosaurus (dựa trên model T-rex của dự án: ~600 tam giác,
1 skin, clip 'Armature|WalkCycle'):

    brachiosaurus  trilobite  orthoceras  eurypterus  meganeura
    mosasaurus     spinosaurus  megalodon  smilodon

CÁCH DÙNG
  1. File > New > General (mở scene sạch) rồi chuyển sang tab "Scripting".
  2. Text > Open... chọn file này (hoặc New rồi dán code), bấm ▶ Run Script (Alt+P).
  3. Mặc định script dựng 1 con (xem CREATURE bên dưới) để bạn nhìn trong viewport.
     Đổi CREATURE sang tên khác rồi chạy lại để xem con khác.
  4. Muốn xuất cả 9 file .glb một lượt: đặt BATCH_EXPORT_ALL = True (và EXPORT_DIR).
  5. Lỗi (nếu có) hiện ở Window > Toggle System Console.

QUY ƯỚC
  - Z hướng lên. Con vật quay mặt về -Y (Numpad 1 thấy mặt nó). Khi xuất glTF (+Y Up),
    -Y của Blender thành +Z của Three.js = hướng về camera mặc định.
  - Điểm thấp nhất của mỗi con luôn nằm đúng z = 0 (loader của EvoLife đặt chân chạm đất
    theo đúng quy ước này; con bơi/bay thì nâng lên bằng 'position' trong cấu hình).
  - Tên clip: 'Armature|WalkCycle' = chuyển động CHÍNH (đi / bơi / bay) và 'Armature|Idle'.
    Trùng quy ước của T-rex nên GroundEnvironment.jsx chạy mà không phải sửa code.

CẤU TRÚC FILE (đọc theo thứ tự này là hiểu toàn bộ cách làm)
  A. Cấu hình
  B. Toán vector nhỏ + ma trận xương giống hệt Blender (thuần Python)
  C. Path + tube(): "kéo" mặt cắt elip dọc đường cong => mọi bộ phận cơ thể
  D. Spec: cách MÔ TẢ một sinh vật bằng dữ liệu (chuỗi bộ phận + xương)
  E. 9 sinh vật (mỗi con: hình dáng + hàm chuyển động)
  F. Phần gọi API Blender: mesh, xương, vertex group, keyframe, NLA, xuất .glb
"""
import math
import os

try:
    import bpy
except ImportError:          # cho phép chạy thử phần hình học ngoài Blender
    bpy = None

# =============================================================================
# A. CẤU HÌNH
# =============================================================================
CREATURE = "brachiosaurus"    # tên 1 con (xem danh sách trên) — con này sẽ hiện trong viewport
BATCH_EXPORT_ALL = False      # True = dựng LẦN LƯỢT cả 9 con và xuất mỗi con 1 file .glb
EXPORT_GLB = False            # True = xuất .glb cho con đang dựng (chế độ 1 con)
EXPORT_DIR = ""               # thư mục xuất .glb; trống = cạnh file .blend (hoặc thư mục home)
FPS = 24

# Tên clip GIỐNG HỆT quy ước của T-rex ('Armature|WalkCycle')
ACT_WALK = "Armature|WalkCycle"
ACT_IDLE = "Armature|Idle"

TAU = 2.0 * math.pi

# =============================================================================
# B. TOÁN VECTOR + MA TRẬN XƯƠNG (tuple (x, y, z))
# =============================================================================
def add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def mul(a, s): return (a[0] * s, a[1] * s, a[2] * s)
def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def length(a): return math.sqrt(dot(a, a))
def cross(a, b):
    return (a[1] * b[2] - a[2] * b[1],
            a[2] * b[0] - a[0] * b[2],
            a[0] * b[1] - a[1] * b[0])
def norm(a):
    l = length(a)
    return (a[0] / l, a[1] / l, a[2] / l) if l > 1e-12 else (0.0, 0.0, 1.0)
def lerp(a, b, f): return add(mul(a, 1.0 - f), mul(b, f))


def P(x, fwd, z):
    """Đổi toạ độ 'dễ nghĩ' sang toạ độ Blender.
    x   : sang ngang (+x = bên TRÁI của con vật, tên xương hậu tố .L)
    fwd : về phía ĐẦU là dương (Blender thật ra là -Y, nên đảo dấu ở đây)
    z   : độ cao
    """
    return (x, -fwd, z)


def bone_basis(head, tail):
    """Ba trục (X, Y, Z) của một xương ở tư thế nghỉ, roll = 0.

    Đây là bản chép lại đúng công thức vec_roll_to_mat3() của Blender: Y chạy dọc xương
    (từ đầu tới đuôi), X và Z vuông góc. Nhờ biết các trục này mà ta mô tả chuyển động
    bằng TRỤC THẾ GIỚI (dễ nghĩ) rồi tự quy đổi sang trục cục bộ khi đặt keyframe.
    """
    x, y, z = norm(sub(tail, head))
    SAFE, CRIT = 6.1e-3, 2.5e-4
    theta = 1.0 + y
    theta_alt = x * x + z * z
    if theta > SAFE or theta_alt > CRIT * CRIT:
        if theta <= SAFE:                       # xương gần như chỉ về -Y: dùng xấp xỉ chính xác hơn
            theta = theta_alt * 0.5 + theta_alt * theta_alt * 0.125
        X = (1.0 - x * x / theta, -x, -x * z / theta)
        Y = (x, y, z)
        Z = (-x * z / theta, -z, 1.0 - z * z / theta)
    else:                                       # đúng trường hợp kỳ dị: xương chỉ thẳng về -Y
        X, Y, Z = (-1.0, 0.0, 0.0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0)
    return X, Y, Z


def to_local(basis, v):
    """Vector theo trục thế giới -> theo trục cục bộ của xương."""
    X, Y, Z = basis
    return (dot(v, X), dot(v, Y), dot(v, Z))


def rotvec_to_quat(v):
    """Vector xoay (trục * góc, radian) -> quaternion (w, x, y, z) kiểu Blender."""
    a = length(v)
    if a < 1e-9:
        return (1.0, 0.0, 0.0, 0.0)
    s = math.sin(a / 2.0) / a
    return (math.cos(a / 2.0), v[0] * s, v[1] * s, v[2] * s)


# =============================================================================
# C. HÌNH HỌC: Path + tube()
# =============================================================================
class Path:
    """Đường gãy khúc đi qua các điểm, có đo độ dài để lấy điểm theo tỉ lệ t∈[0,1]."""

    def __init__(self, pts):
        self.pts = list(pts)
        d = [0.0]
        for i in range(1, len(self.pts)):
            d.append(d[-1] + length(sub(self.pts[i], self.pts[i - 1])))
        self.total = d[-1]
        self.ts = [x / self.total for x in d]      # tỉ lệ độ dài tích luỹ của từng điểm

    def at(self, t):
        t = min(max(t, 0.0), 1.0)
        for i in range(1, len(self.pts)):
            if t <= self.ts[i] + 1e-9:
                f = (t - self.ts[i - 1]) / (self.ts[i] - self.ts[i - 1])
                return lerp(self.pts[i - 1], self.pts[i], f)
        return self.pts[-1]

    def tangent(self, i):
        a = self.pts[max(i - 1, 0)]
        b = self.pts[min(i + 1, len(self.pts) - 1)]
        return norm(sub(b, a))

    def t_at_y(self, y):
        """Tỉ lệ t của điểm trên đường có toạ độ Y bằng `y` (dùng cho phần trang trí
        như vây lưng/buồm: xem nó nằm ở đoạn nào của cột sống để chọn xương)."""
        best, bt = 1e18, 0.0
        for i in range(1, len(self.pts)):
            y0, y1 = self.pts[i - 1][1], self.pts[i][1]
            if (y - y0) * (y - y1) <= 0 and abs(y1 - y0) > 1e-12:
                f = (y - y0) / (y1 - y0)
                return self.ts[i - 1] + f * (self.ts[i] - self.ts[i - 1])
        for i, p in enumerate(self.pts):             # ngoài phạm vi: lấy đầu mút gần nhất
            if abs(p[1] - y) < best:
                best, bt = abs(p[1] - y), self.ts[i]
        return bt


def chain_weights(t, bounds):
    """Một vòng ở vị trí t dọc chuỗi xương chịu ảnh hưởng của xương nào, bao nhiêu %.

    bounds = ranh giới các xương theo tỉ lệ độ dài, vd [0, .25, .5, .75, 1] cho 4 xương.
    Mỗi xương có 'tâm' ở giữa đoạn của nó; giữa hai tâm thì trộn tuyến tính
    => cổ/đuôi/thân uốn cong mượt thay vì gãy khúc.
    """
    m = len(bounds) - 1
    c = [(bounds[j] + bounds[j + 1]) / 2.0 for j in range(m)]
    if m == 1 or t <= c[0]:
        return [(0, 1.0)]
    if t >= c[-1]:
        return [(m - 1, 1.0)]
    for j in range(m - 1):
        if c[j] <= t <= c[j + 1]:
            f = (t - c[j]) / (c[j + 1] - c[j])
            return [(j, 1.0 - f), (j + 1, f)]
    return [(m - 1, 1.0)]


def face_normal(verts, f):
    """Pháp tuyến mặt (phương pháp Newell, đúng cho cả n-gon)."""
    nx = ny = nz = 0.0
    for i in range(len(f)):
        a = verts[f[i]]
        b = verts[f[(i + 1) % len(f)]]
        nx += (a[1] - b[1]) * (a[2] + b[2])
        ny += (a[2] - b[2]) * (a[0] + b[0])
        nz += (a[0] - b[0]) * (a[1] + b[1])
    return norm((nx, ny, nz))


class MeshData:
    """Đỉnh, mặt, chỉ số vật liệu và trọng số xương (chưa liên quan Blender)."""

    def __init__(self):
        self.verts = []
        self.faces = []
        self.mat = []
        self.weights = {}        # tên xương -> {chỉ số đỉnh: trọng số}
        self.ranges = []         # (khóa chuỗi, mặt đầu, mặt cuối) để test từng bộ phận

    def tube(self, key, pts, rad, sides, wfn, mat=0, belly=False, belly_z=-0.3,
             side=(1.0, 0.0, 0.0)):
        """Kéo một mặt cắt elip dọc theo đường đi `pts`.

        pts  : các điểm tâm (mỗi điểm = một 'vòng')
        rad  : (rx, rz) cho từng vòng: bán kính theo trục `side` và theo trục vuông góc
        wfn  : hàm (chỉ_số_vòng, tâm, t) -> [(tên_xương, trọng_số)]
        belly: True = mặt hướng xuống đất (pháp tuyến z < belly_z) tô màu bụng
        side : trục ngang của mặt cắt (mặc định +X); tự được chỉnh cho vuông góc hướng đi
        """
        assert len(pts) == len(rad)
        path = Path(pts)
        first_face = len(self.faces)
        rings = []
        for i, c in enumerate(pts):
            T = path.tangent(i)
            S = sub(side, mul(T, dot(side, T)))            # bỏ thành phần song song với hướng đi
            if length(S) < 1e-6:                           # trục ngang trùng hướng đi: chọn trục khác
                alt = (0.0, 1.0, 0.0) if abs(T[1]) < 0.9 else (1.0, 0.0, 0.0)
                S = sub(alt, mul(T, dot(alt, T)))
            S = norm(S)
            N = norm(cross(T, S))                          # vuông góc cả hướng đi lẫn trục ngang
            rx, rz = rad[i]
            ring = []
            for k in range(sides):
                a = TAU * k / sides
                p = add(c, add(mul(S, rx * math.cos(a)), mul(N, rz * math.sin(a))))
                vi = len(self.verts)
                self.verts.append(p)
                ring.append(vi)
                for bone, w in wfn(i, c, path.ts[i]):
                    self.weights.setdefault(bone, {})[vi] = w
            rings.append(ring)

        faces = []
        for i in range(len(rings) - 1):                    # nối vòng i với vòng i+1 bằng các quad
            for k in range(sides):
                k2 = (k + 1) % sides
                faces.append((rings[i][k], rings[i][k2], rings[i + 1][k2], rings[i + 1][k]))
        faces.append(tuple(reversed(rings[0])))            # nắp đầu (pháp tuyến hướng ra ngoài)
        faces.append(tuple(rings[-1]))                     # nắp cuối
        for f in faces:
            m = mat
            if belly and mat == 0 and face_normal(self.verts, f)[2] < belly_z:
                m = 1                                      # mặt hướng xuống => màu bụng
            self.faces.append(f)
            self.mat.append(m)
        self.ranges.append((key, first_face, len(self.faces)))

    def tri_count(self):
        return sum(len(f) - 2 for f in self.faces)


# =============================================================================
# D. SPEC: MÔ TẢ MỘT SINH VẬT BẰNG DỮ LIỆU
# =============================================================================
class Spec:
    """Một sinh vật = danh sách 'chuỗi' (mỗi chuỗi = 1 ống + các xương điều khiển nó)
    + bảng màu + hai hàm chuyển động (walk, idle)."""

    def __init__(self, key, title, materials, walk, idle, walk_len=48, idle_len=72,
                 root_len=0.5, web=None):
        self.key = key
        self.title = title
        self.materials = materials      # [(tên, RGBA tuyến tính, roughness)]; 0=thân 1=bụng 2=điểm nhấn
        self.walk = walk                # t∈[0,1) -> (rot, loc)  (xem mục E)
        self.idle = idle
        self.walk_len = walk_len
        self.idle_len = idle_len
        self.root_len = root_len
        self.web = web or {}            # gợi ý cấu hình web: period, id, y
        self.chains = []
        self._built = None

    def chain(self, key, bones, pts, rad, parent="Root", parents=None, bounds=None, cuts=None,
              sides=8, mat=0, belly=False, belly_z=-0.3, side=(1.0, 0.0, 0.0),
              host=None, hidden=False):
        """Thêm một ống.
        bones  : tên các xương điều khiển ống (thứ tự dọc theo `pts`)
        parent : cha của xương đầu tiên; parents: danh sách cha riêng cho từng xương
        cuts   : chỉ số các vòng làm ranh giới xương (vd chân: vòng đầu gối); mặc định chia đều
        host   : khóa của chuỗi khác — trọng số lấy theo vị trí dọc chuỗi đó (vây lưng, buồm...)
        hidden : True = ống này gắn vào xương CÓ SẴN (không tạo xương mới), vd mắt, nanh
        """
        path = Path(pts)
        n = len(bones)
        if bounds is None:
            if cuts is not None:
                assert len(cuts) == n - 1, key
                bounds = [0.0] + [path.ts[i] for i in cuts] + [1.0]
            else:
                bounds = [j / float(n) for j in range(n + 1)]
        if parents is None:
            parents = [parent] + list(bones[:-1])
        self.chains.append(dict(key=key, bones=list(bones), parents=list(parents), pts=list(pts),
                                rad=list(rad), path=path, bounds=bounds, sides=sides, mat=mat,
                                belly=belly, belly_z=belly_z, side=side, host=host, hidden=hidden))

    # -- dựng mesh -----------------------------------------------------------------------
    def _mesh(self):
        md = MeshData()
        by_key = dict((c["key"], c) for c in self.chains)
        for c in self.chains:
            if c["host"]:
                h = by_key[c["host"]]
                def wfn(i, ctr, t, h=h):
                    tt = h["path"].t_at_y(ctr[1])
                    return [(h["bones"][bi], w) for bi, w in chain_weights(tt, h["bounds"])]
            else:
                def wfn(i, ctr, t, c=c):
                    return [(c["bones"][bi], w) for bi, w in chain_weights(t, c["bounds"])]
            md.tube(c["key"], c["pts"], c["rad"], c["sides"], wfn, mat=c["mat"],
                    belly=c["belly"], belly_z=c["belly_z"], side=c["side"])
        return md

    def finalize(self):
        """Hạ cả con vật xuống sao cho điểm thấp nhất nằm đúng z=0, rồi dựng mesh + xương."""
        md = self._mesh()
        minz = min(v[2] for v in md.verts)
        if abs(minz) > 1e-9:
            for c in self.chains:
                c["pts"] = [(p[0], p[1], p[2] - minz) for p in c["pts"]]
                c["path"] = Path(c["pts"])
            md = self._mesh()
        bones = [("Root", (0.0, 0.0, 0.0), (0.0, 0.0, self.root_len), None)]
        for c in self.chains:
            if c["hidden"]:
                continue
            b = c["bounds"]
            for j, name in enumerate(c["bones"]):
                bones.append((name, c["path"].at(b[j]), c["path"].at(b[j + 1]), c["parents"][j]))
        basis = dict((n, bone_basis(h, t)) for n, h, t, p in bones)
        self._built = (md, bones, basis)
        return self

    @property
    def md(self): return self._built[0]
    @property
    def bones(self): return self._built[1]
    @property
    def basis(self): return self._built[2]

    def loc_bones(self):
        """Những xương có dịch chuyển (location) trong bất kỳ clip nào => cần keyframe location."""
        s = set()
        for fn, ln in ((self.walk, self.walk_len), (self.idle, self.idle_len)):
            for k in range(ln):
                s.update(fn(k / float(ln))[1].keys())
        return s


def sw(t, cycles=1.0, phase=0.0):
    """sin(2π·(cycles·t − phase)): hàm sóng dùng khắp nơi trong chuyển động.
    phase tính theo CHU KỲ (0.25 = lệch 1/4 chu kỳ)."""
    return math.sin(TAU * (cycles * t - phase))


def cw(t, cycles=1.0, phase=0.0):
    return math.cos(TAU * (cycles * t - phase))



# =============================================================================
# E. CÁC SINH VẬT
#    Mỗi con gồm: (1) hàm make_xxx() mô tả hình dáng bằng spec.chain(...),
#                 (2) hai hàm chuyển động xxx_walk(t) / xxx_idle(t).
#    Hàm chuyển động trả về (rot, loc):
#        rot = {tên_xương: (rx, ry, rz)}  vector xoay THEO TRỤC THẾ GIỚI (radian)
#        loc = {tên_xương: (dx, dy, dz)}  dịch chuyển THEO TRỤC THẾ GIỚI (đơn vị model)
#    Trục thế giới: X = sang trái con vật, Y = về phía ĐUÔI, Z = lên.
#    Ví dụ: xoay quanh X một góc dương làm chân đang chỉ xuống đất đá về phía SAU;
#           xoay quanh Z = quay ngang (yaw); dịch (0,0,h) = nâng lên h.
# =============================================================================
REGISTRY = {}


def register(fn):
    REGISTRY[fn.__name__[5:]] = fn               # make_trilobite -> "trilobite"
    return fn


# ----------------------------------------------------------------------------------------
# 1. BRACHIOSAURUS — sauropod bốn chân, cổ rất dài, chân trước dài hơn chân sau
# ----------------------------------------------------------------------------------------
BRACHIO_GAIT = {("Hind", "L"): 0.00, ("Front", "L"): 0.25,     # bước "lateral sequence":
                ("Hind", "R"): 0.50, ("Front", "R"): 0.75}     # sau-trái, trước-trái, sau-phải, trước-phải
BRACHIO_SWING = {"Hind": 0.30, "Front": 0.34}
BRACHIO_FLEX = {"Hind": 0.55, "Front": 0.30}


def brachiosaurus_walk(t):
    rot = {}
    for side in "LR":
        for end in ("Hind", "Front"):
            a = TAU * (t - BRACHIO_GAIT[(end, side)])
            rot["%sLeg1.%s" % (end, side)] = (BRACHIO_SWING[end] * math.sin(a), 0.0, 0.0)
            # cẳng chân chỉ gập khi chân đang vung RA TRƯỚC (cos < 0) => chân nhấc khỏi đất
            rot["%sLeg2.%s" % (end, side)] = (BRACHIO_FLEX[end] * max(0.0, -math.cos(a)), 0.0, 0.0)
    rot["Hips"] = (0.02 * sw(t, 2), 0.0, 0.03 * sw(t))
    rot["Chest"] = (0.015 * sw(t, 2, 0.06), 0.0, -0.03 * sw(t))
    for i in range(4):          # sóng truyền dọc cổ: mỗi đốt trễ pha hơn đốt trước
        rot["Neck%d" % (i + 1)] = (0.045 * math.sin(TAU * 2 * t - 0.7 * (i + 1)), 0.0,
                                   0.04 * math.sin(TAU * t - 0.6 * i))
    rot["Head"] = (0.05 * math.sin(TAU * 2 * t - 3.2), 0.0, 0.0)
    for i in range(4):          # đuôi quẫy ngang, càng gần chóp càng mạnh
        rot["Tail%d" % (i + 1)] = (0.02 * math.sin(TAU * 2 * t - 0.5 * i), 0.0,
                                   (0.06 + 0.035 * i) * math.sin(TAU * t - 0.9 * (i + 1)))
    # thân nhún 2 lần mỗi chu kỳ (mỗi lần có chân chạm đất); chân gắn Root nên đứng yên
    return rot, {"Hips": (0.0, 0.0, 0.15 * sw(t, 2))}


def brachiosaurus_idle(t):
    rot = {"Chest": (0.012 * sw(t), 0.0, 0.0)}
    for i in range(4):
        rot["Neck%d" % (i + 1)] = (0.02 * math.sin(TAU * t - 0.5 * i), 0.0, 0.015 * math.sin(TAU * t - 0.9 * i))
    rot["Head"] = (0.03 * math.sin(TAU * t - 2.4), 0.0, 0.0)
    for i in range(4):
        rot["Tail%d" % (i + 1)] = (0.0, 0.0, (0.03 + 0.02 * i) * math.sin(TAU * t - 0.8 * (i + 1)))
    return rot, {"Hips": (0.0, 0.0, 0.05 * sw(t))}


@register
def make_brachiosaurus():
    s = Spec("brachiosaurus", "Brachiosaurus",
             [("Brachio_Skin", (0.16, 0.27, 0.10, 1.0), 0.9),
              ("Brachio_Belly", (0.50, 0.45, 0.27, 1.0), 0.9),
              ("Brachio_Eye", (0.01, 0.01, 0.01, 1.0), 0.3)],
             brachiosaurus_walk, brachiosaurus_idle, web=dict(period="Jurassic", id=102, y=0))

    # Thân: thùng tròn, cao nhất ở vai (chân trước dài hơn chân sau => lưng dốc về đuôi)
    s.chain("torso", ["Hips", "Chest"],
            [P(0, -1.3, 4.0), P(0, 0.0, 4.2), P(0, 1.8, 4.5), P(0, 3.4, 4.9), P(0, 4.8, 5.2), P(0, 5.7, 5.5)],
            [(0.75, 0.80), (1.25, 1.45), (1.35, 1.60), (1.35, 1.65), (1.15, 1.40), (0.80, 1.00)],
            parent="Root", belly=True)
    # Cổ: dài, dốc ~65° lên trên rồi hơi cong ra trước
    s.chain("neck", ["Neck1", "Neck2", "Neck3", "Neck4"],
            [P(0, 5.2, 5.4), P(0, 6.1, 7.0), P(0, 6.9, 8.7), P(0, 7.6, 10.4), P(0, 8.2, 11.9), P(0, 8.8, 13.1)],
            [(0.95, 1.05), (0.80, 0.85), (0.62, 0.66), (0.50, 0.54), (0.40, 0.43), (0.34, 0.36)],
            parent="Chest", belly=True)
    # Đầu nhỏ có gờ mũi cao
    s.chain("head", ["Head"],
            [P(0, 8.7, 13.1), P(0, 9.4, 13.25), P(0, 10.1, 13.05), P(0, 10.7, 12.8)],
            [(0.36, 0.40), (0.40, 0.50), (0.33, 0.40), (0.26, 0.30)],
            parent="Neck4", sides=6, belly=True)
    # Đuôi: ngắn, dày vừa phải, thon dần
    s.chain("tail", ["Tail1", "Tail2", "Tail3", "Tail4"],
            [P(0, -1.3, 4.0), P(0, -3.0, 3.85), P(0, -5.0, 3.35), P(0, -7.0, 2.65), P(0, -8.8, 1.95), P(0, -10.2, 1.4)],
            [(0.75, 0.80), (0.62, 0.66), (0.46, 0.50), (0.32, 0.35), (0.20, 0.22), (0.07, 0.08)],
            parent="Hips", belly=True)
    # 4 chân cột trụ (2 điểm cuối cùng `fwd` => bàn chân phẳng, chạm đúng z=0)
    for sx, side in ((+1, "L"), (-1, "R")):
        x = 1.15 * sx
        s.chain("hind" + side, ["HindLeg1." + side, "HindLeg2." + side],
                [P(x, 0.0, 3.9), P(x, -0.3, 2.1), P(x, -0.15, 0.8), P(x, -0.3, 0.4), P(x, -0.3, 0.0)],
                [(0.65, 0.75), (0.50, 0.55), (0.42, 0.45), (0.52, 0.60), (0.60, 0.80)],
                parent="Root", cuts=[1])
        s.chain("front" + side, ["FrontLeg1." + side, "FrontLeg2." + side],
                [P(x, 4.4, 4.7), P(x, 4.5, 2.6), P(x, 4.55, 0.9), P(x, 4.45, 0.4), P(x, 4.45, 0.0)],
                [(0.60, 0.70), (0.45, 0.50), (0.38, 0.42), (0.50, 0.60), (0.55, 0.75)],
                parent="Root", cuts=[1])
    # Mắt: ống ngắn đặt dọc trục X, gắn 100% vào Head
    for sx in (+1, -1):
        s.chain("eye" + ("L" if sx > 0 else "R"), ["Head"],
                [P(sx * 0.32, 9.5, 13.35), P(sx * 0.47, 9.5, 13.35)], [(0.11, 0.11), (0.11, 0.11)],
                sides=6, mat=2, side=(0.0, 1.0, 0.0), hidden=True)
    return s


# ----------------------------------------------------------------------------------------
# Mẹo chung cho nhóm "chân khớp / thân mềm": chi mọc NGANG từ thân nên không xoay quanh X nữa.
#   * Chi chỉ sang +X (bên trái con vật):  xoay quanh Z dương = quét RA SAU,
#                                          xoay quanh Y dương = cúi đầu chi XUỐNG.
#   * Chi chỉ sang -X (bên phải) thì ngược dấu => nhân thêm sx (= +1 trái, -1 phải).
# ----------------------------------------------------------------------------------------
SIDES_LR = ((1, "L"), (-1, "R"))


def bulb(s, key, bone, c, d, r, mat=2, sides=6):
    """Mắt/củ tròn: 3 vòng phình ở giữa, đặt tại c, nhô ra theo hướng d (vector đơn vị).
    Gắn 100% vào xương `bone` (hidden=True: không tạo xương mới)."""
    pts = [add(c, mul(d, -0.5 * r)), c, add(c, mul(d, 0.6 * r))]
    s.chain(key, [bone], pts, [(0.75 * r, 0.75 * r), (r, r), (0.45 * r, 0.45 * r)],
            mat=mat, sides=sides, hidden=True)


# ----------------------------------------------------------------------------------------
# 2. TRILOBITE — Cambrian. Mai dẹt 3 thùy (đầu - ngực - đuôi), 5 đôi chân, 2 râu
# ----------------------------------------------------------------------------------------
def trilobite_walk(t):
    rot = {}
    for i in range(5):
        for sx, side in SIDES_LR:
            # sóng "metachronal": mỗi đôi chân chậm hơn đôi trước 0.11 chu kỳ, hai bên lệch nửa chu kỳ
            a = TAU * (t - 0.11 * i - (0.5 if side == "R" else 0.0))
            rot["Leg%d.%s" % (i + 1, side)] = (0.0, -sx * 0.32 * max(0.0, -math.cos(a)), sx * 0.34 * math.sin(a))
    rot["Head"] = (0.0, 0.0, 0.05 * sw(t, 1, 0.0))
    rot["Seg1"] = (0.0, 0.0, 0.04 * sw(t, 1, 0.15))
    rot["Seg2"] = (0.0, 0.0, 0.04 * sw(t, 1, 0.30))
    rot["Seg3"] = (0.0, 0.0, 0.05 * sw(t, 1, 0.45))
    rot["Tail"] = (0.0, 0.0, 0.06 * sw(t, 1, 0.60))
    for sx, side in SIDES_LR:
        rot["Antenna." + side] = (0.05 * sw(t, 2, 0.1), 0.0, sx * (0.10 + 0.10 * sw(t, 2, 0.3)))
    return rot, {"Head": (0.0, 0.0, 0.025 * sw(t, 2))}


def trilobite_idle(t):
    rot = {"Head": (0.012 * sw(t), 0.0, 0.0), "Seg3": (0.0, 0.0, 0.02 * sw(t, 1, 0.3))}
    for sx, side in SIDES_LR:
        rot["Antenna." + side] = (0.10 * sw(t, 1, 0.1 + (0.4 if side == "R" else 0)), 0.0, sx * 0.18 * sw(t, 2, 0.3))
        for i in range(5):                                  # chân nhúc nhích nhẹ
            rot["Leg%d.%s" % (i + 1, side)] = (0.0, 0.0, sx * 0.04 * sw(t, 1, 0.13 * i))
    return rot, {}


@register
def make_trilobite():
    s = Spec("trilobite", "Trilobite",
             [("Trilo_Shell", (0.20, 0.14, 0.08, 1.0), 0.7),
              ("Trilo_Belly", (0.45, 0.36, 0.22, 1.0), 0.8),
              ("Trilo_Eye", (0.85, 0.70, 0.15, 1.0), 0.3)],
             trilobite_walk, trilobite_idle, web=dict(period="Cambrian", id=7, y=0))

    fwd = [2.0, 1.8, 1.3, 0.9, 0.55, 0.2, -0.15, -0.5, -0.85, -1.2, -1.6, -2.0, -2.3]
    rx = [0.25, 0.85, 1.15, 1.15, 1.05, 1.00, 0.95, 0.88, 0.80, 0.70, 0.55, 0.35, 0.05]
    rz = [0.10, 0.25, 0.34, 0.32, 0.30, 0.30, 0.29, 0.28, 0.27, 0.25, 0.22, 0.15, 0.04]
    zc = [0.42, 0.48, 0.55, 0.58, 0.58, 0.58, 0.57, 0.56, 0.54, 0.50, 0.45, 0.40, 0.35]
    # Mai dẹt: rx (nửa bề rộng) lớn gấp 3-4 lần rz (nửa bề dày)
    s.chain("body", ["Head", "Seg1", "Seg2", "Seg3", "Tail"],
            [P(0, f, z) for f, z in zip(fwd, zc)], list(zip(rx, rz)),
            parent="Root", parents=["Root", "Head", "Seg1", "Seg2", "Seg3"],
            cuts=[3, 6, 8, 10], belly=True, belly_z=-0.15)
    # Thùy trục nổi giữa lưng (điểm nhận dạng của 3 thùy) — gắn theo xương của "body"
    ax = list(range(2, 12))
    s.chain("axis", ["Head"], [P(0, fwd[i], zc[i] + 0.12) for i in ax],
            [(0.32 - 0.02 * k, 0.30 - 0.02 * k) for k in range(len(ax))],
            host="body", hidden=True, sides=6)
    for sx, side in SIDES_LR:                              # mắt kép trên đỉnh đầu
        bulb(s, "eye" + side, "Head", P(sx * 0.70, 1.1, 0.86), (0.0, 0.0, 1.0), 0.16)
        # Râu: 2 điểm đầu, 1 xương, cong ra ngoài
        s.chain("antenna" + side, ["Antenna." + side],
                [P(sx * 0.25, 1.95, 0.45), P(sx * 0.55, 2.6, 0.55), P(sx * 0.9, 3.2, 0.50)],
                [(0.05, 0.05), (0.035, 0.035), (0.015, 0.015)], parent="Head", sides=5)
    # 5 đôi chân: 1 xương mỗi chân, gắn vào đốt thân nằm phía trên nó
    leg_f = [1.1, 0.55, 0.0, -0.55, -1.1]
    splay = [0.45, 0.2, -0.05, -0.3, -0.5]                  # đầu chân vung ra trước/sau để xoè như nan quạt
    leg_parent = ["Head", "Seg1", "Seg1", "Seg2", "Seg3"]
    for i in range(5):
        for sx, side in SIDES_LR:
            f = leg_f[i]
            s.chain("leg%d%s" % (i + 1, side), ["Leg%d.%s" % (i + 1, side)],
                    [P(sx * 0.6, f, 0.38), P(sx * 1.05, f + splay[i] * 0.5, 0.25), P(sx * 1.5, f + splay[i], 0.05)],
                    [(0.07, 0.07), (0.055, 0.055), (0.03, 0.03)], parent=leg_parent[i], sides=5)
    return s


# ----------------------------------------------------------------------------------------
# 3. ORTHOCERAS — Ordovician. Vỏ nón thẳng có vách ngăn, đầu + 6 xúc tu, phun nước đẩy lên
# ----------------------------------------------------------------------------------------
def orthoceras_walk(t):
    a = TAU * 2 * t
    surge = 0.5 * (1.0 + math.sin(a))                      # 0..1: nhịp phun nước (2 lần/chu kỳ)
    rot = {"Shell": (0.05 * sw(t, 2, 0.1), 0.0, 0.04 * sw(t)),
           "Head": (-0.07 * sw(t, 2, 0.2), 0.0, 0.0),
           "Funnel": (0.40 * surge, 0.0, 0.0)}             # phễu hạ xuống khi phun
    for j in range(6):                                     # xúc tu lượn sóng, bị kéo ra sau lúc phun
        for k in (1, 2):
            ph = a - 0.55 * j - 0.8 * k
            rot["Tent%d.%d" % (j + 1, k)] = (0.20 * math.sin(ph), 0.0, 0.16 * math.cos(ph))
    return rot, {"Shell": (0.0, 0.22 * math.cos(a), 0.05 * sw(t, 2))}


def orthoceras_idle(t):
    rot = {"Shell": (0.02 * sw(t), 0.0, 0.0), "Funnel": (0.08 * sw(t, 1, 0.2), 0.0, 0.0)}
    for j in range(6):
        for k in (1, 2):
            ph = TAU * t - 0.5 * j - 0.7 * k
            rot["Tent%d.%d" % (j + 1, k)] = (0.10 * math.sin(ph), 0.0, 0.08 * math.cos(ph))
    return rot, {"Shell": (0.0, 0.0, 0.05 * sw(t))}


@register
def make_orthoceras():
    s = Spec("orthoceras", "Orthoceras",
             [("Ortho_Shell", (0.62, 0.50, 0.30, 1.0), 0.6),
              ("Ortho_ShellDark", (0.34, 0.22, 0.12, 1.0), 0.7),
              ("Ortho_Flesh", (0.50, 0.24, 0.20, 1.0), 0.5),
              ("Ortho_Eye", (0.01, 0.01, 0.01, 1.0), 0.2)],
             orthoceras_walk, orthoceras_idle, web=dict(period="Ordovician", id=9, y=1.5))
    zc = 0.70
    fwd = [1.0, 0.6, 0.1, -0.5, -1.1, -1.7, -2.3, -2.9, -3.5, -4.2]
    r = [0.62, 0.60, 0.56, 0.51, 0.46, 0.40, 0.34, 0.27, 0.19, 0.04]
    # Vòng chẵn phình ra, vòng lẻ lõm vào => các "gờ" của vách ngăn buồng
    rr = [(x * (1.0 if i % 2 == 0 else 0.93),) * 2 for i, x in enumerate(r)]
    s.chain("shell", ["Shell"], [P(0, f, zc) for f in fwd], rr, parent="Root", sides=10, belly=True, belly_z=-0.5)
    # Phần thân mềm thò ra khỏi miệng vỏ
    s.chain("head", ["Head"], [P(0, 0.9, zc), P(0, 1.5, zc), P(0, 2.1, zc - 0.03), P(0, 2.6, zc - 0.08)],
            [(0.50, 0.50), (0.52, 0.52), (0.42, 0.42), (0.22, 0.22)],
            parent="Shell", sides=8, mat=2)
    for sx, side in SIDES_LR:                              # mắt lớn hai bên
        bulb(s, "eye" + side, "Head", P(sx * 0.46, 1.75, zc + 0.10), (sx, 0.0, 0.0), 0.17, mat=3, sides=8)
    # Phễu (siphon) dưới đầu: chĩa ra sau
    s.chain("funnel", ["Funnel"], [P(0, 1.9, zc - 0.40), P(0, 1.0, zc - 0.50)], [(0.12, 0.12), (0.09, 0.09)],
            parent="Head", sides=6, mat=2)
    # 6 xúc tu xếp vòng quanh miệng: mỗi cái 2 xương
    for j in range(6):
        ang = TAU * j / 6.0 + TAU / 12.0
        x0, z0 = 0.16 * math.cos(ang), 0.16 * math.sin(ang)
        pts = [P(x0, 2.45, zc + z0 - 0.08),
               P(1.9 * x0, 3.3, zc + 1.9 * z0 - 0.10),
               P(3.2 * x0, 4.2, zc + 3.2 * z0 - 0.28)]
        s.chain("tent%d" % (j + 1), ["Tent%d.1" % (j + 1), "Tent%d.2" % (j + 1)], pts,
                [(0.075, 0.075), (0.05, 0.05), (0.015, 0.015)], parent="Head", cuts=[1], sides=5, mat=2)
    return s


# ----------------------------------------------------------------------------------------
# 4. EURYPTERUS — Silurian. "Bọ cạp biển": mai trước, 4 chân bò mỗi bên, đôi mái chèo, gai đuôi
# ----------------------------------------------------------------------------------------
def eurypterus_walk(t):
    rot = {}
    for i in range(4):
        for sx, side in SIDES_LR:
            a = TAU * (t - 0.14 * i - (0.5 if side == "R" else 0.0))
            lift = max(0.0, -math.cos(a))
            rot["Leg%dA.%s" % (i + 1, side)] = (0.0, -sx * 0.22 * lift, sx * 0.30 * math.sin(a))
            rot["Leg%dB.%s" % (i + 1, side)] = (0.0, -sx * 0.30 * lift, 0.0)
    for sx, side in SIDES_LR:                              # mái chèo khuấy chậm, hai bên đối xứng
        rot["Paddle1." + side] = (0.0, -sx * 0.10 * sw(t, 1, 0.25), sx * 0.45 * sw(t, 1, 0.0))
        rot["Paddle2." + side] = (0.0, -sx * 0.10 * sw(t, 1, 0.25), sx * 0.30 * sw(t, 1, 0.12))
        rot["Chel." + side] = (0.0, 0.0, sx * 0.10 * sw(t, 2, 0.2))
    rot["Prosoma"] = (0.0, 0.0, 0.04 * sw(t))
    rot["Meso1"] = (0.0, 0.0, 0.05 * sw(t, 1, 0.12))
    rot["Meso2"] = (0.0, 0.0, 0.06 * sw(t, 1, 0.24))
    rot["Meta"] = (0.0, 0.0, 0.08 * sw(t, 1, 0.36))
    rot["Telson1"] = (0.03 * sw(t, 2), 0.0, 0.10 * sw(t, 1, 0.48))
    rot["Telson2"] = (0.04 * sw(t, 2, 0.1), 0.0, 0.12 * sw(t, 1, 0.60))
    return rot, {"Prosoma": (0.0, 0.0, 0.03 * sw(t, 2))}


def eurypterus_idle(t):
    rot = {"Telson1": (0.05 * sw(t), 0.0, 0.0), "Telson2": (0.06 * sw(t, 1, 0.1), 0.0, 0.0)}
    for sx, side in SIDES_LR:
        rot["Paddle1." + side] = (0.0, 0.0, sx * 0.12 * sw(t, 1, 0.0))
        rot["Paddle2." + side] = (0.0, 0.0, sx * 0.10 * sw(t, 1, 0.1))
        rot["Chel." + side] = (0.0, 0.0, sx * 0.08 * sw(t, 2, 0.25))
    return rot, {"Prosoma": (0.0, 0.0, 0.02 * sw(t))}


@register
def make_eurypterus():
    s = Spec("eurypterus", "Eurypterus",
             [("Eury_Shell", (0.30, 0.24, 0.10, 1.0), 0.6),
              ("Eury_Belly", (0.55, 0.45, 0.25, 1.0), 0.8),
              ("Eury_Eye", (0.02, 0.02, 0.02, 1.0), 0.2)],
             eurypterus_walk, eurypterus_idle, web=dict(period="Silurian", id=10, y=0.5))
    zc = 0.55
    fwd = [2.0, 1.7, 1.0, 0.3, -0.2, -0.9, -1.6, -2.3, -3.0, -3.7, -4.3]
    rx = [0.30, 0.80, 1.05, 1.00, 0.95, 0.85, 0.70, 0.50, 0.36, 0.30, 0.26]
    rz = [0.10, 0.28, 0.36, 0.34, 0.30, 0.28, 0.25, 0.20, 0.17, 0.15, 0.13]
    s.chain("body", ["Prosoma", "Meso1", "Meso2", "Meta"], [P(0, f, zc) for f in fwd], list(zip(rx, rz)),
            parent="Root", cuts=[3, 5, 7], belly=True, belly_z=-0.15)
    # Gai đuôi (telson) dẹt, 2 xương
    s.chain("telson", ["Telson1", "Telson2"], [P(0, -4.2, zc - 0.02), P(0, -5.2, zc - 0.05), P(0, -6.3, zc - 0.10)],
            [(0.22, 0.09), (0.13, 0.06), (0.015, 0.03)], parent="Meta", cuts=[1], belly=True)
    f0 = [1.55, 1.15, 0.75, 0.35]
    spl = [0.55, 0.25, -0.10, -0.45]
    for sx, side in SIDES_LR:
        for i in range(4):                                 # 4 chân bò: đùi ra ngoài, cẳng đạp xuống đất
            s.chain("leg%d%s" % (i + 1, side), ["Leg%dA.%s" % (i + 1, side), "Leg%dB.%s" % (i + 1, side)],
                    [P(sx * 0.70, f0[i], 0.42), P(sx * 1.45, f0[i] + spl[i] * 0.4, 0.55),
                     P(sx * 1.95, f0[i] + spl[i], 0.05)],
                    [(0.10, 0.10), (0.07, 0.07), (0.04, 0.04)], parent="Prosoma", cuts=[1], sides=6)
        # Đôi mái chèo bơi: dẹt (rz mỏng), rộng bản theo trục Y
        s.chain("paddle" + side, ["Paddle1." + side, "Paddle2." + side],
                [P(sx * 0.80, 0.0, 0.35), P(sx * 1.55, -0.40, 0.30), P(sx * 2.35, -1.00, 0.25)],
                [(0.22, 0.06), (0.45, 0.05), (0.33, 0.04)], parent="Prosoma", cuts=[1], side=(0.0, 1.0, 0.0), sides=6)
        s.chain("chel" + side, ["Chel." + side], [P(sx * 0.20, 1.9, 0.32), P(sx * 0.30, 2.45, 0.22)],
                [(0.11, 0.11), (0.05, 0.05)], parent="Prosoma", sides=5)
        bulb(s, "eye" + side, "Prosoma", P(sx * 0.38, 1.25, 0.88), (0.0, 0.0, 1.0), 0.15)
    return s


# ----------------------------------------------------------------------------------------
# 5. MEGANEURA — Carboniferous. Chuồn chuồn khổng lồ: 4 cánh vỗ quanh trục Y, bụng dài, 6 chân
# ----------------------------------------------------------------------------------------
FLAP_N = 6                                                 # số nhịp vỗ trong một clip


def meganeura_fly(t):
    a = FLAP_N * t
    rot, loc = {}, {}
    for sx, side in SIDES_LR:
        # Cánh trước & sau vỗ lệch pha; nửa ngoài của cánh trễ thêm => cánh "uốn" thay vì cứng đơ
        rot["WingF1." + side] = (0.0, -sx * 0.60 * sw(a), 0.0)
        rot["WingF2." + side] = (0.0, -sx * 0.30 * sw(a, 1, 0.12), 0.0)
        rot["WingH1." + side] = (0.0, -sx * 0.60 * sw(a, 1, 0.30), 0.0)
        rot["WingH2." + side] = (0.0, -sx * 0.30 * sw(a, 1, 0.42), 0.0)
        for i in range(3):
            rot["Leg%dA.%s" % (i + 1, side)] = (0.12 * sw(a, 1, 0.2 + 0.1 * i), 0.0, sx * 0.05 * sw(t, 1, 0.1 * i))
            rot["Leg%dB.%s" % (i + 1, side)] = (0.15 * sw(a, 1, 0.35 + 0.1 * i), 0.0, 0.0)
    rot["Head"] = (0.04 * sw(a, 1, 0.3), 0.0, 0.0)
    rot["Thorax"] = (0.05 * sw(a, 1, 0.25), 0.0, 0.0)
    for i in range(4):
        rot["Abd%d" % (i + 1)] = (0.06 * sw(a, 1, 0.45 + 0.08 * i), 0.0, 0.05 * sw(t, 1, 0.12 * i))
    loc["Thorax"] = (0.0, 0.0, 0.10 * sw(a, 1, 0.5))
    return rot, loc


def meganeura_hover(t):
    a = FLAP_N * t
    rot, loc = {}, {}
    for sx, side in SIDES_LR:
        rot["WingF1." + side] = (0.0, -sx * (0.30 + 0.30 * sw(a)) + sx * 0.05, 0.0)
        rot["WingF2." + side] = (0.0, -sx * 0.14 * sw(a, 1, 0.12), 0.0)
        rot["WingH1." + side] = (0.0, -sx * (0.30 + 0.30 * sw(a, 1, 0.30)) + sx * 0.05, 0.0)
        rot["WingH2." + side] = (0.0, -sx * 0.14 * sw(a, 1, 0.42), 0.0)
        for i in range(3):
            rot["Leg%dA.%s" % (i + 1, side)] = (0.04 * sw(t, 1, 0.1 * i), 0.0, 0.0)
    for i in range(4):
        rot["Abd%d" % (i + 1)] = (0.03 * sw(t, 1, 0.1 * i), 0.0, 0.03 * sw(t, 1, 0.12 * i))
    loc["Thorax"] = (0.0, 0.0, 0.06 * sw(a, 1, 0.5))
    return rot, loc


@register
def make_meganeura():
    s = Spec("meganeura", "Meganeura",
             [("Megan_Body", (0.10, 0.20, 0.08, 1.0), 0.5),
              ("Megan_Belly", (0.45, 0.40, 0.15, 1.0), 0.6),
              ("Megan_Eye", (0.55, 0.10, 0.05, 1.0), 0.2),
              ("Megan_Wing", (0.55, 0.60, 0.50, 1.0), 0.3)],
             meganeura_fly, meganeura_hover, walk_len=48, idle_len=72,
             web=dict(period="Carboniferous", id=11, y=2.5))
    # Thân: đầu - ngực - 4 đốt bụng, toàn bộ nằm ngang ở độ cao z≈0.9
    s.chain("thorax", ["Thorax"], [P(0, 1.25, 0.90), P(0, 0.6, 0.95), P(0, 0.0, 0.90), P(0, -0.4, 0.85)],
            [(0.20, 0.20), (0.38, 0.40), (0.36, 0.38), (0.20, 0.20)], parent="Root", sides=8, belly=True)
    s.chain("head", ["Head"], [P(0, 1.95, 0.90), P(0, 1.70, 0.90), P(0, 1.40, 0.90), P(0, 1.0, 0.90)],
            [(0.10, 0.10), (0.28, 0.28), (0.27, 0.27), (0.22, 0.22)], parent="Thorax", sides=8)
    s.chain("abdomen", ["Abd1", "Abd2", "Abd3", "Abd4"],
            [P(0, -0.3, 0.85), P(0, -1.2, 0.80), P(0, -2.2, 0.74), P(0, -3.2, 0.68), P(0, -4.4, 0.60)],
            [(0.18, 0.17), (0.14, 0.13), (0.115, 0.11), (0.10, 0.095), (0.05, 0.05)],
            parent="Thorax", sides=6, belly=True)
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.26, 1.65, 0.98), (sx, 0.0, 0.0), 0.26, sides=8)
        # Cánh: tấm dẹt dài ~3, mỏng (rz 0.02), bản rộng theo Y (side=(0,1,0)); 2 xương: gốc + ngọn
        for tag, f, zw, ch in (("F", 0.55, 1.12, (0.28, 0.40, 0.36, 0.12)), ("H", -0.05, 1.04, (0.32, 0.46, 0.40, 0.14))):
            sw_ = 0.35 if tag == "F" else 0.55               # độ xuôi ra sau của cánh
            s.chain("wing%s%s" % (tag, side), ["Wing%s1.%s" % (tag, side), "Wing%s2.%s" % (tag, side)],
                    [P(sx * 0.25, f, zw), P(sx * 1.10, f - 0.3 * sw_, zw + 0.03),
                     P(sx * 2.10, f - 0.8 * sw_, zw + 0.03), P(sx * 3.10, f - 1.4 * sw_, zw)],
                    [(ch[0], 0.03), (ch[1], 0.025), (ch[2], 0.02), (ch[3], 0.012)],
                    parent="Thorax", parents=["Thorax", "Wing%s1.%s" % (tag, side)], cuts=[2],
                    side=(0.0, 1.0, 0.0), sides=6, mat=3)
        # 3 đôi chân mảnh buông thõng
        for i, f in enumerate((0.8, 0.4, 0.0)):
            s.chain("leg%d%s" % (i + 1, side), ["Leg%dA.%s" % (i + 1, side), "Leg%dB.%s" % (i + 1, side)],
                    [P(sx * 0.15, f, 0.78), P(sx * 0.50, f + 0.10, 0.45), P(sx * 0.62, f + 0.30, 0.08)],
                    [(0.05, 0.05), (0.035, 0.035), (0.02, 0.02)], parent="Thorax", cuts=[1], sides=5)
    return s


# ----------------------------------------------------------------------------------------
# Nhóm xương sống (4 con VIP). Hai hàm hỗ trợ dùng chung:
#   vfin(...)  : vây/buồm DỰNG ĐỨNG (mỏng theo X), gắn theo xương của một chuỗi khác (host)
#   wave(...)  : sóng uốn ngang chạy dọc cột sống, càng về đuôi biên độ càng lớn
# ----------------------------------------------------------------------------------------
def vfin(s, key, host, rings, thick, sides=6, mat=0):
    """rings = [(fwd, z_đáy, z_đỉnh)]: mỗi vòng là một lát cắt đứng cao (đỉnh-đáy), dày 2*thick."""
    pts = [P(0.0, f, (b + t) / 2.0) for f, b, t in rings]
    rad = [((t - b) / 2.0, thick) for f, b, t in rings]            # rx = nửa chiều cao (side = trục Z)
    first = s_host_bone(s, host)
    s.chain(key, [first], pts, rad, side=(0.0, 0.0, 1.0), host=host, hidden=True, sides=sides, mat=mat)


def s_host_bone(s, host):
    for c in s.chains:
        if c["key"] == host:
            return c["bones"][0]
    raise KeyError(host)


def wave(names, amps, t, cycles=1.0, lag=0.7, phase=0.0):
    """Sóng uốn ngang (xoay quanh Z): xương thứ i có biên độ amps[i] và trễ pha lag*i (radian)."""
    return dict((n, (0.0, 0.0, a * math.sin(TAU * (cycles * t - phase) - lag * i)))
                for i, (n, a) in enumerate(zip(names, amps)))


# ----------------------------------------------------------------------------------------
# 6. MOSASAURUS (VIP, Cretaceous id 99) — thằn lằn biển: thân dài, 4 chân chèo, đuôi có vây dọc
# ----------------------------------------------------------------------------------------
MOSA_SPINE = ["Neck", "Body1", "Body2", "Tail1", "Tail2", "Tail3", "Tail4"]
MOSA_AMP = [0.03, 0.05, 0.07, 0.10, 0.14, 0.18, 0.22]


def mosasaurus_walk(t):
    rot = wave(MOSA_SPINE, MOSA_AMP, t, 1.0, 0.75)
    rot["Head"] = (0.0, 0.0, -0.05 * math.sin(TAU * t - 0.2))      # đầu ngược pha nhẹ => nhìn thẳng về trước
    rot["Jaw"] = (0.03 + 0.03 * sw(t, 2), 0.0, 0.0)
    for sx, side in SIDES_LR:                                      # chân chèo: vỗ lên-xuống + xoay lái
        rot["FlipF1." + side] = (0.0, -sx * 0.38 * sw(t, 2, 0.0), sx * 0.12 * sw(t, 2, 0.25))
        rot["FlipF2." + side] = (0.0, -sx * 0.25 * sw(t, 2, 0.12), 0.0)
        rot["FlipH1." + side] = (0.0, -sx * 0.22 * sw(t, 2, 0.35), sx * 0.08 * sw(t, 2, 0.6))
        rot["FlipH2." + side] = (0.0, -sx * 0.15 * sw(t, 2, 0.47), 0.0)
    return rot, {}


def mosasaurus_idle(t):
    rot = wave(MOSA_SPINE, [a * 0.35 for a in MOSA_AMP], t, 1.0, 0.8)
    rot["Jaw"] = (0.14 * max(0.0, sw(t, 1, 0.1)) ** 2, 0.0, 0.0)  # thỉnh thoảng há miệng
    for sx, side in SIDES_LR:
        rot["FlipF1." + side] = (0.0, -sx * 0.14 * sw(t, 1, 0.0), 0.0)
        rot["FlipH1." + side] = (0.0, -sx * 0.10 * sw(t, 1, 0.3), 0.0)
    return rot, {}


@register
def make_mosasaurus():
    s = Spec("mosasaurus", "Mosasaurus",
             [("Mosa_Skin", (0.06, 0.12, 0.15, 1.0), 0.5),
              ("Mosa_Belly", (0.45, 0.46, 0.40, 1.0), 0.6),
              ("Mosa_Eye", (0.85, 0.70, 0.10, 1.0), 0.3)],
             mosasaurus_walk, mosasaurus_idle, web=dict(period="Cretaceous", id=99, y=1.5))
    fwd = [3.6, 2.2, 0.6, -1.0, -2.6, -4.0, -5.4, -6.6]
    z = [1.50, 1.50, 1.45, 1.40, 1.35, 1.20, 1.00, 0.80]
    rad = [(0.38, 0.40), (0.52, 0.58), (0.62, 0.66), (0.58, 0.62), (0.45, 0.50), (0.32, 0.36), (0.20, 0.24), (0.08, 0.12)]
    # Cột sống: 7 xương nối tiếp (mỗi xương là con của xương trước => sóng truyền từ đầu về đuôi)
    s.chain("spine", MOSA_SPINE, [P(0, f, zz) for f, zz in zip(fwd, z)], rad, parent="Root",
            cuts=[1, 2, 3, 4, 5, 6], belly=True, belly_z=-0.25)
    # Đầu dài kiểu cá sấu; hàm trên cố định vào Head
    s.chain("head", ["Head"], [P(0, 3.6, 1.50), P(0, 4.4, 1.52), P(0, 5.3, 1.45), P(0, 6.2, 1.38)],
            [(0.36, 0.38), (0.30, 0.28), (0.20, 0.16), (0.12, 0.10)], parent="Neck", belly=True)
    # Hàm dưới: các điểm liệt kê từ KHỚP HÀM ra mũi (đầu xương = trục xoay = khớp)
    s.chain("jaw", ["Jaw"], [P(0, 4.0, 1.28), P(0, 4.6, 1.22), P(0, 5.4, 1.20), P(0, 6.0, 1.22)],
            [(0.22, 0.10), (0.20, 0.09), (0.14, 0.07), (0.08, 0.05)], parent="Head", mat=1, sides=6)
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.27, 4.55, 1.63), (sx, 0.0, 0.0), 0.10, mat=2)
    # Đuôi: vây đứng (hypocercal — thùy dưới lớn), gắn theo xương cột sống
    vfin(s, "fluke", "spine",
         [(-5.2, 0.75, 1.10), (-6.0, 0.10, 1.45), (-6.8, -0.05, 1.00), (-7.5, 0.30, 0.70)], 0.06)
    # 4 chân chèo dẹt: 2 xương mỗi chân
    for sx, side in SIDES_LR:
        for tag, f, par in (("F", 2.0, "Body1"), ("H", -1.0, "Body2")):
            s.chain("flip%s%s" % (tag, side), ["Flip%s1.%s" % (tag, side), "Flip%s2.%s" % (tag, side)],
                    [P(sx * 0.50, f, 1.10), P(sx * 1.20, f - 0.4, 0.80), P(sx * 1.90, f - 0.9, 0.60)],
                    [(0.35 if tag == "F" else 0.26, 0.07), (0.40 if tag == "F" else 0.30, 0.05), (0.15, 0.03)],
                    parent=par, cuts=[1], side=(0.0, 1.0, 0.0), sides=6)
    return s


# ----------------------------------------------------------------------------------------
# 7. SPINOSAURUS (VIP, Cretaceous id 100) — thú dữ hai chân, mõm cá sấu, buồm lưng cao
# ----------------------------------------------------------------------------------------
SPINO_GAIT = {"L": 0.0, "R": 0.5}


def spinosaurus_walk(t):
    rot = {}
    for side in "LR":
        a = TAU * (t - SPINO_GAIT[side])
        thigh = 0.42 * math.sin(a)                                  # + = chân đá ra sau (pha chống đỡ)
        shin = 0.75 * max(0.0, -math.cos(a))                        # gập gối khi chân vung ra trước
        rot["Thigh." + side] = (thigh, 0.0, 0.0)
        rot["Shin." + side] = (shin, 0.0, 0.0)
        rot["Foot." + side] = (-(thigh + shin), 0.0, 0.0)           # bù trừ: bàn chân luôn phẳng
        rot["Arm1." + side] = (0.10 * math.sin(a + 0.6), 0.0, 0.0)
        rot["Arm2." + side] = (0.12 * max(0.0, math.sin(a + 0.6)), 0.0, 0.0)
    rot["Hips"] = (0.0, 0.03 * sw(t), 0.05 * sw(t, 1, 0.25))        # lắc hông nhẹ khi dồn trọng lượng
    rot["Chest"] = (0.0, -0.02 * sw(t), -0.06 * sw(t, 1, 0.25))
    rot["Neck1"] = (0.03 * sw(t, 2, 0.1), 0.0, -0.04 * sw(t, 1, 0.3))
    rot["Neck2"] = (0.04 * sw(t, 2, 0.2), 0.0, -0.03 * sw(t, 1, 0.35))
    rot["Head"] = (-0.04 * sw(t, 2, 0.2), 0.0, 0.0)
    rot["Jaw"] = (0.04, 0.0, 0.0)
    for i in range(4):
        rot["Tail%d" % (i + 1)] = (0.02 * sw(t, 2, 0.1 * i), 0.0, (0.05 + 0.04 * i) * sw(t, 1, 0.3 + 0.12 * i))
    return rot, {"Hips": (0.0, 0.0, 0.13 * abs(math.cos(TAU * t)) - 0.06)}


def spinosaurus_idle(t):
    rot = {"Chest": (0.012 * sw(t), 0.0, 0.0), "Neck1": (0.02 * sw(t, 1, 0.1), 0.0, 0.02 * sw(t, 1, 0.3)),
           "Neck2": (0.02 * sw(t, 1, 0.2), 0.0, 0.02 * sw(t, 1, 0.4)),
           "Jaw": (0.22 * max(0.0, sw(t, 1, 0.0)) ** 3, 0.0, 0.0),
           "Head": (-0.05 * max(0.0, sw(t, 1, 0.0)) ** 3, 0.0, 0.0)}
    for i in range(4):
        rot["Tail%d" % (i + 1)] = (0.0, 0.0, (0.03 + 0.02 * i) * sw(t, 1, 0.2 + 0.1 * i))
    for side in "LR":
        rot["Arm1." + side] = (0.06 * sw(t, 1, 0.3), 0.0, 0.0)
    return rot, {"Hips": (0.0, 0.0, 0.04 * sw(t))}


@register
def make_spinosaurus():
    s = Spec("spinosaurus", "Spinosaurus",
             [("Spino_Skin", (0.20, 0.14, 0.07, 1.0), 0.8),
              ("Spino_Belly", (0.55, 0.45, 0.28, 1.0), 0.8),
              ("Spino_Eye", (0.02, 0.02, 0.02, 1.0), 0.3),
              ("Spino_Sail", (0.55, 0.12, 0.06, 1.0), 0.6)],
             spinosaurus_walk, spinosaurus_idle, web=dict(period="Cretaceous", id=100, y=0))
    # Thân nằm ngang trên 2 chân (hông ở fwd≈0)
    tf = [4.2, 2.8, 1.0, -0.6, -2.0]
    tz = [4.90, 5.00, 4.80, 4.60, 4.40]
    tr = [(0.60, 0.80), (0.85, 1.05), (0.95, 1.10), (0.80, 0.95), (0.55, 0.70)]
    s.chain("torso", ["Hips", "Chest"], [P(0, f, z) for f, z in zip(tf, tz)], tr, parent="Root",
            belly=True, cuts=[2])
    s.chain("neck", ["Neck1", "Neck2"], [P(0, 4.0, 5.0), P(0, 5.0, 5.55), P(0, 5.9, 5.95), P(0, 6.5, 5.9)],
            [(0.55, 0.60), (0.45, 0.50), (0.36, 0.40), (0.36, 0.40)], parent="Chest", belly=True)
    # Mõm dài hẹp như cá sấu
    s.chain("head", ["Head"], [P(0, 6.4, 5.75), P(0, 7.2, 5.70), P(0, 8.0, 5.55), P(0, 8.8, 5.45), P(0, 9.1, 5.43)],
            [(0.42, 0.42), (0.32, 0.30), (0.26, 0.20), (0.20, 0.15), (0.08, 0.07)], parent="Neck2", belly=True)
    s.chain("jaw", ["Jaw"], [P(0, 6.7, 5.40), P(0, 7.5, 5.30), P(0, 8.3, 5.25), P(0, 8.9, 5.30)],
            [(0.22, 0.10), (0.20, 0.10), (0.16, 0.08), (0.10, 0.05)], parent="Head", mat=1, sides=6)
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.31, 6.95, 5.88), (sx, 0.0, 0.0), 0.11, mat=2)
    # Buồm lưng: các lát cắt đứng, đáy chìm vào lưng, đỉnh tạo đường cong của buồm
    back = {3.4: 5.55, 2.4: 5.95, 1.4: 5.95, 0.4: 5.70, -0.6: 5.50, -1.5: 5.20}
    top = {3.4: 5.9, 2.4: 7.6, 1.4: 8.5, 0.4: 8.1, -0.6: 6.7, -1.5: 5.5}
    vfin(s, "sail", "torso", [(f, back[f] - 0.35, top[f]) for f in sorted(back, reverse=True)], 0.07, mat=3)
    # Đuôi
    s.chain("tail", ["Tail1", "Tail2", "Tail3", "Tail4"],
            [P(0, -2.0, 4.40), P(0, -3.7, 4.20), P(0, -5.4, 3.90), P(0, -7.2, 3.50), P(0, -9.5, 3.00)],
            [(0.55, 0.68), (0.45, 0.55), (0.34, 0.42), (0.22, 0.28), (0.05, 0.07)], parent="Hips", belly=True)
    for sx, side in SIDES_LR:
        x = 0.75 * sx
        # Chân: hông -> gối (ra trước) -> mắt cá (ra sau) -> gót -> mũi chân; 3 xương, ranh giới tại gối & mắt cá
        s.chain("leg" + side, ["Thigh." + side, "Shin." + side, "Foot." + side],
                [P(x, 0.0, 4.0), P(x, 1.3, 2.3), P(x, 0.1, 0.9), P(x, 0.25, 0.28), P(x, 1.4, 0.20)],
                [(0.55, 0.60), (0.40, 0.42), (0.26, 0.28), (0.24, 0.20), (0.20, 0.18)],
                parent="Root", cuts=[1, 2])
        # Tay ngắn, vuốt lớn
        s.chain("arm" + side, ["Arm1." + side, "Arm2." + side],
                [P(sx * 0.62, 3.5, 4.25), P(sx * 1.00, 4.2, 3.45), P(sx * 1.00, 4.8, 3.05)],
                [(0.20, 0.20), (0.13, 0.13), (0.07, 0.07)], parent="Chest", cuts=[1], sides=6)
    return s


# ----------------------------------------------------------------------------------------
# 8. MEGALODON (VIP, Neogene id 101) — cá mập khổng lồ: tô màu bụng, 2 thùy đuôi, các vây
# ----------------------------------------------------------------------------------------
MEGA_SPINE = ["Body1", "Body2", "Body3", "Tail1", "Tail2"]
MEGA_AMP = [0.03, 0.06, 0.10, 0.17, 0.25]


def megalodon_walk(t):
    rot = wave(MEGA_SPINE, MEGA_AMP, t, 1.0, 0.85)
    rot["Jaw"] = (0.02, 0.0, 0.0)
    for sx, side in SIDES_LR:
        rot["Pec1." + side] = (0.0, -sx * 0.10 * sw(t, 1, 0.2), sx * 0.04 * sw(t, 1, 0.5))
        rot["Pec2." + side] = (0.0, -sx * 0.14 * sw(t, 1, 0.3), 0.0)
        rot["Pelv." + side] = (0.0, -sx * 0.08 * sw(t, 1, 0.4), 0.0)
    return rot, {}


def megalodon_idle(t):
    rot = wave(MEGA_SPINE, [a * 0.30 for a in MEGA_AMP], t, 1.0, 0.9)
    rot["Jaw"] = (0.20 * max(0.0, sw(t, 1, 0.1)) ** 2, 0.0, 0.0)    # há miệng định kỳ
    for sx, side in SIDES_LR:
        rot["Pec1." + side] = (0.0, -sx * 0.08 * sw(t, 1, 0.2), 0.0)
    return rot, {}


@register
def make_megalodon():
    s = Spec("megalodon", "Megalodon",
             [("Mega_Skin", (0.08, 0.13, 0.17, 1.0), 0.45),
              ("Mega_Belly", (0.72, 0.74, 0.70, 1.0), 0.55),
              ("Mega_Eye", (0.01, 0.01, 0.01, 1.0), 0.2)],
             megalodon_walk, megalodon_idle, web=dict(period="Neogene", id=101, y=1.5))
    zc = 2.0
    fwd = [5.0, 4.4, 3.2, 1.6, 0.0, -1.6, -3.1, -4.2, -5.0]
    rad = [(0.22, 0.20), (0.60, 0.50), (0.95, 0.85), (1.10, 1.05), (0.95, 0.95),
           (0.65, 0.65), (0.38, 0.40), (0.22, 0.28), (0.14, 0.22)]
    # belly_z nhỏ (-0.12): mặt nghiêng xuống dưới ~7° đã là màu bụng => đường phân chia cao hơn ở hông
    s.chain("spine", MEGA_SPINE, [P(0, f, zc) for f in fwd], rad, parent="Root",
            cuts=[2, 4, 6, 7], belly=True, belly_z=-0.12)
    s.chain("jaw", ["Jaw"], [P(0, 3.4, 1.38), P(0, 4.0, 1.40), P(0, 4.5, 1.47)],
            [(0.45, 0.10), (0.40, 0.12), (0.15, 0.06)], parent="Body1", mat=1, sides=6)
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Body1", P(sx * 0.52, 4.25, 2.18), (sx, 0.0, 0.0), 0.12, mat=2)
        s.chain("pec" + side, ["Pec1." + side, "Pec2." + side],
                [P(sx * 0.9, 2.9, 1.55), P(sx * 2.0, 2.0, 1.20), P(sx * 3.0, 0.9, 0.90)],
                [(0.55, 0.07), (0.45, 0.05), (0.12, 0.03)], parent="Body2", cuts=[1], side=(0.0, 1.0, 0.0), sides=6)
        s.chain("pelv" + side, ["Pelv." + side],
                [P(sx * 0.5, -0.8, 1.25), P(sx * 1.0, -1.4, 1.00), P(sx * 1.4, -1.9, 0.85)],
                [(0.28, 0.05), (0.22, 0.04), (0.07, 0.03)], parent="Body3", side=(0.0, 1.0, 0.0), sides=6)
    # Vây lưng lớn + vây lưng 2 + vây hậu môn: lát cắt đứng, gắn theo cột sống
    vfin(s, "dorsal", "spine", [(2.6, 2.90, 3.05), (1.9, 2.95, 4.30), (1.2, 2.95, 5.00), (0.5, 2.90, 3.90), (0.2, 2.85, 3.05)], 0.07)
    vfin(s, "dorsal2", "spine", [(-2.2, 2.45, 2.55), (-2.7, 2.40, 3.10), (-3.2, 2.35, 2.45)], 0.05)
    vfin(s, "anal", "spine", [(-2.3, 1.45, 1.70), (-2.8, 0.95, 1.70), (-3.3, 1.40, 1.65)], 0.05)
    # Đuôi 2 thùy (thùy trên dài hơn): dẹt theo X, bản rộng nằm trong mặt phẳng Y-Z
    ups = [P(0, -4.6, 2.0), P(0, -5.6, 2.9), P(0, -6.7, 4.0)]
    dns = [P(0, -4.6, 1.9), P(0, -5.4, 1.2), P(0, -6.1, 0.45)]
    s.chain("caudalU", ["Tail2"], ups, [(0.07, 0.45), (0.06, 0.40), (0.04, 0.12)], host="spine", hidden=True, sides=6)
    s.chain("caudalD", ["Tail2"], dns, [(0.07, 0.30), (0.06, 0.25), (0.04, 0.08)], host="spine", hidden=True, sides=6)
    return s


# ----------------------------------------------------------------------------------------
# 9. SMILODON (VIP, Quaternary id 103) — mèo răng kiếm: vai vạm vỡ, chân 3 xương, nanh dài
# ----------------------------------------------------------------------------------------
SMILO_GAIT = {("Hind", "L"): 0.00, ("Front", "L"): 0.25, ("Hind", "R"): 0.50, ("Front", "R"): 0.75}


def smilodon_walk(t):
    rot = {}
    for side in "LR":
        for end in ("Hind", "Front"):
            a = TAU * (t - SMILO_GAIT[(end, side)])
            up = (0.46 if end == "Front" else 0.40) * math.sin(a)
            lo = (0.80 if end == "Front" else 0.45) * max(0.0, -math.cos(a))
            rot["%sLeg1.%s" % (end, side)] = (up, 0.0, 0.0)
            rot["%sLeg2.%s" % (end, side)] = (lo, 0.0, 0.0)
            rot["%sPaw.%s" % (end, side)] = (-(up + lo) + 0.25 * lo, 0.0, 0.0)   # giữ chân phẳng; nhấc mũi chút khi vung
    rot["Hips"] = (0.02 * sw(t, 2, 0.1), 0.0, 0.05 * sw(t))
    rot["Chest"] = (0.02 * sw(t, 2, 0.35), 0.0, -0.06 * sw(t))
    rot["Neck"] = (0.03 * sw(t, 2, 0.2), 0.0, 0.03 * sw(t, 1, 0.5))
    rot["Head"] = (-0.03 * sw(t, 2, 0.2), 0.0, 0.0)
    rot["Tail1"] = (0.02 * sw(t, 2), 0.0, 0.18 * sw(t, 1, 0.3))
    rot["Tail2"] = (0.03 * sw(t, 2, 0.1), 0.0, 0.25 * sw(t, 1, 0.5))
    return rot, {"Hips": (0.0, 0.0, 0.05 * sw(t, 2, 0.1))}


def smilodon_idle(t):
    rot = {"Chest": (0.012 * sw(t), 0.0, 0.0), "Neck": (0.02 * sw(t, 1, 0.1), 0.0, 0.0),
           "Head": (0.02 * sw(t, 1, 0.25), 0.0, 0.03 * sw(t, 1, 0.5)),
           "Jaw": (0.06 + 0.10 * max(0.0, sw(t, 1, 0.3)) ** 3, 0.0, 0.0),
           "Tail1": (0.0, 0.0, 0.12 * sw(t, 1, 0.2)), "Tail2": (0.0, 0.0, 0.20 * sw(t, 1, 0.4))}
    return rot, {"Hips": (0.0, 0.0, 0.015 * sw(t))}


@register
def make_smilodon():
    s = Spec("smilodon", "Smilodon",
             [("Smilo_Fur", (0.42, 0.25, 0.10, 1.0), 0.9),
              ("Smilo_Belly", (0.72, 0.60, 0.40, 1.0), 0.9),
              ("Smilo_Fang", (0.90, 0.88, 0.75, 1.0), 0.4),
              ("Smilo_Eye", (0.70, 0.45, 0.05, 1.0), 0.3)],
             smilodon_walk, smilodon_idle, web=dict(period="Quaternary", id=103, y=0))
    # Thân ngắn, ngực sâu, lưng dốc xuống hông (chân trước dài hơn chân sau)
    tf = [1.0, 0.45, -0.15, -0.65, -1.0]
    tz = [1.28, 1.30, 1.15, 1.02, 0.96]
    tr = [(0.30, 0.40), (0.45, 0.58), (0.42, 0.52), (0.38, 0.46), (0.30, 0.36)]
    s.chain("torso", ["Hips", "Chest"], [P(0, f, z) for f, z in zip(tf, tz)], tr, parent="Root", belly=True, cuts=[2])
    s.chain("neck", ["Neck"], [P(0, 0.85, 1.30), P(0, 1.40, 1.45), P(0, 1.75, 1.45)],
            [(0.36, 0.42), (0.34, 0.38), (0.28, 0.34)], parent="Chest", belly=True)
    s.chain("head", ["Head"], [P(0, 1.65, 1.45), P(0, 2.00, 1.44), P(0, 2.30, 1.32), P(0, 2.48, 1.28)],
            [(0.28, 0.28), (0.25, 0.24), (0.19, 0.16), (0.13, 0.11)], parent="Neck", belly=True)
    s.chain("jaw", ["Jaw"], [P(0, 1.80, 1.17), P(0, 2.15, 1.16), P(0, 2.38, 1.18)],
            [(0.14, 0.06), (0.13, 0.06), (0.08, 0.04)], parent="Head", mat=1, sides=6)
    s.chain("tail", ["Tail1", "Tail2"], [P(0, -1.0, 0.96), P(0, -1.35, 0.85), P(0, -1.75, 0.70)],
            [(0.14, 0.14), (0.10, 0.10), (0.05, 0.05)], parent="Hips", sides=6, belly=True)
    for sx, side in SIDES_LR:
        # Nanh kiếm dài: ống nhỏ nhọn dần chĩa xuống từ hàm trên (gắn 100% vào Head)
        s.chain("fang" + side, ["Head"], [P(sx * 0.11, 2.25, 1.24), P(sx * 0.11, 2.27, 0.98), P(sx * 0.11, 2.22, 0.70)],
                [(0.055, 0.055), (0.038, 0.038), (0.006, 0.006)], mat=2, sides=5, hidden=True)
        # Tai tròn nhỏ & mắt
        bulb(s, "ear" + side, "Head", P(sx * 0.17, 1.72, 1.68), (0.0, 0.0, 1.0), 0.10, mat=0)
        bulb(s, "eye" + side, "Head", P(sx * 0.20, 2.06, 1.52), (sx, 0.0, 0.0), 0.055, mat=3)
        x = 0.32 * sx
        # Chân trước: vai -> khuỷu (ra sau) -> cổ tay -> bàn chân phẳng
        s.chain("front" + side, ["FrontLeg1." + side, "FrontLeg2." + side, "FrontPaw." + side],
                [P(x, 0.70, 1.05), P(x, 0.55, 0.55), P(x, 0.66, 0.16), P(x, 0.96, 0.05)],
                [(0.19, 0.22), (0.14, 0.16), (0.10, 0.11), (0.12, 0.08)], parent="Chest", cuts=[1, 2], sides=6)
        # Chân sau: háng -> gối (ra trước) -> khuỷu chân (ra sau) -> bàn chân
        s.chain("hind" + side, ["HindLeg1." + side, "HindLeg2." + side, "HindPaw." + side],
                [P(x, -0.72, 1.00), P(x, -0.35, 0.55), P(x, -0.88, 0.30), P(x, -0.52, 0.05)],
                [(0.22, 0.24), (0.14, 0.16), (0.09, 0.10), (0.12, 0.08)], parent="Hips", cuts=[1, 2], sides=6)
    return s


# =============================================================================
# F. PHẦN GỌI API BLENDER
#    Mọi dữ liệu (đỉnh, mặt, xương, trọng số, pose) đã tính xong ở trên bằng Python thuần;
#    ở đây chỉ chuyển chúng thành đối tượng Blender.
# =============================================================================
ALL_KEYS = ["brachiosaurus", "trilobite", "orthoceras", "eurypterus", "meganeura",
            "mosasaurus", "spinosaurus", "megalodon", "smilodon"]


def tag(idb):
    """Đánh dấu dữ liệu do script tạo ra để lần chạy sau chỉ xoá đúng những thứ này."""
    idb["evolife"] = 1


def purge():
    """Xoá mọi thứ do script này tạo ra ở lần chạy trước (không đụng dữ liệu của bạn)."""
    for coll in (bpy.data.objects, bpy.data.meshes, bpy.data.armatures, bpy.data.actions,
                 bpy.data.materials, bpy.data.collections):
        for item in list(coll):
            if item.get("evolife"):
                coll.remove(item)


def make_material(name, color, rough):
    m = bpy.data.materials.new(name)
    tag(m)
    try:
        m.use_nodes = True                      # Blender 5.x luôn bật node, đặt lại vẫn vô hại
    except Exception:
        pass
    if m.node_tree is not None:
        bsdf = m.node_tree.nodes.get("Principled BSDF")
        if bsdf is not None:
            bsdf.inputs["Base Color"].default_value = color
            bsdf.inputs["Roughness"].default_value = rough
    m.diffuse_color = color                     # "Viewport Display": để chế độ Solid cũng thấy đúng màu
    return m


def create_mesh_object(spec, col):
    md = spec.md
    me = bpy.data.meshes.new(spec.title)
    tag(me)
    me.from_pydata(md.verts, [], md.faces)      # đỉnh, cạnh (tự suy ra), mặt
    for name, color, rough in spec.materials:
        me.materials.append(make_material(name, color, rough))
    me.polygons.foreach_set("material_index", md.mat)
    me.update()
    ob = bpy.data.objects.new(spec.title, me)
    tag(ob)
    col.objects.link(ob)
    return ob


def create_armature(spec, col):
    arm = bpy.data.armatures.new(spec.title + "_Armature")
    tag(arm)
    arm.display_type = 'STICK'
    rig = bpy.data.objects.new(spec.title + "_Armature", arm)
    tag(rig)
    col.objects.link(rig)
    rig.show_in_front = True

    for o in list(bpy.context.selected_objects):
        o.select_set(False)
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')        # chỉ trong Edit Mode mới tạo/di chuyển được xương
    ebs = {}
    for name, head, tail, parent in spec.bones:
        b = arm.edit_bones.new(name)
        b.head = head
        b.tail = tail
        ebs[name] = b
    for name, head, tail, parent in spec.bones:  # gắn cha sau khi mọi xương đã tồn tại
        if parent:
            ebs[name].parent = ebs[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    return rig


def bind(ob, rig, spec):
    """Skin: mỗi đỉnh thuộc 1–2 xương theo chain_weights(). Tên nhóm đỉnh = tên xương."""
    for name, head, tail, parent in spec.bones:
        ob.vertex_groups.new(name=name)
    for bone, wmap in spec.md.weights.items():
        vg = ob.vertex_groups[bone]
        for vi, w in wmap.items():
            vg.add([vi], w, 'REPLACE')
    ob.parent = rig
    mod = ob.modifiers.new(name="Armature", type='ARMATURE')
    mod.object = rig


def bake_action(rig, spec, name, length, pose_fn):
    """Chạy pose_fn cho từng frame 1..length rồi chèn keyframe (bake).
    pose_fn(t) trả về (rot, loc): vector xoay / dịch chuyển THEO TRỤC THẾ GIỚI cho từng xương;
    ở đây quy đổi sang trục cục bộ của xương (to_local) rồi mới ghi vào pose bone."""
    act = bpy.data.actions.new(name)
    tag(act)
    act.use_fake_user = True
    if act.name != name:
        print("[EvoLife] CẢNH BÁO: tên action bị đổi thành '%s' (đã có action trùng tên). "
              "Hãy chạy trong scene sạch (File > New) để clip có đúng tên '%s'." % (act.name, name))
    ad = rig.animation_data_create()
    ad.action = act
    pbs = rig.pose.bones
    for pb in pbs:
        pb.rotation_mode = 'QUATERNION'
    locb = spec.loc_bones()
    for frame in range(1, length + 1):          # frame cuối KHÔNG lặp frame đầu => vòng lặp liền mạch
        t = (frame - 1) / float(length)
        rot, loc = pose_fn(t)
        for pb in pbs:
            nm = pb.name
            pb.rotation_quaternion = rotvec_to_quat(to_local(spec.basis[nm], rot.get(nm, (0.0, 0.0, 0.0))))
            pb.keyframe_insert("rotation_quaternion", frame=frame)
            if nm in locb:
                pb.location = to_local(spec.basis[nm], loc.get(nm, (0.0, 0.0, 0.0)))
                pb.keyframe_insert("location", frame=frame)
    for pb in pbs:                               # trả pose về rest
        pb.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        pb.location = (0.0, 0.0, 0.0)
    return act


def push_to_nla(rig, acts):
    """Mỗi action vào 1 NLA track riêng để bộ xuất glTF xuất cả hai thành 2 clip."""
    ad = rig.animation_data
    ad.action = None
    for act in acts:
        track = ad.nla_tracks.new()
        track.name = act.name
        track.strips.new(act.name, 1, act)


def export_glb(spec, ob, rig):
    folder = EXPORT_DIR or (os.path.dirname(bpy.data.filepath) or os.path.expanduser("~"))
    os.makedirs(folder, exist_ok=True)
    path = os.path.join(folder, spec.key + ".glb")
    for o in list(bpy.context.selected_objects):
        o.select_set(False)
    ob.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_animations=True, export_animation_mode='ACTIONS')
    return path


def build_creature(key):
    spec = REGISTRY[key]().finalize()
    ctx = bpy.context
    col = bpy.data.collections.new(spec.title)
    tag(col)
    ctx.scene.collection.children.link(col)

    ob = create_mesh_object(spec, col)
    rig = create_armature(spec, col)
    bind(ob, rig, spec)

    sc = ctx.scene
    sc.render.fps = FPS
    sc.frame_start = 1
    sc.frame_end = spec.walk_len
    idle = bake_action(rig, spec, ACT_IDLE, spec.idle_len, spec.idle)
    walk = bake_action(rig, spec, ACT_WALK, spec.walk_len, spec.walk)
    try:
        push_to_nla(rig, [idle, walk])           # Walk nằm track trên => xem trong viewport là Walk
    except Exception as e:
        rig.animation_data.action = walk
        print("[EvoLife] Không đẩy được vào NLA (%s). Hãy Push Down thủ công trong "
              "Action Editor cho từng action." % e)
    sc.frame_set(1)

    for o in list(ctx.selected_objects):
        o.select_set(False)
    ob.select_set(True)
    rig.select_set(True)
    ctx.view_layer.objects.active = rig

    md = spec.md
    xs = [v[0] for v in md.verts]; ys = [v[1] for v in md.verts]; zs = [v[2] for v in md.verts]
    print("[EvoLife] %-14s %4d đỉnh, %4d tam giác, %2d xương | dài %.1f, rộng %.1f, cao %.1f" % (
        spec.title, len(md.verts), md.tri_count(), len(spec.bones),
        max(ys) - min(ys), max(xs) - min(xs), max(zs) - min(zs)))
    return spec, ob, rig


def web_snippet(specs):
    """Chuỗi JS để dán vào periodCreatureConfig trong GroundEnvironment.jsx."""
    by_period = {}
    for s in specs:
        w = s.web
        if w:
            by_period.setdefault(w["period"], []).append((w["id"], s, w))
    lines = []
    for period, items in by_period.items():
        lines.append("  %s: {" % period)
        for cid, s, w in items:
            lines.append("    %d: { // %s" % (cid, s.title))
            lines.append("      model: '/models/%s/%s.glb'," % (s.title, s.key))
            lines.append("      sound: null,")
            lines.append("      scale: 4,")
            lines.append("      position: [0, %s, 0]" % w.get("y", 0))
            lines.append("    },")
        lines.append("  },")
    return "\n".join(lines)


def main():
    if bpy is None:
        raise RuntimeError("Hãy chạy script này BÊN TRONG Blender (Scripting > Run Script).")
    ctx = bpy.context
    if ctx.object is not None and ctx.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')

    keys = list(ALL_KEYS) if BATCH_EXPORT_ALL else [CREATURE]
    for k in keys:
        if k not in REGISTRY:
            raise ValueError("CREATURE '%s' không tồn tại. Chọn một trong: %s" % (k, ", ".join(ALL_KEYS)))
    built, exported = [], []
    for key in keys:
        purge()                                   # mỗi lần chỉ giữ 1 con (con mới nhất) trong scene
        spec, ob, rig = build_creature(key)
        built.append(spec)
        if BATCH_EXPORT_ALL or EXPORT_GLB:
            try:
                exported.append(export_glb(spec, ob, rig))
                print("[EvoLife] Đã xuất:", exported[-1])
            except Exception as e:
                print("[EvoLife] Xuất tự động lỗi (%s). Dùng File > Export > glTF 2.0 thủ công." % e)
    print("\n[EvoLife] Cấu hình gợi ý cho periodCreatureConfig (GroundEnvironment.jsx):\n" + web_snippet(built))


if __name__ == "__main__":
    main()
