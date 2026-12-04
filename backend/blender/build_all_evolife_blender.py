# -*- coding: utf-8 -*-
"""
build_all_evolife_blender.py
============================
Chạy trực tiếp trong Blender 5.2 (headless) để dựng và xuất .glb có xương + animation
('Armature|WalkCycle' và 'Armature|Idle') cho TOÀN BỘ sinh vật của dự án EvoLife Explorer
(kế thừa 9 con gốc từ make_evolife_creatures.py + 73 sinh vật mới trên đủ 13 Kỷ Địa chất)
và xuất bổ sung đủ bộ 13 Thiên thể / Hành tinh chia khu Low-Poly (.glb).
"""

import os
import sys
import math
import bpy
import bmesh

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DOWNLOADS_DIR = r"C:\Users\noname\Downloads"
for p in (SCRIPT_DIR, DOWNLOADS_DIR):
    if p not in sys.path:
        sys.path.insert(0, p)

import make_evolife_creatures as base
from make_evolife_creatures import (
    Spec, P, TAU, SIDES_LR, sw, cw, bulb, vfin, wave,
    ACT_WALK, ACT_IDLE, FPS,
    purge, create_mesh_object, create_armature, bind, bake_action, push_to_nla
)

PROJECT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
CREATURES_OUT_DIR = os.path.join(PROJECT_ROOT, "frontend", "public", "models", "blender_creatures")
PLANETS_OUT_DIR = os.path.join(PROJECT_ROOT, "frontend", "public", "models", "planets")
os.makedirs(CREATURES_OUT_DIR, exist_ok=True)
os.makedirs(PLANETS_OUT_DIR, exist_ok=True)


# =============================================================================
# 1. CÁC HÀM CHUYỂN ĐỘNG DÙNG CHUNG (WALK / SWIM / FLY / SWAY)
# =============================================================================
QUAD_GAIT = {("Hind", "L"): 0.00, ("Front", "L"): 0.25, ("Hind", "R"): 0.50, ("Front", "R"): 0.75}


def make_quad_anims(swing=0.38, flex=0.55, bob=0.06, neck_cnt=1, tail_cnt=2, has_trunk=False, has_jaw=True):
    def walk_fn(t):
        rot = {}
        for side in "LR":
            for end in ("Hind", "Front"):
                a = TAU * (t - QUAD_GAIT[(end, side)])
                rot[f"{end}Leg1.{side}"] = (swing * math.sin(a), 0.0, 0.0)
                rot[f"{end}Leg2.{side}"] = (flex * max(0.0, -math.cos(a)), 0.0, 0.0)
        rot["Hips"] = (0.02 * sw(t, 2), 0.0, 0.04 * sw(t))
        rot["Chest"] = (0.02 * sw(t, 2, 0.2), 0.0, -0.04 * sw(t))
        for i in range(neck_cnt):
            rot[f"Neck{i+1}"] = (0.04 * sw(t, 2, 0.15 * i), 0.0, 0.03 * sw(t, 1, 0.2 * i))
        rot["Head"] = (-0.03 * sw(t, 2, 0.2), 0.0, 0.02 * sw(t))
        if has_jaw:
            rot["Jaw"] = (0.03 + 0.03 * max(0.0, sw(t, 1, 0.1)), 0.0, 0.0)
        if has_trunk:
            rot["Trunk1"] = (0.18 * sw(t, 1, 0.1), 0.0, 0.12 * sw(t, 1, 0.3))
            rot["Trunk2"] = (0.25 * sw(t, 1, 0.25), 0.0, 0.16 * sw(t, 1, 0.45))
        for i in range(tail_cnt):
            rot[f"Tail{i+1}"] = (0.02 * sw(t, 2, 0.1 * i), 0.0, (0.08 + 0.05 * i) * sw(t, 1, 0.2 * (i + 1)))
        return rot, {"Hips": (0.0, 0.0, bob * sw(t, 2))}

    def idle_fn(t):
        rot = {"Chest": (0.015 * sw(t), 0.0, 0.0)}
        for i in range(neck_cnt):
            rot[f"Neck{i+1}"] = (0.02 * sw(t, 1, 0.2 * i), 0.0, 0.025 * sw(t, 1, 0.4 * i))
        rot["Head"] = (0.025 * sw(t, 1, 0.2), 0.0, 0.04 * sw(t))
        if has_jaw:
            rot["Jaw"] = (0.14 * max(0.0, sw(t, 1, 0.2)) ** 3, 0.0, 0.0)
        if has_trunk:
            rot["Trunk1"] = (0.12 * sw(t), 0.0, 0.15 * sw(t, 1, 0.25))
            rot["Trunk2"] = (0.20 * sw(t, 1, 0.2), 0.0, 0.18 * sw(t, 1, 0.4))
        for i in range(tail_cnt):
            rot[f"Tail{i+1}"] = (0.0, 0.0, (0.06 + 0.04 * i) * sw(t, 1, 0.25 * (i + 1)))
        return rot, {"Hips": (0.0, 0.0, 0.02 * sw(t))}

    return walk_fn, idle_fn


def make_sprawl_anims(tail_cnt=3, has_jaw=True):
    def walk_fn(t):
        rot = {}
        for sx, side in SIDES_LR:
            for end, ph in (("Front", 0.0 if side == "L" else 0.5), ("Hind", 0.5 if side == "L" else 0.0)):
                a = TAU * (t - ph)
                lift = max(0.0, -math.cos(a))
                rot[f"{end}1.{side}"] = (0.0, -sx * 0.22 * lift, sx * 0.34 * math.sin(a))
                rot[f"{end}2.{side}"] = (0.28 * math.sin(a), -sx * 0.20 * lift, 0.0)
        rot["Hips"] = (0.0, 0.0, 0.10 * sw(t))
        rot["Chest"] = (0.0, 0.0, -0.10 * sw(t))
        rot["Head"] = (0.02 * sw(t, 2), 0.0, 0.06 * sw(t, 1, 0.15))
        if has_jaw:
            rot["Jaw"] = (0.04 + 0.04 * max(0.0, sw(t, 2)), 0.0, 0.0)
        for i in range(tail_cnt):
            rot[f"Tail{i+1}"] = (0.0, 0.0, (0.10 + 0.06 * i) * sw(t, 1, 0.2 * (i + 1)))
        return rot, {"Hips": (0.0, 0.0, 0.03 * sw(t, 2))}

    def idle_fn(t):
        rot = {"Chest": (0.015 * sw(t), 0.0, 0.0), "Head": (0.02 * sw(t), 0.0, 0.05 * sw(t, 1, 0.3))}
        if has_jaw:
            rot["Jaw"] = (0.16 * max(0.0, sw(t, 1, 0.15)) ** 3, 0.0, 0.0)
        for i in range(tail_cnt):
            rot[f"Tail{i+1}"] = (0.0, 0.0, (0.05 + 0.04 * i) * sw(t, 1, 0.25 * (i + 1)))
        return rot, {}

    return walk_fn, idle_fn


def make_biped_theropod_anims(tail_cnt=3, arm_flap=False):
    def walk_fn(t):
        rot = {}
        for side, ph in (("L", 0.0), ("R", 0.5)):
            sx = 1 if side == "L" else -1
            a = TAU * (t - ph)
            th = 0.44 * math.sin(a)
            sh = 0.72 * max(0.0, -math.cos(a))
            rot["Thigh." + side] = (th, 0.0, 0.0)
            rot["Shin." + side] = (sh, 0.0, 0.0)
            rot["Foot." + side] = (-(th + sh), 0.0, 0.0)
            if arm_flap:
                rot["Arm1." + side] = (0.0, -sx * 0.35 * sw(t, 2), 0.0)
            else:
                rot["Arm1." + side] = (0.14 * math.sin(a + 0.6), 0.0, 0.0)
        rot["Hips"] = (0.0, 0.03 * sw(t), 0.05 * sw(t, 1, 0.25))
        rot["Chest"] = (0.02 * sw(t, 2), 0.0, -0.05 * sw(t, 1, 0.25))
        rot["Neck1"] = (0.05 * sw(t, 2, 0.15), 0.0, 0.03 * sw(t))
        rot["Head"] = (-0.04 * sw(t, 2, 0.2), 0.0, 0.0)
        rot["Jaw"] = (0.04 + 0.04 * max(0.0, sw(t, 1, 0.2)), 0.0, 0.0)
        for i in range(tail_cnt):
            rot[f"Tail{i+1}"] = (0.02 * sw(t, 2, 0.1 * i), 0.0, (0.06 + 0.05 * i) * sw(t, 1, 0.25 + 0.12 * i))
        return rot, {"Hips": (0.0, 0.0, 0.10 * abs(math.cos(TAU * t)) - 0.04)}

    def idle_fn(t):
        rot = {
            "Chest": (0.015 * sw(t), 0.0, 0.0),
            "Neck1": (0.03 * sw(t, 1, 0.1), 0.0, 0.04 * sw(t, 1, 0.3)),
            "Head": (-0.03 * sw(t, 1, 0.2), 0.0, 0.05 * sw(t, 1, 0.35)),
            "Jaw": (0.20 * max(0.0, sw(t, 1, 0.1)) ** 3, 0.0, 0.0)
        }
        for i in range(tail_cnt):
            rot[f"Tail{i+1}"] = (0.0, 0.0, (0.04 + 0.03 * i) * sw(t, 1, 0.2 + 0.12 * i))
        return rot, {"Hips": (0.0, 0.0, 0.03 * sw(t))}

    return walk_fn, idle_fn


def make_swim_anims(spine_bones, amps, vertical=False, has_flippers=True, has_jaw=True):
    def walk_fn(t):
        rot = {}
        for i, (nm, a) in enumerate(zip(spine_bones, amps)):
            ang = a * math.sin(TAU * t - 0.75 * i)
            rot[nm] = (ang, 0.0, 0.0) if vertical else (0.0, 0.0, ang)
        if has_jaw:
            rot["Jaw"] = (0.04 + 0.05 * max(0.0, sw(t, 2)), 0.0, 0.0)
        if has_flippers:
            for sx, side in SIDES_LR:
                rot["FinF." + side] = (0.0, -sx * 0.28 * sw(t, 2), sx * 0.08 * sw(t, 2, 0.25))
                rot["FinH." + side] = (0.0, -sx * 0.18 * sw(t, 2, 0.3), 0.0)
        return rot, {spine_bones[0]: (0.0, 0.0, 0.06 * sw(t))}

    def idle_fn(t):
        rot = {}
        for i, (nm, a) in enumerate(zip(spine_bones, amps)):
            ang = 0.38 * a * math.sin(TAU * t - 0.8 * i)
            rot[nm] = (ang, 0.0, 0.0) if vertical else (0.0, 0.0, ang)
        if has_jaw:
            rot["Jaw"] = (0.18 * max(0.0, sw(t, 1, 0.15)) ** 3, 0.0, 0.0)
        if has_flippers:
            for sx, side in SIDES_LR:
                rot["FinF." + side] = (0.0, -sx * 0.12 * sw(t), 0.0)
        return rot, {spine_bones[0]: (0.0, 0.0, 0.04 * sw(t))}

    return walk_fn, idle_fn


def make_flyer_anims():
    def walk_fn(t):
        a = 4.0 * t
        rot = {
            "Torso": (0.05 * sw(a, 1, 0.2), 0.0, 0.0),
            "Neck": (0.04 * sw(a, 1, 0.3), 0.0, 0.0),
            "Head": (-0.03 * sw(a, 1, 0.3), 0.0, 0.0),
            "Tail1": (0.06 * sw(a, 1, 0.4), 0.0, 0.05 * sw(t)),
            "Tail2": (0.08 * sw(a, 1, 0.5), 0.0, 0.08 * sw(t, 1, 0.2)),
        }
        for sx, side in SIDES_LR:
            rot["Wing1." + side] = (0.0, -sx * 0.58 * sw(a), 0.0)
            rot["Wing2." + side] = (0.0, -sx * 0.35 * sw(a, 1, 0.15), 0.0)
            rot["Leg." + side] = (0.10 * sw(a, 1, 0.25), 0.0, 0.0)
        return rot, {"Torso": (0.0, 0.0, 0.14 * sw(a, 1, 0.5))}

    def idle_fn(t):
        a = 2.0 * t
        rot = {"Head": (0.03 * sw(t), 0.0, 0.06 * sw(t, 1, 0.25))}
        for sx, side in SIDES_LR:
            rot["Wing1." + side] = (0.0, -sx * 0.24 * sw(a), 0.0)
            rot["Wing2." + side] = (0.0, -sx * 0.14 * sw(a, 1, 0.15), 0.0)
        return rot, {"Torso": (0.0, 0.0, 0.06 * sw(a, 1, 0.5))}

    return walk_fn, idle_fn


# =============================================================================
# 2. CÁC BỘ DỰNG HÌNH GIẢI PHẪU CHUYÊN BIỆT CHO 73 SINH VẬT MỚI
# =============================================================================

def build_microbe(cid, name, col_main, col_sub, col_acc, style="flagella"):
    def walk_fn(t):
        rot = {
            "Core1": (0.06 * sw(t, 2), 0.08 * cw(t), 0.12 * sw(t)),
            "Core2": (-0.06 * sw(t, 2, 0.2), 0.0, 0.18 * sw(t, 1, 0.2)),
        }
        for j in range(3):
            rot[f"TailF{j+1}"] = (0.28 * math.sin(TAU * 2 * t - 0.8 * j), 0.0, 0.28 * math.cos(TAU * 2 * t - 0.8 * j))
        return rot, {"Core1": (0.0, 0.0, 0.12 * sw(t, 2))}

    def idle_fn(t):
        rot = {"Core1": (0.04 * sw(t), 0.0, 0.08 * sw(t, 1, 0.25)), "Core2": (0.0, 0.0, 0.10 * sw(t, 1, 0.4))}
        for j in range(3):
            rot[f"TailF{j+1}"] = (0.14 * math.sin(TAU * t - 0.7 * j), 0.0, 0.14 * math.cos(TAU * t - 0.7 * j))
        return rot, {"Core1": (0.0, 0.0, 0.06 * sw(t))}

    s = Spec(f"creature_{cid}", name,
             [(f"M_{cid}_1", col_main, 0.35), (f"M_{cid}_2", col_sub, 0.45), (f"M_{cid}_3", col_acc, 0.25)],
             walk_fn, idle_fn)

    if style == "spiral":
        pts = [P(0.45 * math.cos(0.9 * k), 1.8 - 0.38 * k, 1.0 + 0.45 * math.sin(0.9 * k)) for k in range(11)]
        rad = [(0.16, 0.10)] * 11
        s.chain("body", ["Core1", "Core2", "TailF1", "TailF2", "TailF3"], pts, rad, parent="Root", sides=6, belly=True)
    elif style == "filament":
        pts = [P(0.12 * math.sin(k), 2.0 - 0.5 * k, 0.9) for k in range(9)]
        rad = [(0.34 if k % 2 == 0 else 0.24, 0.34 if k % 2 == 0 else 0.24) for k in range(9)]
        s.chain("body", ["Core1", "Core2", "TailF1", "TailF2", "TailF3"], pts, rad, parent="Root", sides=8, belly=True)
    elif style == "meat_cube":
        pts = [P(0, 0.9, 1.0), P(0, 0.3, 1.0), P(0, -0.3, 1.0), P(0, -0.9, 1.0)]
        rad = [(0.82, 0.82), (0.95, 0.95), (0.95, 0.95), (0.82, 0.82)]
        s.chain("body", ["Core1", "Core2"], pts, rad, parent="Root", sides=4, belly=True)
        bulb(s, "eyeM", "Core1", P(0.0, 0.98, 1.15), (0.0, -1.0, 0.0), 0.32, mat=2, sides=8)
        for j, ang in enumerate((0.4, 2.5, 4.6)):
            s.chain(f"tend{j}", [f"TailF{j+1}"],
                    [P(0.6 * math.cos(ang), -0.6, 1.0 + 0.4 * math.sin(ang)),
                     P(1.1 * math.cos(ang), -1.5, 0.8 + 0.5 * math.sin(ang)),
                     P(1.4 * math.cos(ang), -2.3, 0.4)],
                    [(0.14, 0.14), (0.09, 0.09), (0.03, 0.03)], parent="Core2", sides=5, mat=1)
    else:
        s.chain("body", ["Core1", "Core2"],
                [P(0, 1.3, 1.0), P(0, 0.6, 1.05), P(0, -0.2, 1.02), P(0, -0.9, 0.98)],
                [(0.32, 0.32), (0.62, 0.58), (0.58, 0.55), (0.28, 0.28)],
                parent="Root", sides=8, belly=True)
        bulb(s, "nuc", "Core1", P(0.0, 0.5, 1.38), (0.0, 0.0, 1.0), 0.24, mat=2, sides=6)
        for j, xoff in enumerate((-0.22, 0.0, 0.22)):
            s.chain(f"flag{j}", [f"TailF{j+1}"],
                    [P(xoff, -0.85, 0.95), P(xoff * 1.6, -1.8, 0.92), P(xoff * 2.1, -2.8, 0.88)],
                    [(0.06, 0.06), (0.04, 0.04), (0.015, 0.015)], parent="Core2", sides=5, mat=2)
    return s


def build_flora_reef(cid, name, col_stem, col_top, col_acc, kind="frond"):
    def walk_fn(t):
        rot = {
            "Stem1": (0.04 * sw(t), 0.0, 0.05 * cw(t)),
            "Stem2": (0.08 * sw(t, 1, 0.15), 0.0, 0.08 * cw(t, 1, 0.15)),
            "Crown": (0.12 * sw(t, 1, 0.3), 0.0, 0.10 * cw(t, 1, 0.3)),
        }
        for j in range(4):
            rot[f"Arm{j+1}"] = (0.16 * sw(t, 1, 0.2 * j), 0.0, 0.14 * cw(t, 1, 0.2 * j))
        return rot, {}

    def idle_fn(t):
        rot = {"Stem2": (0.04 * sw(t), 0.0, 0.04 * cw(t)), "Crown": (0.07 * sw(t, 1, 0.2), 0.0, 0.06 * cw(t, 1, 0.2))}
        for j in range(4):
            rot[f"Arm{j+1}"] = (0.09 * sw(t, 1, 0.25 * j), 0.0, 0.08 * cw(t, 1, 0.25 * j))
        return rot, {}

    s = Spec(f"creature_{cid}", name,
             [(f"M_{cid}_1", col_stem, 0.8), (f"M_{cid}_2", col_top, 0.6), (f"M_{cid}_3", col_acc, 0.4)],
             walk_fn, idle_fn)

    if kind == "stromatolite":
        s.chain("mound", ["Stem1", "Stem2", "Crown"],
                [P(0, 0, 0.0), P(0, 0, 0.45), P(0, 0, 0.95), P(0, 0, 1.35), P(0, 0, 1.55)],
                [(1.25, 1.25), (1.35, 1.35), (1.15, 1.15), (0.85, 0.85), (0.35, 0.35)],
                parent="Root", sides=10, belly=True)
        for j in range(4):
            ang = TAU * j / 4.0
            x, y = 0.55 * math.cos(ang), 0.55 * math.sin(ang)
            s.chain(f"turf{j}", [f"Arm{j+1}"],
                    [P(x, y, 1.25), P(x * 1.15, y * 1.15, 1.65), P(x * 1.2, y * 1.2, 1.95)],
                    [(0.18, 0.18), (0.12, 0.12), (0.04, 0.04)], parent="Crown", sides=6, mat=2)
    elif kind == "charnia":
        s.chain("hold", ["Stem1"], [P(0, 0, 0.0), P(0, 0, 0.35), P(0, 0, 0.6)], [(0.45, 0.45), (0.35, 0.35), (0.15, 0.15)], parent="Root", sides=8)
        s.chain("frond", ["Stem2", "Crown"],
                [P(0, 0, 0.55), P(0, 0, 1.4), P(0, 0, 2.4), P(0, 0, 3.3), P(0, 0, 3.9)],
                [(0.22, 0.08), (0.65, 0.12), (0.72, 0.12), (0.48, 0.09), (0.10, 0.04)],
                parent="Stem1", sides=6, mat=1)
        for j in range(4):
            sx = 1 if j % 2 == 0 else -1
            zh = 1.2 + 0.55 * j
            s.chain(f"lobe{j}", [f"Arm{j+1}"],
                    [P(0, 0, zh), P(sx * 0.55, 0, zh + 0.35), P(sx * 0.85, 0, zh + 0.65)],
                    [(0.18, 0.07), (0.14, 0.06), (0.04, 0.03)], parent="Stem2", sides=5, mat=2)
    elif kind == "crinoid":
        s.chain("stalk", ["Stem1", "Stem2"],
                [P(0, 0, 0.0), P(0, 0.05, 1.1), P(0, 0.0, 2.2), P(0, -0.04, 3.1)],
                [(0.28, 0.28), (0.14, 0.14), (0.13, 0.13), (0.16, 0.16)], parent="Root", sides=7)
        s.chain("calyx", ["Crown"], [P(0, 0, 3.05), P(0, 0, 3.45), P(0, 0, 3.7)], [(0.18, 0.18), (0.38, 0.38), (0.30, 0.30)], parent="Stem2", sides=8, mat=1)
        for j in range(4):
            ang = TAU * j / 4.0 + 0.4
            dx, dy = math.cos(ang), math.sin(ang)
            s.chain(f"arm{j}", [f"Arm{j+1}"],
                    [P(0.22 * dx, 0.22 * dy, 3.6), P(0.75 * dx, 0.75 * dy, 4.25), P(1.15 * dx, 1.15 * dy, 4.85)],
                    [(0.11, 0.06), (0.16, 0.05), (0.05, 0.03)], parent="Crown", sides=5, mat=2)
    else:
        h_top = 4.6 if kind == "tree" else 2.2
        r0 = 0.48 if kind == "tree" else 0.14
        s.chain("trunk", ["Stem1", "Stem2", "Crown"],
                [P(0, 0, 0.0), P(0, 0, h_top * 0.35), P(0, 0, h_top * 0.7), P(0, 0, h_top)],
                [(r0 * 1.3, r0 * 1.3), (r0, r0), (r0 * 0.8, r0 * 0.8), (r0 * 0.55, r0 * 0.55)],
                parent="Root", sides=7)
        for j in range(4):
            ang = TAU * j / 4.0 + 0.5
            dx, dy = math.cos(ang), math.sin(ang)
            s.chain(f"br{j}", [f"Arm{j+1}"],
                    [P(0.1 * dx, 0.1 * dy, h_top * 0.92),
                     P(0.75 * dx, 0.75 * dy, h_top * 1.15),
                     P(1.15 * dx, 1.15 * dy, h_top * 1.32)],
                    [(r0 * 0.45, r0 * 0.45), (r0 * 0.42, r0 * 0.42), (r0 * 0.55 if kind != "tree" else r0 * 0.85, r0 * 0.55)],
                    parent="Crown", sides=6, mat=2 if kind != "tree" else 1)
    return s


def build_cambrian_crawler_or_radiodont(cid, name, c1, c2, c3, mode="anomalocaris"):
    if mode in ("dickinsonia", "wiwaxia"):
        def walk_fn(t):
            rot = {f"Seg{i+1}": (0.03 * sw(t, 2, 0.15 * i), 0.05 * cw(t, 1, 0.2 * i), 0.06 * sw(t, 1, 0.2 * i)) for i in range(4)}
            return rot, {"Seg1": (0.0, 0.0, 0.02 * sw(t, 2))}
        def idle_fn(t):
            rot = {f"Seg{i+1}": (0.0, 0.02 * cw(t, 1, 0.2 * i), 0.02 * sw(t, 1, 0.2 * i)) for i in range(4)}
            return rot, {}
        s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.7), (f"M_{cid}_2", c2, 0.8), (f"M_{cid}_3", c3, 0.4)], walk_fn, idle_fn)
        fwd = [1.8, 1.1, 0.3, -0.5, -1.3, -1.9]
        rx = [0.45, 1.15, 1.35, 1.30, 1.05, 0.38] if mode == "dickinsonia" else [0.35, 0.78, 0.92, 0.88, 0.72, 0.30]
        rz = [0.06, 0.10, 0.12, 0.11, 0.09, 0.05] if mode == "dickinsonia" else [0.18, 0.45, 0.55, 0.52, 0.42, 0.18]
        zc = [z + 0.02 for z in rz]
        s.chain("body", ["Seg1", "Seg2", "Seg3", "Seg4"], [P(0, f, z) for f, z in zip(fwd, zc)], list(zip(rx, rz)), parent="Root", belly=True)
        if mode == "wiwaxia":
            for sx, side in SIDES_LR:
                for k, ff in enumerate((0.9, 0.2, -0.5, -1.1)):
                    s.chain(f"sp{k}{side}", [f"Seg{min(4, k+1)}"],
                            [P(sx * 0.42, ff, 0.75), P(sx * 0.72, ff - 0.1, 1.35), P(sx * 0.92, ff - 0.2, 1.85)],
                            [(0.08, 0.05), (0.06, 0.04), (0.015, 0.015)], mat=2, sides=5, hidden=True)
        return s

    # Anomalocaris / Opabinia
    def walk_fn(t):
        rot = {f"Seg{i+1}": (0.02 * sw(t, 2, 0.1 * i), 0.0, 0.05 * sw(t, 1, 0.18 * i)) for i in range(4)}
        for sx, side in SIDES_LR:
            for k in range(4):
                rot[f"Flap{k+1}.{side}"] = (0.0, -sx * 0.42 * sw(t, 2, 0.14 * k), 0.0)
            if mode == "anomalocaris":
                rot["Grasp." + side] = (0.28 * sw(t, 1, 0.2), 0.0, 0.0)
        if mode == "opabinia":
            rot["Prob1"] = (0.22 * sw(t), 0.0, 0.18 * cw(t))
            rot["Prob2"] = (0.30 * sw(t, 1, 0.2), 0.0, 0.22 * cw(t, 1, 0.2))
        return rot, {"Seg1": (0.0, 0.0, 0.08 * sw(t))}

    def idle_fn(t):
        rot = {}
        for sx, side in SIDES_LR:
            for k in range(4):
                rot[f"Flap{k+1}.{side}"] = (0.0, -sx * 0.20 * sw(t, 1, 0.16 * k), 0.0)
        if mode == "opabinia":
            rot["Prob1"] = (0.14 * sw(t), 0.0, 0.12 * cw(t))
            rot["Prob2"] = (0.18 * sw(t, 1, 0.2), 0.0, 0.14 * cw(t, 1, 0.2))
        return rot, {"Seg1": (0.0, 0.0, 0.05 * sw(t))}

    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.55), (f"M_{cid}_2", c2, 0.65), (f"M_{cid}_3", c3, 0.25)], walk_fn, idle_fn)
    fwd = [2.2, 1.3, 0.3, -0.8, -1.9, -2.9]
    rad = [(0.42, 0.30), (0.58, 0.38), (0.55, 0.36), (0.46, 0.30), (0.32, 0.22), (0.12, 0.08)]
    s.chain("body", ["Seg1", "Seg2", "Seg3", "Seg4"], [P(0, f, 0.9) for f in fwd], rad, parent="Root", belly=True)
    for sx, side in SIDES_LR:
        for k, ff in enumerate((1.1, 0.2, -0.7, -1.6)):
            w = 0.85 - 0.12 * k
            s.chain(f"flap{k}{side}", [f"Flap{k+1}.{side}"],
                    [P(sx * 0.42, ff, 0.88), P(sx * (0.42 + w), ff - 0.2, 0.85)],
                    [(0.34, 0.04), (0.14, 0.02)], parent=f"Seg{k+1}", side=(0.0, 1.0, 0.0), sides=5, mat=1)
    if mode == "anomalocaris":
        for sx, side in SIDES_LR:
            bulb(s, "eye" + side, "Seg1", P(sx * 0.62, 1.85, 1.18), (sx, 0.0, 0.5), 0.18, mat=2)
            s.chain("grasp" + side, ["Grasp." + side],
                    [P(sx * 0.24, 2.15, 0.82), P(sx * 0.28, 2.85, 0.65), P(sx * 0.22, 3.15, 0.28)],
                    [(0.13, 0.13), (0.10, 0.10), (0.04, 0.04)], parent="Seg1", sides=6, mat=2)
    else:
        for k, xo in enumerate((-0.26, -0.13, 0.0, 0.13, 0.26)):
            bulb(s, f"eye{k}", "Seg1", P(xo, 1.85 + (0.1 if k == 2 else 0), 1.24), (0.0, 0.0, 1.0), 0.11, mat=2)
        s.chain("prob", ["Prob1", "Prob2"],
                [P(0, 2.15, 0.84), P(0, 2.95, 0.72), P(0, 3.65, 0.52)],
                [(0.10, 0.10), (0.08, 0.08), (0.13, 0.07)], parent="Seg1", sides=6, mat=2)
    return s


def build_myriapod_or_scorpion(cid, name, c1, c2, c3, kind="arthropleura"):
    nlegs = 5
    def walk_fn(t):
        rot = {f"Seg{i+1}": (0.0, 0.0, 0.06 * sw(t, 1, 0.15 * i)) for i in range(4)}
        for i in range(nlegs):
            for sx, side in SIDES_LR:
                a = TAU * (t - 0.14 * i - (0.5 if side == "R" else 0.0))
                rot[f"Leg{i+1}.{side}"] = (0.0, -sx * 0.28 * max(0.0, -math.cos(a)), sx * 0.32 * math.sin(a))
        for sx, side in SIDES_LR:
            rot["Claw." + side] = (0.0, 0.0, sx * (0.12 + 0.14 * sw(t, 2)))
        if kind == "scorpion":
            rot["Sting1"] = (0.12 * sw(t, 2), 0.0, 0.08 * sw(t))
            rot["Sting2"] = (0.18 * sw(t, 2, 0.15), 0.0, 0.0)
        return rot, {"Seg1": (0.0, 0.0, 0.03 * sw(t, 2))}

    def idle_fn(t):
        rot = {"Seg1": (0.02 * sw(t), 0.0, 0.03 * sw(t, 1, 0.2))}
        for sx, side in SIDES_LR:
            rot["Claw." + side] = (0.0, 0.0, sx * 0.15 * sw(t))
        if kind == "scorpion":
            rot["Sting1"] = (0.10 * sw(t), 0.0, 0.06 * cw(t))
            rot["Sting2"] = (0.16 * sw(t, 1, 0.2), 0.0, 0.0)
        return rot, {}

    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.65), (f"M_{cid}_2", c2, 0.75), (f"M_{cid}_3", c3, 0.3)], walk_fn, idle_fn)
    wide = 1.15 if kind == "arthropleura" else (0.28 if kind == "hallucigenia" else 0.58)
    thick = 0.26 if kind == "arthropleura" else (0.24 if kind == "hallucigenia" else 0.32)
    fwd = [2.2, 1.3, 0.3, -0.7, -1.7, -2.6]
    s.chain("body", ["Seg1", "Seg2", "Seg3", "Seg4"],
            [P(0, f, 0.55) for f in fwd],
            [(wide * 0.65, thick * 0.7), (wide, thick), (wide, thick), (wide * 0.95, thick * 0.95), (wide * 0.8, thick * 0.8), (wide * 0.4, thick * 0.5)],
            parent="Root", belly=True)

    for i, ff in enumerate((1.5, 0.8, 0.1, -0.6, -1.3)):
        par = f"Seg{min(4, i // 2 + 1)}"
        for sx, side in SIDES_LR:
            s.chain(f"leg{i}{side}", [f"Leg{i+1}.{side}"],
                    [P(sx * wide * 0.65, ff, 0.45), P(sx * (wide + 0.45), ff, 0.30), P(sx * (wide + 0.65), ff, 0.04)],
                    [(0.08, 0.08), (0.06, 0.06), (0.03, 0.03)], parent=par, sides=5, mat=1)
            if kind == "hallucigenia":
                s.chain(f"sp{i}{side}", [par],
                        [P(sx * 0.15, ff, 0.72), P(sx * 0.35, ff, 1.55)],
                        [(0.06, 0.06), (0.015, 0.015)], sides=5, mat=2, hidden=True)

    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Seg1", P(sx * wide * 0.45, 1.9, 0.78), (0.0, 0.0, 1.0), 0.11, mat=2)
        claw_len = 1.45 if kind in ("scorpion", "sea_scorpion") else 0.85
        claw_r = 0.22 if kind in ("scorpion", "sea_scorpion") else 0.06
        s.chain("claw" + side, ["Claw." + side],
                [P(sx * wide * 0.45, 2.1, 0.52), P(sx * (wide * 0.8 + 0.35), 2.1 + claw_len * 0.6, 0.55), P(sx * (wide * 0.55 + 0.2), 2.1 + claw_len, 0.52)],
                [(0.11, 0.11), (claw_r, 0.12), (0.05, 0.05)], parent="Seg1", sides=6, mat=2 if kind != "arthropleura" else 1)

    if kind == "scorpion":
        s.chain("sting", ["Sting1", "Sting2"],
                [P(0, -2.5, 0.58), P(0, -3.3, 1.25), P(0, -3.0, 2.05), P(0, -2.35, 2.25)],
                [(0.22, 0.22), (0.16, 0.16), (0.14, 0.14), (0.03, 0.03)], parent="Seg4", sides=6, mat=2)
    elif kind == "sea_scorpion":
        s.chain("telson", ["Seg4"], [P(0, -2.5, 0.52), P(0, -3.8, 0.48), P(0, -4.8, 0.45)],
                [(0.28, 0.08), (0.42, 0.06), (0.05, 0.03)], sides=6, mat=0, hidden=True)
    return s


def build_fish_or_shark(cid, name, c1, c2, c3, variant="fish"):
    spine = ["Body1", "Body2", "Body3", "Tail1", "Tail2"]
    amps = [0.03, 0.06, 0.11, 0.18, 0.26]
    walk_fn, idle_fn = make_swim_anims(spine, amps, vertical=False, has_flippers=True, has_jaw=(variant in ("dunkleosteus", "helicoprion", "stethacanthus", "coelacanth")))
    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.5), (f"M_{cid}_2", c2, 0.6), (f"M_{cid}_3", c3, 0.3)], walk_fn, idle_fn)

    eel = variant in ("pikaia", "conodont")
    fwd = [3.6, 2.6, 1.2, -0.2, -1.6, -2.9, -4.0]
    rad = [(0.14, 0.18), (0.20, 0.28), (0.22, 0.32), (0.20, 0.30), (0.16, 0.26), (0.10, 0.20), (0.04, 0.14)] if eel else \
          [(0.28, 0.26), (0.68, 0.65), (0.85, 0.88), (0.72, 0.76), (0.48, 0.52), (0.26, 0.32), (0.12, 0.20)]
    s.chain("spine", spine, [P(0, f, 1.5) for f in fwd], rad, parent="Root", cuts=[1, 3, 4, 5], belly=True, belly_z=-0.15)

    if variant in ("dunkleosteus", "helicoprion", "stethacanthus", "coelacanth"):
        jaw_pts = [P(0, 2.4, 1.05), P(0, 3.1, 1.02), P(0, 3.55, 1.12)]
        s.chain("jaw", ["Jaw"], jaw_pts, [(0.36, 0.12), (0.30, 0.14), (0.12, 0.08)], parent="Body1", mat=1 if variant != "helicoprion" else 2, sides=6)
        if variant == "helicoprion":
            bulb(s, "whorl", "Jaw", P(0, 3.45, 1.18), (0.0, -1.0, 0.0), 0.26, mat=2, sides=10)

    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Body1", P(sx * (0.18 if eel else 0.55), 3.0, 1.68), (sx, 0.0, 0.0), 0.11, mat=2)
        s.chain("finF" + side, ["FinF." + side],
                [P(sx * (0.18 if eel else 0.72), 1.8, 1.25), P(sx * (0.45 if eel else 1.85), 1.1, 0.95)],
                [(0.28, 0.06), (0.10, 0.03)], parent="Body2", side=(0.0, 1.0, 0.0), sides=6, mat=0 if variant != "climatius" else 2)
        s.chain("finH" + side, ["FinH." + side],
                [P(sx * (0.14 if eel else 0.45), -1.0, 1.18), P(sx * (0.32 if eel else 1.05), -1.5, 0.98)],
                [(0.18, 0.05), (0.07, 0.03)], parent="Body3", side=(0.0, 1.0, 0.0), sides=5)

    if variant == "stethacanthus":
        vfin(s, "anvil", "spine", [(1.9, 2.2, 3.05), (1.4, 2.2, 3.15), (0.9, 2.2, 3.15), (0.6, 2.2, 2.35)], 0.26, mat=2)
    else:
        vfin(s, "dorsal", "spine", [(1.5, 2.1, 2.3), (0.8, 2.1, 3.25 if not eel else 2.05), (0.0, 2.0, 2.2)], 0.06, mat=2 if variant == "climatius" else 0)

    s.chain("caudalU", ["Tail2"], [P(0, -3.8, 1.55), P(0, -4.9, 2.45)], [(0.06, 0.36), (0.03, 0.12)], host="spine", hidden=True, sides=6)
    s.chain("caudalD", ["Tail2"], [P(0, -3.8, 1.45), P(0, -4.7, 0.72)], [(0.06, 0.28), (0.03, 0.10)], host="spine", hidden=True, sides=6)
    return s


def build_cameroceras(cid, name, c1, c2, c3):
    return base.make_orthoceras() if cid == 9 else _custom_cameroceras(cid, name, c1, c2, c3)


def _custom_cameroceras(cid, name, c1, c2, c3):
    s = Spec(f"creature_{cid}", name,
             [(f"M_{cid}_1", c1, 0.6), (f"M_{cid}_2", c2, 0.7), (f"M_{cid}_3", c3, 0.4), (f"M_{cid}_4", (0.02, 0.02, 0.02, 1.0), 0.2)],
             base.orthoceras_walk, base.orthoceras_idle)
    zc = 0.85
    fwd = [1.2, 0.6, -0.2, -1.0, -1.9, -2.8, -3.7, -4.6, -5.4]
    r = [0.78, 0.74, 0.68, 0.60, 0.52, 0.42, 0.31, 0.19, 0.05]
    rr = [(x * (1.0 if i % 2 == 0 else 0.92),) * 2 for i, x in enumerate(r)]
    s.chain("shell", ["Shell"], [P(0, f, zc) for f in fwd], rr, parent="Root", sides=10, belly=True)
    s.chain("head", ["Head"], [P(0, 1.1, zc), P(0, 1.9, zc), P(0, 2.7, zc - 0.05)], [(0.62, 0.62), (0.58, 0.58), (0.28, 0.28)], parent="Shell", sides=8, mat=2)
    s.chain("funnel", ["Funnel"], [P(0, 2.0, zc - 0.5), P(0, 1.0, zc - 0.62)], [(0.15, 0.15), (0.10, 0.10)], parent="Head", sides=6, mat=2)
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.55, 1.95, zc + 0.12), (sx, 0.0, 0.0), 0.19, mat=3)
    for j in range(6):
        ang = TAU * j / 6.0
        x0, z0 = 0.22 * math.cos(ang), 0.22 * math.sin(ang)
        s.chain(f"tent{j+1}", [f"Tent{j+1}.1", f"Tent{j+1}.2"],
                [P(x0, 2.6, zc + z0), P(2.1 * x0, 3.6, zc + 2.0 * z0 - 0.12), P(3.4 * x0, 4.7, zc + 3.0 * z0 - 0.32)],
                [(0.10, 0.10), (0.06, 0.06), (0.02, 0.02)], parent="Head", cuts=[1], sides=5, mat=2)
    return s


def build_sprawler(cid, name, c1, c2, c3, feature="plain"):
    walk_fn, idle_fn = make_sprawl_anims(tail_cnt=3, has_jaw=True)
    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.75), (f"M_{cid}_2", c2, 0.82), (f"M_{cid}_3", c3, 0.45)], walk_fn, idle_fn)
    s.chain("torso", ["Hips", "Chest"],
            [P(0, -1.2, 0.95), P(0, -0.3, 1.05), P(0, 0.7, 1.08), P(0, 1.6, 1.02)],
            [(0.45, 0.42), (0.68, 0.62), (0.70, 0.64), (0.48, 0.46)], parent="Root", belly=True, cuts=[2])
    hw = 1.35 if feature == "boomerang" else 0.42
    s.chain("head", ["Head"], [P(0, 1.5, 1.02), P(0, 2.2, 1.00), P(0, 2.9, 0.92)],
            [(0.44, 0.38), (hw, 0.24 if feature == "boomerang" else 0.34), (0.22, 0.18)], parent="Chest", belly=True)
    s.chain("jaw", ["Jaw"], [P(0, 1.8, 0.80), P(0, 2.4, 0.76), P(0, 2.85, 0.78)],
            [(0.28, 0.10), (0.24, 0.09), (0.12, 0.06)], parent="Head", mat=1, sides=6)
    s.chain("tail", ["Tail1", "Tail2", "Tail3"],
            [P(0, -1.2, 0.92), P(0, -2.3, 0.80), P(0, -3.5, 0.62), P(0, -4.6, 0.45)],
            [(0.42, 0.40), (0.30, 0.32), (0.18, 0.24), (0.05, 0.10)], parent="Hips", belly=True)
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.32, 2.25, 1.16), (0.0, 0.0, 1.0), 0.10, mat=2)
        for end, ff, par in (("Front", 1.25, "Chest"), ("Hind", -0.85, "Hips")):
            leg_scale = 0.45 if (feature == "tiny_arms" and end == "Front") else 1.0
            s.chain(f"{end}{side}", [f"{end}1.{side}", f"{end}2.{side}"],
                    [P(sx * 0.55, ff, 0.82), P(sx * (1.25 * leg_scale + 0.3), ff + 0.1, 0.55), P(sx * (1.45 * leg_scale + 0.35), ff + 0.25, 0.06)],
                    [(0.22 * leg_scale, 0.22 * leg_scale), (0.16 * leg_scale, 0.16 * leg_scale), (0.14 * leg_scale, 0.08)],
                    parent=par, cuts=[1], sides=6)
    if feature == "sail":
        vfin(s, "sail", "torso", [(1.3, 1.35, 1.9), (0.6, 1.45, 2.95), (-0.1, 1.45, 3.15), (-0.8, 1.35, 2.25), (-1.15, 1.25, 1.45)], 0.06, mat=2)
    elif feature == "armor":
        for sx, side in SIDES_LR:
            for k, ff in enumerate((1.1, 0.3, -0.5)):
                bulb(s, f"scute{k}{side}", "Chest" if k < 2 else "Hips", P(sx * 0.48, ff, 1.52), (sx * 0.4, 0.0, 1.0), 0.16, mat=2)
    return s


def build_marine_giant(cid, name, c1, c2, c3, kind="ichthyosaur"):
    spine = ["Neck", "Body1", "Body2", "Tail1", "Tail2", "Tail3"]
    amps = [0.03, 0.05, 0.08, 0.13, 0.19, 0.26]
    is_whale = kind in ("basilosaurus", "livyatan")
    walk_fn, idle_fn = make_swim_anims(spine, amps, vertical=is_whale, has_flippers=True, has_jaw=True)
    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.45), (f"M_{cid}_2", c2, 0.55), (f"M_{cid}_3", c3, 0.25)], walk_fn, idle_fn)

    fwd = [3.8, 2.4, 0.8, -0.9, -2.5, -4.1, -5.6]
    rad = [(0.55, 0.65), (0.85, 0.92), (0.95, 1.02), (0.78, 0.82), (0.52, 0.55), (0.30, 0.32), (0.12, 0.14)] if kind != "basilosaurus" else \
          [(0.42, 0.42), (0.55, 0.55), (0.58, 0.58), (0.50, 0.50), (0.40, 0.40), (0.28, 0.28), (0.12, 0.12)]
    s.chain("spine", spine, [P(0, f, 1.6) for f in fwd], rad, parent="Root", cuts=[1, 2, 3, 4, 5], belly=True)

    head_r = (0.72, 0.82) if kind == "livyatan" else (0.42, 0.38)
    snout_r = (0.55, 0.58) if kind == "livyatan" else (0.10, 0.10)
    s.chain("head", ["Neck"], [P(0, 3.7, 1.62), P(0, 4.7, 1.65), P(0, 5.8, 1.55)],
            [head_r, (head_r[0] * 0.85, head_r[1] * 0.8), snout_r], hidden=True, belly=True)
    s.chain("jaw", ["Jaw"], [P(0, 3.9, 1.25), P(0, 4.8, 1.18), P(0, 5.6, 1.22)],
            [(0.32, 0.12), (0.26, 0.11), (0.12, 0.07)], parent="Neck", mat=1, sides=6)

    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Neck", P(sx * 0.42, 4.3, 1.72), (sx, 0.0, 0.0), 0.11, mat=2)
        s.chain("finF" + side, ["FinF." + side],
                [P(sx * 0.65, 2.1, 1.25), P(sx * 1.85, 1.3, 0.85)],
                [(0.38, 0.07), (0.12, 0.03)], parent="Body1", side=(0.0, 1.0, 0.0), sides=6)
        hind_len = 0.85 if is_whale else 1.65
        s.chain("finH" + side, ["FinH." + side],
                [P(sx * 0.48, -1.2, 1.25), P(sx * hind_len, -1.7, 0.98)],
                [(0.24, 0.06), (0.08, 0.03)], parent="Body2", side=(0.0, 1.0, 0.0), sides=5)

    if kind == "ichthyosaur":
        vfin(s, "dorsal", "spine", [(1.4, 2.4, 3.25), (0.6, 2.4, 2.55)], 0.06)
        vfin(s, "fluke", "spine", [(-5.1, 1.1, 2.45), (-6.1, 0.65, 2.65)], 0.06)
    elif is_whale:
        for sx, side in SIDES_LR:
            s.chain("fluke" + side, ["Tail3"], [P(0, -5.3, 1.6), P(sx * 1.35, -6.1, 1.6)],
                    [(0.32, 0.06), (0.10, 0.03)], side=(0.0, 1.0, 0.0), sides=5, hidden=True)
    return s


def build_biped_dino_or_bird(cid, name, c1, c2, c3, style="theropod"):
    is_bird = style in ("terror_bird", "dodo")
    walk_fn, idle_fn = make_biped_theropod_anims(tail_cnt=2 if is_bird else 3, arm_flap=(style in ("raptor", "terror_bird", "dodo")))
    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.78), (f"M_{cid}_2", c2, 0.82), (f"M_{cid}_3", c3, 0.35)], walk_fn, idle_fn)

    s.chain("torso", ["Hips", "Chest"],
            [P(0, -1.1, 2.7), P(0, 0.0, 2.85), P(0, 1.2, 3.05), P(0, 2.1, 3.15)],
            [(0.52, 0.62), (0.76, 0.88), (0.72, 0.85), (0.50, 0.60)], parent="Root", belly=True, cuts=[1])
    s.chain("neck", ["Neck1"],
            [P(0, 1.9, 3.15), P(0, 2.5, 3.95), P(0, 2.85, 4.55)],
            [(0.42, 0.46), (0.32, 0.35), (0.26, 0.28)], parent="Chest", belly=True)
    beak_mat = 2 if is_bird else 0
    s.chain("head", ["Head"],
            [P(0, 2.75, 4.55), P(0, 3.45, 4.58), P(0, 4.15, 4.35)],
            [(0.32, 0.34), (0.28, 0.32 if is_bird else 0.26), (0.12, 0.18 if is_bird else 0.12)],
            parent="Neck1", mat=beak_mat, belly=(not is_bird))
    s.chain("jaw", ["Jaw"],
            [P(0, 2.95, 4.28), P(0, 3.6, 4.22), P(0, 4.05, 4.24)],
            [(0.18, 0.08), (0.14, 0.07), (0.07, 0.04)], parent="Head", mat=1, sides=6)

    if is_bird:
        s.chain("tail", ["Tail1", "Tail2"],
                [P(0, -1.1, 2.75), P(0, -1.8, 2.95), P(0, -2.3, 3.15)],
                [(0.38, 0.32), (0.30, 0.22), (0.15, 0.12)], parent="Hips", mat=2 if style == "dodo" else 0)
    else:
        s.chain("tail", ["Tail1", "Tail2", "Tail3"],
                [P(0, -1.1, 2.70), P(0, -2.6, 2.65), P(0, -4.2, 2.55), P(0, -5.8, 2.45)],
                [(0.48, 0.55), (0.34, 0.38), (0.20, 0.22), (0.06, 0.10)], parent="Hips", belly=True)

    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.25, 3.25, 4.65), (sx, 0.0, 0.0), 0.09, mat=2 if not is_bird else 1)
        if style == "allosaurus":
            bulb(s, "horn" + side, "Head", P(sx * 0.20, 3.15, 4.86), (0.0, 0.0, 1.0), 0.12, mat=2)
        x = 0.56 * sx
        s.chain("leg" + side, ["Thigh." + side, "Shin." + side, "Foot." + side],
                [P(x, 0.0, 2.55), P(x, 0.75, 1.45), P(x, -0.05, 0.58), P(x, 0.15, 0.18), P(x, 0.95, 0.12)],
                [(0.38, 0.42), (0.26, 0.28), (0.16, 0.18), (0.16, 0.12), (0.14, 0.10)], parent="Root", cuts=[1, 2], sides=6)
        arm_w = 0.32 if style in ("raptor", "terror_bird") else 0.14
        s.chain("arm" + side, ["Arm1." + side],
                [P(sx * 0.50, 1.75, 2.75), P(sx * 0.95, 2.15, 2.25), P(sx * 1.05, 2.45, 1.95)],
                [(0.16, 0.14), (arm_w, 0.08), (0.06, 0.05)], parent="Chest", sides=5, mat=2 if style == "raptor" else 0)
    return s


def build_quad_dino_or_mammal(cid, name, c1, c2, c3, kind="quad"):
    has_trunk = kind in ("mammoth", "deinotherium")
    neck_cnt = 3 if kind in ("diplodocus", "paraceratherium") else 1
    tail_cnt = 4 if kind == "diplodocus" else 2
    walk_fn, idle_fn = make_quad_anims(neck_cnt=neck_cnt, tail_cnt=tail_cnt, has_trunk=has_trunk, has_jaw=(not has_trunk))
    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.82), (f"M_{cid}_2", c2, 0.85), (f"M_{cid}_3", c3, 0.38)], walk_fn, idle_fn)

    zh = 3.2 if kind in ("mammoth", "deinotherium", "paraceratherium") else 2.25
    bw = 1.15 if kind == "ankylosaurus" else 0.82
    s.chain("torso", ["Hips", "Chest"],
            [P(0, -1.4, zh - 0.15), P(0, -0.3, zh), P(0, 0.9, zh + 0.1), P(0, 1.9, zh + 0.15)],
            [(bw * 0.72, 0.72), (bw, 0.95), (bw * 1.04, 1.02), (bw * 0.78, 0.82)], parent="Root", belly=True, cuts=[2])

    if neck_cnt == 3:
        npts = [P(0, 1.8, zh + 0.15), P(0, 3.2, zh + 0.55), P(0, 4.7, zh + 0.95), P(0, 6.2, zh + 1.25)] if kind == "diplodocus" else \
               [P(0, 1.8, zh + 0.15), P(0, 2.5, zh + 1.3), P(0, 3.1, zh + 2.4), P(0, 3.6, zh + 3.2)]
        s.chain("neck", ["Neck1", "Neck2", "Neck3"], npts,
                [(0.58, 0.62), (0.46, 0.50), (0.36, 0.40), (0.30, 0.34)], parent="Chest", belly=True)
        hx, hz = npts[-1][1] * -1, npts[-1][2]
        head_parent = "Neck3"
    else:
        s.chain("neck", ["Neck1"], [P(0, 1.8, zh + 0.15), P(0, 2.55, zh + 0.35)], [(0.55, 0.60), (0.48, 0.52)], parent="Chest", belly=True)
        hx, hz = 2.5, zh + 0.35
        head_parent = "Neck1"

    s.chain("head", ["Head"],
            [P(0, hx, hz), P(0, hx + 0.75, hz - 0.05), P(0, hx + 1.35, hz - 0.18)],
            [(0.46, 0.48), (0.40, 0.40), (0.24, 0.22)], parent=head_parent, belly=True)

    if has_trunk:
        s.chain("trunk", ["Trunk1", "Trunk2"],
                [P(0, hx + 1.25, hz - 0.15), P(0, hx + 1.65, hz - 0.95), P(0, hx + 1.45, hz - 1.85)],
                [(0.22, 0.22), (0.15, 0.15), (0.09, 0.09)], parent="Head", sides=6)
    else:
        s.chain("jaw", ["Jaw"],
                [P(0, hx + 0.25, hz - 0.32), P(0, hx + 0.85, hz - 0.35), P(0, hx + 1.25, hz - 0.32)],
                [(0.24, 0.10), (0.20, 0.09), (0.10, 0.06)], parent="Head", mat=1, sides=6)

    if tail_cnt == 4:
        s.chain("tail", ["Tail1", "Tail2", "Tail3", "Tail4"],
                [P(0, -1.4, zh - 0.15), P(0, -3.2, zh - 0.25), P(0, -5.2, zh - 0.45), P(0, -7.4, zh - 0.65), P(0, -9.6, zh - 0.75)],
                [(0.52, 0.55), (0.36, 0.38), (0.22, 0.24), (0.11, 0.12), (0.04, 0.04)], parent="Hips", belly=True)
    else:
        club_r = (0.42, 0.28) if kind == "ankylosaurus" else (0.06, 0.06)
        s.chain("tail", ["Tail1", "Tail2"],
                [P(0, -1.4, zh - 0.15), P(0, -2.5, zh - 0.35), P(0, -3.6, zh - 0.55)],
                [(0.38, 0.38), (0.22, 0.22), club_r], parent="Hips", belly=True, mat=2 if kind == "ankylosaurus" else 0)

    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.34, hx + 0.65, hz + 0.12), (sx, 0.0, 0.0), 0.09, mat=2)
        x = (bw * 0.75) * sx
        s.chain("hind" + side, ["HindLeg1." + side, "HindLeg2." + side],
                [P(x, -0.95, zh - 0.25), P(x, -1.05, zh * 0.48), P(x, -0.95, 0.06)],
                [(0.36, 0.40), (0.25, 0.28), (0.26, 0.22)], parent="Root", cuts=[1], sides=6)
        s.chain("front" + side, ["FrontLeg1." + side, "FrontLeg2." + side],
                [P(x, 1.45, zh - 0.15), P(x, 1.40, zh * 0.48), P(x, 1.50, 0.06)],
                [(0.34, 0.38), (0.24, 0.26), (0.25, 0.22)], parent="Root", cuts=[1], sides=6)

        # Các bộ phận nhận dạng riêng biệt (Ngà, Sừng, Bản lưng, Gai đuôi, Nanh kiếm)
        if kind == "mammoth":
            s.chain("tusk" + side, ["Head"],
                    [P(sx * 0.28, hx + 1.05, hz - 0.25), P(sx * 0.52, hx + 2.15, hz - 0.65), P(sx * 0.35, hx + 2.75, hz + 0.15)],
                    [(0.12, 0.12), (0.09, 0.09), (0.03, 0.03)], mat=2, sides=6, hidden=True)
        elif kind == "deinotherium":
            s.chain("tusk" + side, ["Head"],
                    [P(sx * 0.20, hx + 0.95, hz - 0.35), P(sx * 0.22, hx + 0.90, hz - 1.05)],
                    [(0.10, 0.10), (0.03, 0.03)], mat=2, sides=5, hidden=True)
        elif kind == "triceratops":
            s.chain("horn" + side, ["Head"],
                    [P(sx * 0.28, hx + 0.55, hz + 0.25), P(sx * 0.42, hx + 1.75, hz + 0.72)],
                    [(0.11, 0.11), (0.02, 0.02)], mat=2, sides=5, hidden=True)
        elif kind in ("sabertooth", "dicynodont"):
            s.chain("fang" + side, ["Head"],
                    [P(sx * 0.18, hx + 1.05, hz - 0.22), P(sx * 0.18, hx + 1.08, hz - 0.78)],
                    [(0.07, 0.07), (0.015, 0.015)], mat=2, sides=5, hidden=True)
        elif kind == "stegosaurus":
            for k, ff in enumerate((1.3, 0.3, -0.7)):
                s.chain(f"pl{k}{side}", ["Chest" if k < 2 else "Hips"],
                        [P(sx * 0.22, ff + (0.25 if side == "R" else 0), zh + 0.75),
                         P(sx * 0.28, ff + (0.25 if side == "R" else 0), zh + 1.65)],
                        [(0.34, 0.05), (0.08, 0.03)], side=(0.0, 1.0, 0.0), mat=2, sides=4, hidden=True)
            s.chain("thag" + side, ["Tail2"], [P(sx * 0.15, -3.3, zh - 0.45), P(sx * 0.75, -3.5, zh - 0.15)],
                    [(0.07, 0.07), (0.015, 0.015)], mat=2, sides=5, hidden=True)

    if kind == "triceratops":
        s.chain("frill", ["Head"], [P(0, hx + 0.15, hz + 0.25), P(0, hx - 0.55, hz + 0.95)],
                [(0.85, 0.12), (1.05, 0.08)], mat=1, sides=6, hidden=True)
        s.chain("nhorn", ["Head"], [P(0, hx + 1.15, hz - 0.02), P(0, hx + 1.35, hz + 0.42)],
                [(0.09, 0.09), (0.02, 0.02)], mat=2, sides=5, hidden=True)
    elif kind == "rhino":
        s.chain("horn1", ["Head"], [P(0, hx + 1.15, hz - 0.02), P(0, hx + 1.65, hz + 0.95)],
                [(0.14, 0.22), (0.03, 0.05)], mat=2, sides=5, hidden=True)
        s.chain("horn2", ["Head"], [P(0, hx + 0.75, hz + 0.08), P(0, hx + 0.92, hz + 0.52)],
                [(0.10, 0.12), (0.02, 0.03)], mat=2, sides=5, hidden=True)
    return s


def build_pterosaur_or_archaeo(cid, name, c1, c2, c3, style="quetzal"):
    walk_fn, idle_fn = make_flyer_anims()
    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.7), (f"M_{cid}_2", c2, 0.65), (f"M_{cid}_3", c3, 0.35)], walk_fn, idle_fn)
    s.chain("torso", ["Torso"], [P(0, 1.1, 1.8), P(0, 0.2, 1.85), P(0, -0.7, 1.75)],
            [(0.34, 0.36), (0.48, 0.50), (0.28, 0.30)], parent="Root", belly=True)
    nlen = 2.3 if style == "quetzal" else 1.5
    s.chain("neck", ["Neck"], [P(0, 1.0, 1.85), P(0, nlen, 2.45)], [(0.24, 0.26), (0.18, 0.20)], parent="Torso")
    blen = 1.9 if style == "quetzal" else 0.85
    s.chain("head", ["Head"], [P(0, nlen - 0.05, 2.45), P(0, nlen + blen, 2.32)],
            [(0.22, 0.24), (0.04, 0.05)], parent="Neck", mat=2 if style == "quetzal" else 0)
    if style == "quetzal":
        s.chain("crest", ["Head"], [P(0, nlen + 0.25, 2.62), P(0, nlen - 0.55, 3.05)],
                [(0.06, 0.22), (0.03, 0.12)], mat=2, sides=5, hidden=True)
    tlen = 0.7 if style == "quetzal" else 2.5
    s.chain("tail", ["Tail1", "Tail2"],
            [P(0, -0.65, 1.75), P(0, -0.65 - tlen * 0.5, 1.68), P(0, -0.65 - tlen, 1.62)],
            [(0.18, 0.16), (0.12 if style == "eudimorph" else 0.24, 0.06), (0.28 if style != "quetzal" else 0.05, 0.04)],
            parent="Torso", mat=2 if style != "quetzal" else 0)

    wspan = 3.6 if style == "quetzal" else 2.4
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.16, nlen + 0.25, 2.52), (sx, 0.0, 0.0), 0.07, mat=2 if style != "quetzal" else 1)
        s.chain("wing" + side, ["Wing1." + side, "Wing2." + side],
                [P(sx * 0.35, 0.65, 1.92), P(sx * wspan * 0.52, 0.35, 1.98), P(sx * wspan, -0.35, 1.88)],
                [(0.52, 0.05), (0.44, 0.04), (0.12, 0.02)], parent="Torso", cuts=[1], side=(0.0, 1.0, 0.0), sides=6, mat=1)
        s.chain("leg" + side, ["Leg." + side],
                [P(sx * 0.24, -0.45, 1.62), P(sx * 0.30, -1.25, 0.95)],
                [(0.12, 0.12), (0.06, 0.06)], parent="Torso", sides=5)
    return s


def build_titanoboa(cid, name, c1, c2, c3):
    spine = [f"Spine{i+1}" for i in range(7)]
    amps = [0.10, 0.16, 0.22, 0.26, 0.28, 0.30, 0.32]
    walk_fn, idle_fn = make_swim_anims(spine, amps, vertical=False, has_flippers=False, has_jaw=True)
    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.45), (f"M_{cid}_2", c2, 0.6), (f"M_{cid}_3", c3, 0.25)], walk_fn, idle_fn)
    pts = [P(0.45 * math.sin(0.8 * k), 3.8 - 1.1 * k, 0.35 + (0.45 if k == 0 else 0.0)) for k in range(8)]
    rad = [(0.34, 0.26), (0.42, 0.38), (0.48, 0.44), (0.48, 0.44), (0.42, 0.38), (0.32, 0.30), (0.20, 0.20), (0.06, 0.06)]
    s.chain("spine", spine, pts, rad, parent="Root", cuts=[1, 2, 3, 4, 5, 6], belly=True)
    s.chain("jaw", ["Jaw"], [P(0, 3.6, 0.62), P(0, 4.35, 0.58)], [(0.24, 0.08), (0.12, 0.05)], parent="Spine1", mat=2, sides=6)
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Spine1", P(sx * 0.24, 3.95, 0.92), (sx, 0.0, 0.4), 0.08, mat=2)
    return s


def build_hominid(cid, name, c1, c2, c3):
    def walk_fn(t):
        rot = {}
        for side, ph in (("L", 0.0), ("R", 0.5)):
            a = TAU * (t - ph)
            rot["Leg1." + side] = (0.42 * math.sin(a), 0.0, 0.0)
            rot["Leg2." + side] = (0.55 * max(0.0, -math.cos(a)), 0.0, 0.0)
            rot["Arm1." + side] = (-0.38 * math.sin(a), 0.0, 0.0)
            rot["Arm2." + side] = (-0.25 * max(0.0, math.sin(a)), 0.0, 0.0)
        rot["Torso"] = (0.03 * sw(t, 2), 0.0, 0.06 * sw(t))
        rot["Head"] = (0.02 * sw(t, 2), 0.0, -0.05 * sw(t))
        return rot, {"Torso": (0.0, 0.0, 0.05 * abs(math.cos(TAU * t)))}

    def idle_fn(t):
        rot = {
            "Torso": (0.02 * sw(t), 0.0, 0.03 * sw(t, 1, 0.2)),
            "Head": (0.03 * sw(t, 1, 0.1), 0.0, 0.08 * sw(t, 1, 0.3)),
            "Arm1.R": (-0.25 * max(0.0, sw(t)), 0.0, -0.25 * max(0.0, sw(t))),
        }
        return rot, {}

    s = Spec(f"creature_{cid}", name, [(f"M_{cid}_1", c1, 0.75), (f"M_{cid}_2", c2, 0.8), (f"M_{cid}_3", c3, 0.3)], walk_fn, idle_fn)
    s.chain("torso", ["Torso"], [P(0, 0, 1.35), P(0, 0, 2.05), P(0, 0, 2.65)],
            [(0.34, 0.24), (0.42, 0.28), (0.30, 0.22)], parent="Root", belly=True)
    s.chain("head", ["Head"], [P(0, 0.02, 2.65), P(0, 0.05, 3.05), P(0, 0.05, 3.35)],
            [(0.18, 0.18), (0.28, 0.30), (0.20, 0.22)], parent="Torso", mat=1)
    for sx, side in SIDES_LR:
        bulb(s, "eye" + side, "Head", P(sx * 0.11, 0.30, 3.08), (0.0, -1.0, 0.0), 0.05, mat=2)
        s.chain("leg" + side, ["Leg1." + side, "Leg2." + side],
                [P(sx * 0.22, 0, 1.35), P(sx * 0.22, 0.05, 0.70), P(sx * 0.22, 0.12, 0.05)],
                [(0.17, 0.17), (0.13, 0.13), (0.12, 0.15)], parent="Root", cuts=[1], sides=6)
        s.chain("arm" + side, ["Arm1." + side, "Arm2." + side],
                [P(sx * 0.44, 0, 2.50), P(sx * 0.52, 0.04, 1.90), P(sx * 0.54, 0.12, 1.35)],
                [(0.13, 0.13), (0.10, 0.10), (0.08, 0.08)], parent="Torso", cuts=[1], sides=6, mat=1)
    return s


# =============================================================================
# 3. BẢNG PHÂN CÔNG ĐẦY ĐỦ CHO TOÀN BỘ 73 SINH VẬT MỚI
# =============================================================================
CUSTOM_CREATURES = [
    # Precambrian
    (1, "LUCA", lambda: build_microbe(1, "LUCA", (0.05, 0.75, 0.35, 1), (0.02, 0.35, 0.20, 1), (0.65, 1.0, 0.45, 1), "cell")),
    (2, "ChemoArchaea", lambda: build_microbe(2, "ChemoArchaea", (0.12, 0.32, 0.85, 1), (0.05, 0.15, 0.55, 1), (0.35, 0.85, 1.0, 1), "cell")),
    (3, "Cyanobacteria", lambda: build_microbe(3, "Cyanobacteria", (0.04, 0.72, 0.65, 1), (0.02, 0.42, 0.38, 1), (0.55, 1.0, 0.85, 1), "filament")),
    (4, "Stromatolite", lambda: build_flora_reef(4, "Stromatolite", (0.42, 0.38, 0.32, 1), (0.30, 0.28, 0.24, 1), (0.08, 0.65, 0.48, 1), "stromatolite")),
    (5, "EarlyEukaryote", lambda: build_microbe(5, "EarlyEukaryote", (0.52, 0.16, 0.72, 1), (0.32, 0.08, 0.48, 1), (1.0, 0.65, 0.20, 1), "cell")),
    (6, "Grypania", lambda: build_microbe(6, "Grypania", (0.85, 0.52, 0.10, 1), (0.55, 0.30, 0.05, 1), (1.0, 0.85, 0.25, 1), "spiral")),
    (777, "MeatCube", lambda: build_microbe(777, "MeatCube", (0.72, 0.08, 0.10, 1), (0.45, 0.04, 0.06, 1), (1.0, 0.92, 0.25, 1), "meat_cube")),
    (201, "Dickinsonia", lambda: build_cambrian_crawler_or_radiodont(201, "Dickinsonia", (0.78, 0.46, 0.28, 1), (0.90, 0.72, 0.52, 1), (0.95, 0.85, 0.40, 1), "dickinsonia")),
    (202, "Charnia", lambda: build_flora_reef(202, "Charnia", (0.45, 0.22, 0.55, 1), (0.72, 0.38, 0.82, 1), (0.95, 0.65, 1.0, 1), "charnia")),

    # Cambrian
    (203, "Anomalocaris", lambda: build_cambrian_crawler_or_radiodont(203, "Anomalocaris", (0.68, 0.20, 0.16, 1), (0.88, 0.52, 0.38, 1), (0.95, 0.82, 0.18, 1), "anomalocaris")),
    (204, "Opabinia", lambda: build_cambrian_crawler_or_radiodont(204, "Opabinia", (0.18, 0.46, 0.58, 1), (0.48, 0.72, 0.78, 1), (0.95, 0.35, 0.20, 1), "opabinia")),
    (205, "Hallucigenia", lambda: build_myriapod_or_scorpion(205, "Hallucigenia", (0.58, 0.22, 0.52, 1), (0.82, 0.55, 0.76, 1), (0.95, 0.85, 0.25, 1), "hallucigenia")),
    (206, "Pikaia", lambda: build_fish_or_shark(206, "Pikaia", (0.55, 0.68, 0.78, 1), (0.82, 0.88, 0.92, 1), (0.12, 0.12, 0.15, 1), "pikaia")),
    (207, "Wiwaxia", lambda: build_cambrian_crawler_or_radiodont(207, "Wiwaxia", (0.36, 0.42, 0.24, 1), (0.62, 0.66, 0.44, 1), (0.85, 0.78, 0.32, 1), "wiwaxia")),

    # Ordovician
    (208, "Cameroceras", lambda: build_cameroceras(208, "Cameroceras", (0.52, 0.28, 0.16, 1), (0.28, 0.14, 0.08, 1), (0.68, 0.36, 0.28, 1))),
    (209, "Astraspis", lambda: build_fish_or_shark(209, "Astraspis", (0.48, 0.38, 0.24, 1), (0.75, 0.68, 0.52, 1), (0.10, 0.10, 0.10, 1), "fish")),
    (210, "Megalograptus", lambda: build_myriapod_or_scorpion(210, "Megalograptus", (0.45, 0.26, 0.12, 1), (0.68, 0.48, 0.28, 1), (0.90, 0.65, 0.18, 1), "sea_scorpion")),
    (211, "Crinoid", lambda: build_flora_reef(211, "Crinoid", (0.35, 0.52, 0.32, 1), (0.78, 0.28, 0.48, 1), (0.98, 0.62, 0.76, 1), "crinoid")),
    (212, "Conodont", lambda: build_fish_or_shark(212, "Conodont", (0.28, 0.48, 0.56, 1), (0.65, 0.78, 0.82, 1), (0.92, 0.78, 0.15, 1), "conodont")),

    # Silurian
    (213, "Cooksonia", lambda: build_flora_reef(213, "Cooksonia", (0.18, 0.58, 0.22, 1), (0.25, 0.72, 0.28, 1), (0.92, 0.72, 0.14, 1), "cooksonia")),
    (214, "Pterygotus", lambda: build_myriapod_or_scorpion(214, "Pterygotus", (0.22, 0.36, 0.28, 1), (0.48, 0.62, 0.48, 1), (0.85, 0.25, 0.15, 1), "sea_scorpion")),
    (215, "Birkenia", lambda: build_fish_or_shark(215, "Birkenia", (0.32, 0.46, 0.62, 1), (0.72, 0.78, 0.85, 1), (0.88, 0.52, 0.18, 1), "fish")),
    (216, "Pneumodesmus", lambda: build_myriapod_or_scorpion(216, "Pneumodesmus", (0.36, 0.22, 0.14, 1), (0.58, 0.42, 0.28, 1), (0.85, 0.72, 0.25, 1), "myriapod")),
    (217, "Climatius", lambda: build_fish_or_shark(217, "Climatius", (0.26, 0.34, 0.28, 1), (0.68, 0.72, 0.62, 1), (0.92, 0.85, 0.65, 1), "climatius")),

    # Devonian
    (218, "Dunkleosteus", lambda: build_fish_or_shark(218, "Dunkleosteus", (0.18, 0.20, 0.24, 1), (0.52, 0.48, 0.42, 1), (0.88, 0.84, 0.72, 1), "dunkleosteus")),
    (219, "Tiktaalik", lambda: build_sprawler(219, "Tiktaalik", (0.32, 0.38, 0.20, 1), (0.66, 0.62, 0.42, 1), (0.90, 0.72, 0.15, 1), "plain")),
    (220, "Ichthyostega", lambda: build_sprawler(220, "Ichthyostega", (0.24, 0.34, 0.22, 1), (0.58, 0.56, 0.38, 1), (0.85, 0.55, 0.15, 1), "plain")),
    (221, "Stethacanthus", lambda: build_fish_or_shark(221, "Stethacanthus", (0.22, 0.26, 0.32, 1), (0.68, 0.70, 0.74, 1), (0.55, 0.42, 0.28, 1), "stethacanthus")),
    (222, "Coelacanth", lambda: build_fish_or_shark(222, "Coelacanth", (0.08, 0.22, 0.48, 1), (0.52, 0.62, 0.76, 1), (0.92, 0.85, 0.25, 1), "coelacanth")),
    (223, "Jaekelopterus", lambda: build_myriapod_or_scorpion(223, "Jaekelopterus", (0.38, 0.16, 0.12, 1), (0.65, 0.38, 0.26, 1), (0.95, 0.72, 0.18, 1), "sea_scorpion")),

    # Carboniferous
    (224, "Arthropleura", lambda: build_myriapod_or_scorpion(224, "Arthropleura", (0.18, 0.16, 0.12, 1), (0.52, 0.42, 0.24, 1), (0.85, 0.58, 0.15, 1), "arthropleura")),
    (225, "Hylonomus", lambda: build_sprawler(225, "Hylonomus", (0.20, 0.48, 0.18, 1), (0.65, 0.74, 0.42, 1), (0.95, 0.75, 0.12, 1), "plain")),
    (226, "Pulmonoscorpius", lambda: build_myriapod_or_scorpion(226, "Pulmonoscorpius", (0.34, 0.18, 0.08, 1), (0.58, 0.36, 0.16, 1), (0.92, 0.24, 0.12, 1), "scorpion")),
    (227, "Crassigyrinus", lambda: build_sprawler(227, "Crassigyrinus", (0.18, 0.26, 0.18, 1), (0.48, 0.52, 0.36, 1), (0.88, 0.68, 0.15, 1), "tiny_arms")),
    (228, "Lepidodendron", lambda: build_flora_reef(228, "Lepidodendron", (0.28, 0.22, 0.14, 1), (0.14, 0.48, 0.18, 1), (0.22, 0.65, 0.26, 1), "tree")),

    # Permian
    (229, "Dimetrodon", lambda: build_sprawler(229, "Dimetrodon", (0.36, 0.24, 0.12, 1), (0.66, 0.56, 0.38, 1), (0.78, 0.22, 0.12, 1), "sail")),
    (230, "Gorgonopsid", lambda: build_quad_dino_or_mammal(230, "Gorgonopsid", (0.38, 0.22, 0.14, 1), (0.62, 0.48, 0.34, 1), (0.94, 0.90, 0.78, 1), "sabertooth")),
    (231, "Helicoprion", lambda: build_fish_or_shark(231, "Helicoprion", (0.14, 0.24, 0.34, 1), (0.66, 0.72, 0.76, 1), (0.92, 0.88, 0.78, 1), "helicoprion")),
    (232, "Edaphosaurus", lambda: build_sprawler(232, "Edaphosaurus", (0.24, 0.38, 0.18, 1), (0.58, 0.64, 0.42, 1), (0.52, 0.68, 0.24, 1), "sail")),
    (233, "Diplocaulus", lambda: build_sprawler(233, "Diplocaulus", (0.28, 0.42, 0.34, 1), (0.72, 0.74, 0.56, 1), (0.92, 0.52, 0.18, 1), "boomerang")),
    (234, "Scutosaurus", lambda: build_sprawler(234, "Scutosaurus", (0.38, 0.32, 0.22, 1), (0.62, 0.56, 0.44, 1), (0.24, 0.20, 0.14, 1), "armor")),

    # Triassic
    (235, "Coelophysis", lambda: build_biped_dino_or_bird(235, "Coelophysis", (0.26, 0.44, 0.18, 1), (0.68, 0.66, 0.42, 1), (0.92, 0.62, 0.12, 1), "theropod")),
    (236, "Plateosaurus", lambda: build_biped_dino_or_bird(236, "Plateosaurus", (0.44, 0.34, 0.18, 1), (0.72, 0.64, 0.44, 1), (0.22, 0.48, 0.22, 1), "theropod")),
    (237, "Postosuchus", lambda: build_quad_dino_or_mammal(237, "Postosuchus", (0.36, 0.20, 0.12, 1), (0.66, 0.52, 0.36, 1), (0.88, 0.68, 0.16, 1), "quad")),
    (238, "Shonisaurus", lambda: build_marine_giant(238, "Shonisaurus", (0.12, 0.28, 0.42, 1), (0.72, 0.78, 0.84, 1), (0.92, 0.78, 0.18, 1), "ichthyosaur")),
    (239, "Lystrosaurus", lambda: build_quad_dino_or_mammal(239, "Lystrosaurus", (0.46, 0.32, 0.20, 1), (0.68, 0.56, 0.42, 1), (0.94, 0.90, 0.78, 1), "dicynodont")),
    (240, "Eudimorphodon", lambda: build_pterosaur_or_archaeo(240, "Eudimorphodon", (0.38, 0.26, 0.18, 1), (0.68, 0.52, 0.36, 1), (0.88, 0.32, 0.16, 1), "eudimorph")),

    # Jurassic
    (241, "Allosaurus", lambda: build_biped_dino_or_bird(241, "Allosaurus", (0.22, 0.28, 0.22, 1), (0.64, 0.60, 0.46, 1), (0.86, 0.18, 0.12, 1), "allosaurus")),
    (242, "Stegosaurus", lambda: build_quad_dino_or_mammal(242, "Stegosaurus", (0.24, 0.42, 0.20, 1), (0.66, 0.64, 0.42, 1), (0.82, 0.34, 0.14, 1), "stegosaurus")),
    (243, "Archaeopteryx", lambda: build_pterosaur_or_archaeo(243, "Archaeopteryx", (0.14, 0.18, 0.26, 1), (0.28, 0.48, 0.68, 1), (0.92, 0.68, 0.16, 1), "archaeo")),
    (244, "Diplodocus", lambda: build_quad_dino_or_mammal(244, "Diplodocus", (0.32, 0.36, 0.24, 1), (0.64, 0.62, 0.48, 1), (0.18, 0.18, 0.18, 1), "diplodocus")),
    (245, "Liopleurodon", lambda: build_marine_giant(245, "Liopleurodon", (0.10, 0.14, 0.20, 1), (0.68, 0.70, 0.68, 1), (0.88, 0.68, 0.14, 1), "pliosaur")),

    # Cretaceous
    (246, "Triceratops", lambda: build_quad_dino_or_mammal(246, "Triceratops", (0.38, 0.30, 0.18, 1), (0.68, 0.56, 0.36, 1), (0.92, 0.88, 0.76, 1), "triceratops")),
    (247, "Velociraptor", lambda: build_biped_dino_or_bird(247, "Velociraptor", (0.58, 0.36, 0.16, 1), (0.82, 0.68, 0.46, 1), (0.88, 0.24, 0.12, 1), "raptor")),
    (248, "Quetzalcoatlus", lambda: build_pterosaur_or_archaeo(248, "Quetzalcoatlus", (0.26, 0.32, 0.44, 1), (0.72, 0.68, 0.58, 1), (0.92, 0.42, 0.14, 1), "quetzal")),
    (249, "Ankylosaurus", lambda: build_quad_dino_or_mammal(249, "Ankylosaurus", (0.34, 0.36, 0.26, 1), (0.62, 0.58, 0.44, 1), (0.52, 0.46, 0.32, 1), "ankylosaurus")),

    # Paleogene
    (250, "Titanoboa", lambda: build_titanoboa(250, "Titanoboa", (0.18, 0.32, 0.14, 1), (0.56, 0.58, 0.32, 1), (0.88, 0.68, 0.14, 1))),
    (251, "Basilosaurus", lambda: build_marine_giant(251, "Basilosaurus", (0.14, 0.20, 0.28, 1), (0.66, 0.70, 0.74, 1), (0.12, 0.12, 0.12, 1), "basilosaurus")),
    (252, "Paraceratherium", lambda: build_quad_dino_or_mammal(252, "Paraceratherium", (0.42, 0.38, 0.34, 1), (0.62, 0.58, 0.52, 1), (0.15, 0.15, 0.15, 1), "paraceratherium")),
    (253, "Gastornis", lambda: build_biped_dino_or_bird(253, "Gastornis", (0.16, 0.22, 0.34, 1), (0.32, 0.38, 0.48, 1), (0.94, 0.58, 0.12, 1), "terror_bird")),
    (254, "Andrewsarchus", lambda: build_quad_dino_or_mammal(254, "Andrewsarchus", (0.44, 0.32, 0.20, 1), (0.68, 0.58, 0.42, 1), (0.20, 0.16, 0.12, 1), "sabertooth")),
    (255, "Eohippus", lambda: build_quad_dino_or_mammal(255, "Eohippus", (0.48, 0.28, 0.14, 1), (0.76, 0.62, 0.44, 1), (0.14, 0.10, 0.08, 1), "quad")),

    # Neogene
    (256, "Livyatan", lambda: build_marine_giant(256, "Livyatan", (0.16, 0.18, 0.22, 1), (0.68, 0.70, 0.72, 1), (0.94, 0.92, 0.84, 1), "livyatan")),
    (257, "Phorusrhacos", lambda: build_biped_dino_or_bird(257, "Phorusrhacos", (0.38, 0.28, 0.18, 1), (0.66, 0.56, 0.42, 1), (0.92, 0.68, 0.16, 1), "terror_bird")),
    (258, "Purussaurus", lambda: build_sprawler(258, "Purussaurus", (0.16, 0.28, 0.14, 1), (0.56, 0.58, 0.36, 1), (0.86, 0.72, 0.16, 1), "armor")),
    (259, "Deinotherium", lambda: build_quad_dino_or_mammal(259, "Deinotherium", (0.34, 0.32, 0.30, 1), (0.52, 0.50, 0.48, 1), (0.94, 0.90, 0.80, 1), "deinotherium")),
    (260, "Australopithecus", lambda: build_hominid(260, "Australopithecus", (0.36, 0.22, 0.12, 1), (0.54, 0.36, 0.22, 1), (0.10, 0.08, 0.06, 1))),

    # Quaternary
    (261, "Mammuthus", lambda: build_quad_dino_or_mammal(261, "Mammuthus", (0.32, 0.18, 0.08, 1), (0.48, 0.32, 0.18, 1), (0.95, 0.92, 0.82, 1), "mammoth")),
    (262, "Megatherium", lambda: build_quad_dino_or_mammal(262, "Megatherium", (0.42, 0.30, 0.18, 1), (0.62, 0.50, 0.36, 1), (0.88, 0.84, 0.72, 1), "sabertooth")),
    (263, "Coelodonta", lambda: build_quad_dino_or_mammal(263, "Coelodonta", (0.36, 0.26, 0.18, 1), (0.54, 0.44, 0.34, 1), (0.86, 0.82, 0.70, 1), "rhino")),
    (264, "Dodo", lambda: build_biped_dino_or_bird(264, "Dodo", (0.38, 0.44, 0.52, 1), (0.78, 0.76, 0.72, 1), (0.92, 0.74, 0.22, 1), "dodo")),
    (999, "HomoSapiens", lambda: build_hominid(999, "HomoSapiens", (0.12, 0.48, 0.76, 1), (0.86, 0.68, 0.54, 1), (0.0, 0.92, 1.0, 1))),
]


# =============================================================================
# 4. DỰNG BỔ SUNG 5 THIÊN THỂ CÒN THIẾU TRONG BLENDER 5.2 (CHIA KHU ZONE_*)
# =============================================================================
def export_selected_glb(filepath):
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format='GLB',
        use_selection=True,
        export_animations=True,
        export_animation_mode='ACTIONS'
    )


def build_and_export_spec(spec, out_path):
    purge()
    spec.finalize()
    ctx = bpy.context
    col = bpy.data.collections.new(spec.title)
    base.tag(col)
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
    push_to_nla(rig, [idle, walk])
    sc.frame_set(1)

    for o in list(ctx.selected_objects):
        o.select_set(False)
    ob.select_set(True)
    rig.select_set(True)
    ctx.view_layer.objects.active = rig
    export_selected_glb(out_path)


def build_sector_celestial_blender(filename, zones_spec, classify_fn, radius_fn, extras=None):
    purge()
    ctx = bpy.context
    col = bpy.data.collections.new("CelestialCol")
    base.tag(col)
    ctx.scene.collection.children.link(col)

    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=1.0)
    bm.faces.ensure_lookup_table()

    buckets = {z["id"]: [] for z in zones_spec}
    for f in bm.faces:
        c = f.calc_center_median().normalized()
        zid = classify_fn(c.x, c.y, c.z)
        tri = []
        for v in f.verts:
            u = v.co.normalized()
            r = radius_fn(u.x, u.y, u.z, zid)
            tri.append((u.x * r, u.y * r, u.z * r))
        buckets[zid].append(tri)
    bm.free()

    created_objs = []
    for z in zones_spec:
        tris = buckets[z["id"]]
        if not tris:
            continue
        verts, faces = [], []
        for t in tris:
            i0 = len(verts)
            verts.extend(t)
            faces.append((i0, i0 + 1, i0 + 2))
        me = bpy.data.meshes.new(z["id"])
        base.tag(me)
        me.from_pydata(verts, [], faces)
        mat = base.make_material(z["id"] + "_Mat", z["color"], z.get("rough", 0.65))
        if z.get("emit") and mat.node_tree:
            bsdf = mat.node_tree.nodes.get("Principled BSDF")
            if bsdf and "Emission Color" in bsdf.inputs:
                bsdf.inputs["Emission Color"].default_value = z["emit"]
                bsdf.inputs["Emission Strength"].default_value = z.get("emit_str", 1.2)
        me.materials.append(mat)
        me.update()
        ob = bpy.data.objects.new(z["id"], me)
        base.tag(ob)
        col.objects.link(ob)
        created_objs.append(ob)

    if extras:
        for ex in extras:
            me = bpy.data.meshes.new(ex["id"])
            base.tag(me)
            me.from_pydata(ex["verts"], [], ex["faces"])
            mat = base.make_material(ex["id"] + "_Mat", ex["color"], ex.get("rough", 0.4))
            if ex.get("emit") and mat.node_tree:
                bsdf = mat.node_tree.nodes.get("Principled BSDF")
                if bsdf and "Emission Color" in bsdf.inputs:
                    bsdf.inputs["Emission Color"].default_value = ex["emit"]
                    bsdf.inputs["Emission Strength"].default_value = ex.get("emit_str", 1.5)
            me.materials.append(mat)
            me.update()
            ob = bpy.data.objects.new(ex["id"], me)
            base.tag(ob)
            col.objects.link(ob)
            created_objs.append(ob)

    for o in list(ctx.selected_objects):
        o.select_set(False)
    for o in created_objs:
        o.select_set(True)
    ctx.view_layer.objects.active = created_objs[0]
    out_path = os.path.join(PLANETS_OUT_DIR, filename)
    bpy.ops.export_scene.gltf(filepath=out_path, export_format='GLB', use_selection=True)
    print(f"[PLANET BLENDER] {filename}: {round(os.path.getsize(out_path)/1024, 1)} KB")


def make_ring_mesh(inner_r, outer_r, segs=40, vertical=False):
    verts, faces = [], []
    for i in range(segs):
        a0, a1 = TAU * i / segs, TAU * (i + 1) / segs
        if vertical:
            # Dành cho vành đai nghiêng dọc 98 độ của Sao Thiên Vương (Uranus)
            p00 = (0.04, math.cos(a0) * inner_r, math.sin(a0) * inner_r)
            p01 = (0.0, math.cos(a0) * outer_r, math.sin(a0) * outer_r)
            p10 = (0.04, math.cos(a1) * inner_r, math.sin(a1) * inner_r)
            p11 = (0.0, math.cos(a1) * outer_r, math.sin(a1) * outer_r)
        else:
            p00 = (math.cos(a0) * inner_r, math.sin(a0) * inner_r, 0.04)
            p01 = (math.cos(a0) * outer_r, math.sin(a0) * outer_r, 0.0)
            p10 = (math.cos(a1) * inner_r, math.sin(a1) * inner_r, 0.04)
            p11 = (math.cos(a1) * outer_r, math.sin(a1) * outer_r, 0.0)
        b = len(verts)
        verts.extend([p00, p01, p11, p10])
        faces.append((b, b + 1, b + 2, b + 3))
    return verts, faces


def make_cone_beam(z_dir=1.0, length_b=3.4, rad=0.35, tilt_x=0.35):
    verts = [(0.0, 0.0, z_dir * 0.8)]
    segs = 14
    for i in range(segs):
        a = TAU * i / segs
        x = math.cos(a) * rad + z_dir * tilt_x
        y = math.sin(a) * rad
        z = z_dir * length_b
        verts.append((x, y, z))
    faces = []
    for i in range(segs):
        i1 = 1 + i
        i2 = 1 + ((i + 1) % segs)
        faces.append((0, i1, i2) if z_dir > 0 else (0, i2, i1))
    return verts, faces


def main():
    print("=== [1/3] XUẤT 9 SINH VẬT GỐC TỪ make_evolife_creatures.py ===")
    base_id_map = {
        "trilobite": 7,
        "orthoceras": 9,
        "eurypterus": 10,
        "meganeura": 11,
        "mosasaurus": 99,
        "spinosaurus": 100,
        "megalodon": 101,
        "brachiosaurus": 102,
        "smilodon": 103,
    }
    for key, cid in base_id_map.items():
        spec = base.REGISTRY[key]()
        out = os.path.join(CREATURES_OUT_DIR, f"creature_{cid}.glb")
        build_and_export_spec(spec, out)
        print(f"  -> [ID {cid}] {key}: {round(os.path.getsize(out)/1024, 1)} KB")

    print("\n=== [2/3] XUẤT 73 SINH VẬT MỚI QUA 13 KỶ ĐỊA CHẤT ===")
    for cid, label, builder in CUSTOM_CREATURES:
        spec = builder()
        out = os.path.join(CREATURES_OUT_DIR, f"creature_{cid}.glb")
        build_and_export_spec(spec, out)
        print(f"  -> [ID {cid}] {label}: {round(os.path.getsize(out)/1024, 1)} KB")

    print("\n=== [3/3] XUẤT BỔ SUNG 5 THIÊN THỂ CÒN LẠI (ĐỦ 13/13 HÀNH TINH & THIÊN THỂ) ===")
    # 308: Sao chổi Halley
    v_ion, f_ion = make_cone_beam(z_dir=1.0, length_b=3.8, rad=0.55, tilt_x=0.15)
    v_dust, f_dust = make_cone_beam(z_dir=1.0, length_b=3.3, rad=0.72, tilt_x=-0.55)
    build_sector_celestial_blender(
        "comet_halley.glb",
        [
            {"id": "Zone_IcyNucleus", "color": (0.25, 0.32, 0.42, 1), "rough": 0.85},
            {"id": "Zone_SublimationJets", "color": (0.55, 0.88, 1.0, 1), "rough": 0.3, "emit": (0.2, 0.75, 1.0, 1), "emit_str": 1.2},
        ],
        lambda x, y, z: "Zone_SublimationJets" if z > 0.35 else "Zone_IcyNucleus",
        lambda x, y, z, zid: 1.05 + 0.22 * math.sin(x * 4.0) * math.cos(y * 3.5),
        extras=[
            {"id": "Zone_IonTailBlue", "verts": v_ion, "faces": f_ion, "color": (0.15, 0.78, 1.0, 1), "emit": (0.12, 0.68, 1.0, 1), "emit_str": 1.8},
            {"id": "Zone_DustTailGold", "verts": v_dust, "faces": f_dust, "color": (0.95, 0.78, 0.42, 1), "emit": (0.75, 0.55, 0.22, 1), "emit_str": 1.1},
        ]
    )

    # 309: Sao Kim (Venus)
    build_sector_celestial_blender(
        "venus.glb",
        [
            {"id": "Zone_SulfuricClouds", "color": (0.94, 0.78, 0.36, 1), "rough": 0.5},
            {"id": "Zone_IshtarTerra", "color": (0.86, 0.56, 0.22, 1), "rough": 0.7},
            {"id": "Zone_AphroditeTerra", "color": (0.78, 0.44, 0.16, 1), "rough": 0.75},
            {"id": "Zone_MaatMonsVolcano", "color": (0.95, 0.32, 0.08, 1), "rough": 0.6, "emit": (0.45, 0.10, 0.02, 1), "emit_str": 1.0},
        ],
        lambda x, y, z: "Zone_IshtarTerra" if z > 0.65 else ("Zone_MaatMonsVolcano" if x > 0.55 and abs(z) < 0.3 else ("Zone_AphroditeTerra" if abs(z) < 0.28 and y > 0 else "Zone_SulfuricClouds")),
        lambda x, y, z, zid: 2.08 if zid == "Zone_MaatMonsVolcano" else (2.03 if zid != "Zone_SulfuricClouds" else 1.99)
    )

    # 310: Sao Thiên Vương (Uranus — nghiêng trục 98° có vành đai dọc!)
    v_ur, f_ur = make_ring_mesh(2.45, 2.95, segs=44, vertical=True)
    build_sector_celestial_blender(
        "uranus.glb",
        [
            {"id": "Zone_MethaneHaze", "color": (0.38, 0.86, 0.92, 1), "rough": 0.4},
            {"id": "Zone_TiltedSunlitPole", "color": (0.68, 0.95, 0.98, 1), "rough": 0.35},
            {"id": "Zone_DarkWinterPole", "color": (0.16, 0.52, 0.68, 1), "rough": 0.5},
        ],
        lambda x, y, z: "Zone_TiltedSunlitPole" if x > 0.6 else ("Zone_DarkWinterPole" if x < -0.6 else "Zone_MethaneHaze"),
        lambda x, y, z, zid: 1.92,
        extras=[
            {"id": "Zone_VerticalEpsilonRing", "verts": v_ur, "faces": f_ur, "color": (0.55, 0.88, 0.96, 1), "rough": 0.35}
        ]
    )

    # 311: Mặt trăng băng Europa
    build_sector_celestial_blender(
        "europa.glb",
        [
            {"id": "Zone_SmoothIceShell", "color": (0.86, 0.92, 0.98, 1), "rough": 0.25},
            {"id": "Zone_RedLineaeFractures", "color": (0.68, 0.34, 0.26, 1), "rough": 0.55},
            {"id": "Zone_ChaosIceRafts", "color": (0.52, 0.76, 0.90, 1), "rough": 0.35},
            {"id": "Zone_SouthWaterPlumes", "color": (0.25, 0.88, 1.0, 1), "rough": 0.2, "emit": (0.15, 0.72, 0.95, 1), "emit_str": 1.4},
        ],
        lambda x, y, z: "Zone_SouthWaterPlumes" if z < -0.72 else ("Zone_RedLineaeFractures" if abs(math.sin(x * 7.0 + y * 5.0)) < 0.22 else ("Zone_ChaosIceRafts" if x > 0.35 else "Zone_SmoothIceShell")),
        lambda x, y, z, zid: 2.04 if zid == "Zone_SouthWaterPlumes" else (1.96 if zid == "Zone_RedLineaeFractures" else 2.0)
    )

    # 312: Sao Neutron xung từ Pulsar
    v_bn, f_bn = make_cone_beam(z_dir=1.0, length_b=3.5, rad=0.26, tilt_x=0.45)
    v_bs, f_bs = make_cone_beam(z_dir=-1.0, length_b=3.5, rad=0.26, tilt_x=0.45)
    v_mag, f_mag = make_ring_mesh(1.55, 2.05, segs=36, vertical=True)
    build_sector_celestial_blender(
        "pulsar.glb",
        [
            {"id": "Zone_NeutronCrust", "color": (0.72, 0.88, 1.0, 1), "rough": 0.15, "emit": (0.35, 0.68, 1.0, 1), "emit_str": 2.0},
            {"id": "Zone_MagneticHotspots", "color": (0.95, 0.45, 1.0, 1), "rough": 0.1, "emit": (0.85, 0.25, 1.0, 1), "emit_str": 2.6},
        ],
        lambda x, y, z: "Zone_MagneticHotspots" if abs(z) > 0.65 else "Zone_NeutronCrust",
        lambda x, y, z, zid: 1.15,
        extras=[
            {"id": "Zone_RadiationBeamNorth", "verts": v_bn, "faces": f_bn, "color": (0.25, 0.95, 1.0, 1), "emit": (0.2, 0.9, 1.0, 1), "emit_str": 2.4},
            {"id": "Zone_RadiationBeamSouth", "verts": v_bs, "faces": f_bs, "color": (0.25, 0.95, 1.0, 1), "emit": (0.2, 0.9, 1.0, 1), "emit_str": 2.4},
            {"id": "Zone_MagnetosphereArcs", "verts": v_mag, "faces": f_mag, "color": (0.68, 0.35, 1.0, 1), "emit": (0.55, 0.22, 0.95, 1), "emit_str": 1.6},
        ]
    )

    print("\n✅ HOÀN TẤT XUẤT TOÀN BỘ MÔ HÌNH BLENDER 5.2!")


if __name__ == "__main__":
    main()
