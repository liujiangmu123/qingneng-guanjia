#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
青能管家原型场景化仿真数据生成器（锁定版）
依据：
  《青能管家_原型仿真数据生成规则_锁定版.md》
  《青能管家_全材料真实性与可阅读性优化总纲_锁定版.md》
"""

from __future__ import annotations

import json
import os
import random
from collections import defaultdict
from datetime import date, datetime, timedelta
from typing import Any

SEED = 20260318
TOTAL_DORMS = 36
STUDENTS_PER_DORM = 6
TOTAL_STUDENTS = TOTAL_DORMS * STUDENTS_PER_DORM
START_DATE = date(2026, 3, 9)
END_DATE = date(2026, 3, 29)
PERIOD_DAYS = (END_DATE - START_DATE).days + 1
INTERVALS_PER_DAY = 96
BUILDING_NAME = "7号学生宿舍楼北楼"
DORM_PREFIX = "7N-S"
CARBON_FACTOR = 0.4471
DEMO_DATE = date(2026, 3, 18)
DEMO_DORM_ID = "7N-S14"
NIGHT_CUTOFF_SLOT = 92  # 23:00
RESTORE_SLOT = 26  # 06:30
WEEKDAY_NAMES = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
BEHAVIOR_LABEL = {
    "normal": "常规型",
    "low_power": "低耗型",
    "high_device": "高电子设备型",
    "fluctuating": "波动型",
}


def slot_clock(slot: int) -> tuple[int, int, str]:
    minutes = slot * 15
    hour, minute = divmod(minutes, 60)
    return hour, minute, f"{hour:02d}:{minute:02d}"


def cn_date(d: date) -> str:
    return f"{d.year} 年 {d.month} 月 {d.day} 日"


def week_of(d: date) -> int:
    return (d - START_DATE).days // 7 + 1


def rng_for(*parts: Any) -> random.Random:
    material = "|".join(str(p) for p in parts)
    return random.Random(f"{SEED}:{material}")


def generate_dorm_profiles() -> list[dict[str, Any]]:
    types = ["normal"] * 21 + ["low_power"] * 5 + ["high_device"] * 5 + ["fluctuating"] * 5
    rng = rng_for("profiles")
    rng.shuffle(types)

    # 7N-S14 锁定为常规型演示宿舍
    types[13] = "normal"
    # 7N-S26 / 7N-S33 锁定为高电子设备型，用于晚间高负荷样本
    types[25] = "high_device"
    types[32] = "high_device"

    participants = [False] * TOTAL_DORMS
    participant_idx = [13]  # 7N-S14 必须参与
    others = [i for i in range(TOTAL_DORMS) if i != 13]
    rng.shuffle(others)
    participant_idx.extend(others[:17])
    for i in participant_idx:
        participants[i] = True

    # 参与组效果刻意分化，避免“人人下降”
    efficacy_pool = (
        [0.052, 0.048, 0.045, 0.042, 0.040, 0.038, 0.036]
        + [0.026, 0.022, 0.018, 0.015, 0.012]
        + [0.004, 0.000, -0.002, 0.002]
        + [-0.035, -0.048]
    )
    rng.shuffle(efficacy_pool)
    efficacy_iter = iter(efficacy_pool)

    # 台式机：约 20–22 台。高电子设备型优先。
    desktops = [0] * TOTAL_DORMS
    two_desktop = [32, 25]  # 7N-S33, 7N-S26
    one_desktop_candidates = [i for i in range(TOTAL_DORMS) if i not in two_desktop and i != 13]
    high_first = [i for i in one_desktop_candidates if types[i] == "high_device"]
    rest = [i for i in one_desktop_candidates if i not in high_first]
    rng.shuffle(rest)
    one_desktop = high_first + rest[: max(0, 17 - len(high_first))]
    for i in two_desktop:
        desktops[i] = 2
    for i in one_desktop:
        desktops[i] = 1

    profiles = []
    for i in range(TOTAL_DORMS):
        b_type = types[i]
        if i == 13:
            laptop_count = 4
            weekend_stay = 0.50
            stay_profile = "mixed"
            light_off = 0.86
        elif b_type == "low_power":
            laptop_count = rng.choice([2, 2, 3])
            weekend_stay = rng.uniform(0.28, 0.40)
            stay_profile = "out_heavy"
            light_off = rng.uniform(0.92, 0.97)
        elif b_type == "high_device":
            laptop_count = rng.choice([4, 5, 5])
            weekend_stay = rng.uniform(0.58, 0.72)
            stay_profile = "stay_heavy"
            light_off = rng.uniform(0.76, 0.86)
        elif b_type == "fluctuating":
            laptop_count = rng.choice([2, 3, 4])
            weekend_stay = rng.choice([0.22, 0.78])
            stay_profile = "out_heavy" if weekend_stay < 0.4 else "stay_heavy"
            light_off = rng.uniform(0.74, 0.90)
        else:
            laptop_count = rng.choice([3, 4, 4])
            weekend_stay = rng.uniform(0.44, 0.56)
            stay_profile = "mixed"
            light_off = rng.uniform(0.84, 0.92)

        # 少数宿舍周末几乎全员外出 / 几乎全员留宿
        if i in (5, 9, 19):
            weekend_stay = rng.uniform(0.12, 0.22)
            stay_profile = "out_heavy"
        if i in (11, 32, 33):
            weekend_stay = rng.uniform(0.78, 0.90)
            stay_profile = "stay_heavy"

        task_efficacy = 0.0
        if participants[i]:
            task_efficacy = 0.046 if i == 13 else next(efficacy_iter)

        floor = (i // 6) + 1
        profiles.append(
            {
                "dorm_id": f"{DORM_PREFIX}{i + 1:02d}",
                "floor": floor,
                "room_name": f"{floor}0{(i % 6) + 1}",
                "student_count": STUDENTS_PER_DORM,
                "behavior_type": b_type,
                "laptop_count": laptop_count,
                "desktop_count": desktops[i],
                "weekend_stay_prob": round(weekend_stay, 2),
                "weekend_stay_profile": stay_profile,
                "light_off_discipline": round(light_off, 2),
                "baseline_level": {"low_power": "low", "high_device": "high", "fluctuating": "variable"}.get(
                    b_type, "mid"
                ),
                "is_task_participant": participants[i],
                "task_efficacy": round(task_efficacy, 3),
            }
        )

    # 微调笔记本总量到约 128–132
    total_laptops = sum(p["laptop_count"] for p in profiles)
    idx = 0
    while total_laptops < 128:
        p = profiles[idx % TOTAL_DORMS]
        if p["dorm_id"] != DEMO_DORM_ID and p["laptop_count"] < 5:
            p["laptop_count"] += 1
            total_laptops += 1
        idx += 1
    while total_laptops > 132:
        p = profiles[idx % TOTAL_DORMS]
        if p["dorm_id"] != DEMO_DORM_ID and p["laptop_count"] > 2:
            p["laptop_count"] -= 1
            total_laptops -= 1
        idx += 1
    return profiles


def define_special_events() -> list[dict[str, Any]]:
    return [
        {
            "id": "EVT-20260311-01",
            "dorm_id": "7N-S06",
            "date": "2026-03-11",
            "type": "study_light_on",
            "category": "low_carbon_tip",
            "title": "晚自习离寝未关灯",
            "slot_start": 77,
            "slot_end": 84,
            "severity": "低",
            "status": "观察中",
        },
        {
            "id": "EVT-20260317-02",
            "dorm_id": "7N-S14",
            "date": "2026-03-17",
            "type": "study_light_on",
            "category": "low_carbon_tip",
            "title": "晚自习离寝照明未关闭",
            "slot_start": 77,
            "slot_end": 82,
            "severity": "低",
            "status": "观察中",
        },
        {
            "id": "EVT-20260318-03",
            "dorm_id": "7N-S18",
            "date": "2026-03-18",
            "type": "study_light_on",
            "category": "low_carbon_tip",
            "title": "晚自习时段照明空耗",
            "slot_start": 78,
            "slot_end": 84,
            "severity": "低",
            "status": "观察中",
        },
        {
            "id": "EVT-20260323-04",
            "dorm_id": "7N-S23",
            "date": "2026-03-23",
            "type": "study_light_on",
            "category": "low_carbon_tip",
            "title": "自习时段桌面设备待机",
            "slot_start": 78,
            "slot_end": 84,
            "severity": "低",
            "status": "观察中",
        },
        {
            "id": "EVT-20260318-05",
            "dorm_id": "7N-S26",
            "date": "2026-03-18",
            "type": "evening_high_load",
            "category": "high_load_warning",
            "title": "晚间用电持续高于历史基线",
            "slot_start": 86,
            "slot_end": 90,
            "severity": "中",
            "status": "待复核",
        },
        {
            "id": "EVT-20260325-06",
            "dorm_id": "7N-S33",
            "date": "2026-03-25",
            "type": "evening_high_load",
            "category": "high_load_warning",
            "title": "晚间高峰持续高负荷",
            "slot_start": 87,
            "slot_end": 91,
            "severity": "中",
            "status": "待复核",
        },
        {
            "id": "EVT-20260320-07",
            "dorm_id": "7N-S08",
            "date": "2026-03-20",
            "type": "surge_power_cut",
            "category": "surge_cut_investigation",
            "title": "瞬时高负荷并伴随断电待核查",
            "slot_start": 73,
            "slot_end": 78,
            "severity": "高",
            "status": "待复核",
        },
        {
            "id": "EVT-20260318-08",
            "dorm_id": "7N-S31",
            "date": "2026-03-18",
            "type": "data_quality_anomaly",
            "category": "data_quality",
            "title": "表计采集数据出现不连续跳变",
            "slot_start": 57,
            "slot_end": 58,
            "severity": "中",
            "status": "待复核",
        },
        {
            "id": "EVT-20260327-09",
            "dorm_id": "7N-S03",
            "date": "2026-03-27",
            "type": "data_quality_anomaly",
            "category": "data_quality",
            "title": "分表采集单点零值异常",
            "slot_start": 41,
            "slot_end": 41,
            "severity": "低",
            "status": "已确认",
        },
    ]


def day_offsets(dorm: dict[str, Any], cur_date: date) -> dict[str, int]:
    rng = rng_for("offset", dorm["dorm_id"], cur_date.isoformat())
    if cur_date.weekday() >= 5:
        return {
            "wake": 34 + rng.randint(0, 8),
            "day_busy": 40 + rng.randint(0, 4),
            "evening": 72 + rng.randint(-2, 2),
            "peak": 86 + rng.randint(0, 3),
        }
    return {
        "wake": 30 + rng.randint(-1, 2),
        "leave_am": 34 + rng.randint(-2, 2),
        "noon_in": 51 + rng.randint(-1, 2),
        "noon_out": 55 + rng.randint(-1, 1),
        "return_pm": 66 + rng.randint(-2, 4),
        "study_out": 76 + rng.randint(-1, 1),
        "study_in": 85 + rng.randint(0, 2),
        "peak": 88 + rng.randint(0, 3),
    }


def weekend_occupancy(dorm: dict[str, Any], cur_date: date) -> int:
    rng = rng_for("weekend-occ", dorm["dorm_id"], cur_date.isoformat())
    stay = sum(1 for _ in range(STUDENTS_PER_DORM) if rng.random() < dorm["weekend_stay_prob"])
    return max(0, min(6, stay))


def task_multiplier(dorm: dict[str, Any], day_idx: int, is_weekend: bool) -> float:
    if not dorm["is_task_participant"] or dorm["task_efficacy"] == 0:
        return 1.0
    week = day_idx // 7 + 1
    if week == 2:
        raw = 1.0 - dorm["task_efficacy"]
    elif week == 3:
        raw = 1.0 - dorm["task_efficacy"] * 0.55
    else:
        return 1.0
    raw = min(1.08, max(0.90, raw))
    if is_weekend:
        return 1.0 - (1.0 - raw) * 0.45
    return raw


def simulate_interval(
    dorm: dict[str, Any],
    cur_date: date,
    slot: int,
    day_idx: int,
    events: list[dict[str, Any]],
    weekend_stay: int,
) -> dict[str, Any]:
    hour, _minute, time_str = slot_clock(slot)
    is_weekend = cur_date.weekday() >= 5
    rng = rng_for("slot", dorm["dorm_id"], cur_date.isoformat(), slot)
    offsets = day_offsets(dorm, cur_date)
    power_available = 0 if slot < RESTORE_SLOT or slot >= NIGHT_CUTOFF_SLOT else 1

    rec = {
        "timestamp": f"{cur_date.isoformat()} {time_str}",
        "date": cur_date.isoformat(),
        "time": time_str,
        "slot": slot,
        "dorm_id": dorm["dorm_id"],
        "power_available": power_available,
        "occupancy_est": 6 if not power_available else 0,
        "lighting_power_w": 0.0,
        "laptop_power_w": 0.0,
        "desktop_power_w": 0.0,
        "phone_charge_power_w": 0.0,
        "small_device_power_w": 0.0,
        "total_power_w": 0.0,
        "interval_energy_kwh": 0.0,
        "is_weekend": int(is_weekend),
        "is_class_period": 0,
        "is_evening_study": 0,
        "data_quality_flag": "normal",
    }
    if not power_available:
        return rec

    laptops = dorm["laptop_count"]
    desktops = dorm["desktop_count"]
    tmult = task_multiplier(dorm, day_idx, is_weekend)
    need_light = hour < 9 or hour >= 18
    occupancy = 0
    lighting = 0.0
    laptop_w = 0.0
    desktop_w = 0.0
    phone_w = 0.0
    small_w = rng.uniform(2.4, 7.8)
    is_class = 0
    is_study = 0

    def add_laptops(active: int, lo: float, hi: float) -> float:
        if active <= 0:
            return rng.uniform(1.5, 5.5) if laptops else 0.0
        return active * rng.uniform(lo, hi) * tmult

    def add_desktops(active: int, lo: float, hi: float) -> float:
        if active <= 0:
            return 0.0
        return active * rng.uniform(lo, hi) * tmult

    if not is_weekend:
        if slot < offsets["leave_am"]:
            occupancy = rng.randint(4, 6) if slot >= offsets["wake"] else rng.randint(1, 3)
            lighting = rng.uniform(22, 40) * tmult if need_light else rng.uniform(0, 8)
            phone_w = occupancy * rng.uniform(3.0, 6.5)
            laptop_w = add_laptops(1 if laptops and rng.random() < 0.35 else 0, 25, 48)
            desktop_w = add_desktops(1 if desktops and rng.random() < 0.15 else 0, 90, 160)
        elif slot < offsets["noon_in"]:
            is_class = 1
            occupancy = 1 if rng.random() < 0.22 else 0
            lighting = 0.0
            phone_w = rng.uniform(1.5, 6.0) if occupancy else rng.uniform(0.0, 2.2)
            laptop_w = add_laptops(1 if occupancy and laptops and rng.random() < 0.4 else 0, 22, 45)
            desktop_w = add_desktops(1 if occupancy and desktops and rng.random() < 0.25 else 0, 90, 150)
        elif slot < offsets["noon_out"]:
            occupancy = rng.randint(3, 5)
            lighting = rng.uniform(0, 12)
            phone_w = occupancy * rng.uniform(3.5, 7.0)
            laptop_w = add_laptops(min(2, laptops) if laptops and rng.random() < 0.55 else 0, 28, 55)
            desktop_w = add_desktops(1 if desktops and rng.random() < 0.35 else 0, 100, 170)
        elif slot < offsets["return_pm"]:
            is_class = 1
            occupancy = 1 if rng.random() < 0.28 else 0
            lighting = 0.0
            phone_w = rng.uniform(1.8, 7.0) if occupancy else rng.uniform(0.0, 2.4)
            laptop_w = add_laptops(1 if occupancy and laptops and rng.random() < 0.45 else 0, 24, 50)
            desktop_w = add_desktops(1 if occupancy and desktops and rng.random() < 0.2 else 0, 90, 150)
        elif slot < offsets["study_out"]:
            occupancy = rng.randint(3, 5)
            lighting = rng.uniform(24, 40) * tmult if need_light else rng.uniform(0, 10)
            phone_w = occupancy * rng.uniform(3.2, 6.8)
            laptop_w = add_laptops(min(2, laptops) if laptops else 0, 30, 60)
            desktop_w = add_desktops(desktops if desktops and rng.random() < 0.45 else 0, 110, 190)
        elif slot < offsets["study_in"]:
            is_study = 1
            forgot = rng.random() > dorm["light_off_discipline"]
            if tmult < 0.97:
                forgot = forgot and rng.random() > 0.72
            occupancy = 1 if rng.random() < 0.18 else 0
            lighting = rng.uniform(22, 36) if (occupancy or forgot) else 0.0
            phone_w = rng.uniform(2.0, 8.0) if occupancy else rng.uniform(0.0, 2.0)
            laptop_w = add_laptops(1 if occupancy and laptops else 0, 20, 40) if occupancy else rng.uniform(1.8, 6.0)
            desktop_w = add_desktops(1 if occupancy and desktops else 0, 80, 140)
        else:
            occupancy = rng.randint(5, 6)
            lighting = rng.uniform(28, 44) * tmult
            active_l = min(laptops, rng.randint(max(1, laptops - 2), laptops) if laptops else 0)
            laptop_w = add_laptops(active_l, 32, 62)
            desktop_w = add_desktops(desktops, 120, 210) if desktops else 0.0
            phone_w = occupancy * rng.uniform(4.0, 8.5) * tmult
            small_w += rng.uniform(3.0, 10.0)
            if offsets["peak"] <= slot <= offsets["peak"] + 2:
                laptop_w *= 1.10
                desktop_w *= 1.12
    else:
        occupancy = weekend_stay
        if slot < offsets["wake"]:
            occupancy = max(0, weekend_stay - rng.randint(1, 3))
            lighting = rng.uniform(12, 24) if need_light and occupancy else 0.0
            phone_w = occupancy * rng.uniform(2.5, 5.5)
            laptop_w = add_laptops(1 if occupancy and laptops and rng.random() < 0.2 else 0, 22, 40)
        elif slot < offsets["evening"]:
            occupancy = max(0, weekend_stay + rng.randint(-1, 1))
            occupancy = min(6, occupancy)
            lighting = rng.uniform(0, 10) if hour >= 18 else 0.0
            use_p = 0.22 if occupancy <= 2 else 0.34
            active_l = sum(1 for _ in range(min(laptops, max(occupancy, 0))) if rng.random() < use_p)
            laptop_w = add_laptops(active_l, 28, 55)
            desktop_w = add_desktops(desktops if occupancy >= 1 and rng.random() < 0.28 else 0, 100, 170)
            phone_w = max(0, occupancy) * rng.uniform(2.8, 6.0)
        else:
            occupancy = max(weekend_stay, rng.randint(3, 6)) if weekend_stay >= 2 else weekend_stay
            occupancy = min(6, occupancy)
            lighting = rng.uniform(26, 42) * tmult if occupancy else 0.0
            active_l = min(laptops, max(0, occupancy - rng.randint(0, 2)))
            laptop_w = add_laptops(active_l, 32, 60)
            desktop_w = add_desktops(desktops if occupancy >= 1 and rng.random() < 0.55 else 0, 110, 190)
            phone_w = max(0, occupancy) * rng.uniform(3.5, 7.2)
            small_w += rng.uniform(2.0, 8.0)

    quality = "normal"
    for ev in events:
        if ev["dorm_id"] != dorm["dorm_id"] or ev["date"] != cur_date.isoformat():
            continue
        if ev["type"] == "study_light_on" and ev["slot_start"] <= slot <= ev["slot_end"]:
            lighting = max(lighting, rng.uniform(30.0, 38.0))
        elif ev["type"] == "evening_high_load" and ev["slot_start"] <= slot <= ev["slot_end"]:
            laptop_w *= 1.45
            desktop_w = max(desktop_w * 1.35, 280.0 if desktops else desktop_w)
            phone_w *= 1.2
        elif ev["type"] == "surge_power_cut":
            if slot == ev["slot_start"]:
                lighting = 38.0
                laptop_w = 140.0
                desktop_w = 980.0
                phone_w = 40.0
            elif ev["slot_start"] < slot <= ev["slot_end"]:
                lighting = laptop_w = desktop_w = phone_w = small_w = 0.0
                occupancy = 0
                rec["power_available"] = 0
        elif ev["type"] == "data_quality_anomaly" and ev["slot_start"] <= slot <= ev["slot_end"]:
            if ev["id"].endswith("08"):
                quality = "suspected_spike" if slot == ev["slot_start"] else "suspected_zero"
                if quality == "suspected_spike":
                    laptop_w = 520.0
                else:
                    laptop_w = lighting = phone_w = small_w = 0.0
            else:
                quality = "suspected_zero"
                laptop_w = lighting = phone_w = small_w = desktop_w = 0.0

    if rec["power_available"] == 0:
        lighting = laptop_w = desktop_w = phone_w = small_w = 0.0

    total = lighting + laptop_w + desktop_w + phone_w + small_w
    if total > 0 and rec["power_available"] == 1:
        total *= rng.uniform(0.965, 1.035)

    rec.update(
        {
            "occupancy_est": occupancy,
            "lighting_power_w": round(lighting, 1),
            "laptop_power_w": round(laptop_w, 1),
            "desktop_power_w": round(desktop_w, 1),
            "phone_charge_power_w": round(phone_w, 1),
            "small_device_power_w": round(small_w, 1),
            "total_power_w": round(total, 1),
            "interval_energy_kwh": round(total * 0.25 / 1000.0, 4),
            "is_class_period": is_class,
            "is_evening_study": is_study,
            "data_quality_flag": quality,
        }
    )
    return rec


def inject_sparse_quality(records: list[dict[str, Any]]) -> None:
    rng = rng_for("quality-noise")
    candidates = [
        r
        for r in records
        if r["power_available"] == 1 and r["data_quality_flag"] == "normal" and 32 <= r["slot"] <= 70
    ]
    rng.shuffle(candidates)
    for rec in candidates[:28]:
        rec["data_quality_flag"] = rng.choice(["delayed", "missing", "suspected_zero"])
        if rec["data_quality_flag"] == "missing":
            rec["total_power_w"] = 0.0
            rec["interval_energy_kwh"] = 0.0


def window_rows(records: list[dict[str, Any]], dorm_id: str, day: str, start: int, end: int) -> list[dict[str, Any]]:
    return [r for r in records if r["dorm_id"] == dorm_id and r["date"] == day and start <= r["slot"] <= end]


def previous_same_weekday(day: date) -> date | None:
    prev = day - timedelta(days=7)
    if prev < START_DATE:
        return None
    return prev


def enrich_events(
    events: list[dict[str, Any]],
    records: list[dict[str, Any]],
    profiles: list[dict[str, Any]],
) -> list[dict[str, Any]]:
    by_id = {p["dorm_id"]: p for p in profiles}
    enriched = []
    for ev in events:
        p = by_id[ev["dorm_id"]]
        rows = window_rows(records, ev["dorm_id"], ev["date"], ev["slot_start"], ev["slot_end"])
        peak = max(rows, key=lambda r: r["total_power_w"]) if rows else None
        avg_now = sum(r["total_power_w"] for r in rows) / len(rows) if rows else 0.0
        energy = sum(r["interval_energy_kwh"] for r in rows)
        prev = previous_same_weekday(date.fromisoformat(ev["date"]))
        base_rows = window_rows(records, ev["dorm_id"], prev.isoformat(), ev["slot_start"], ev["slot_end"]) if prev else []
        base_avg = sum(r["total_power_w"] for r in base_rows) / len(base_rows) if base_rows else avg_now * 0.45
        start_t = slot_clock(ev["slot_start"])[2]
        end_t = slot_clock(ev["slot_end"] + 1)[2]
        location = f"{BUILDING_NAME} · {p['floor']}层 · {ev['dorm_id']}"
        if ev["type"] == "study_light_on":
            value = f"持续照明 {max(r['lighting_power_w'] for r in rows):.0f} W" if rows else "持续照明"
            baseline = f"历史同时段约 {max(4.0, base_avg):.0f} W"
            extra = f"较历史同期大约多 {max(0.0, energy - (base_avg * 0.25 / 1000.0 * len(rows))):.3f} kWh"
            explanation = "晚自习离寝后仍有持续照明负荷，建议离开宿舍前随手关灯。这是低碳提醒，不是安全告警。"
            evidence = [f"{start_t}—{end_t} 照明持续偏高", extra, "不推断具体人员行为"]
        elif ev["type"] == "evening_high_load":
            value = f"峰值功率 {peak['total_power_w']:.0f} W" if peak else "持续高负荷"
            baseline = f"历史同时段约 {base_avg:.0f} W"
            explanation = "晚间返寝后用电持续高于自身近期基线，建议检查是否有多台设备同时高负载运行。"
            evidence = [
                f"{start_t}—{end_t} 连续高于自身基线",
                f"该寝现有笔记本 {p['laptop_count']} 台、台式机 {p['desktop_count']} 台",
                "不武断定性具体电器违规",
            ]
        elif ev["type"] == "surge_power_cut":
            value = f"{start_t} 突增至 {peak['total_power_w']:.0f} W 随后归零" if peak else "瞬时高负荷后归零"
            baseline = f"常态同时段约 {base_avg:.0f} W"
            explanation = "短时出现功率跃升后回路断电归零，系统只保留复核线索，不替代空开保护。"
            evidence = ["瞬时尖峰后连续读数为 0", "等待宿管现场核验", "不替代空开与漏电保护"]
        else:
            value = "读数出现 0 与跳变" if ev["id"].endswith("08") else "单点缺失 0.0 W"
            baseline = "相邻回路平稳"
            explanation = "更接近采集或通信异常。该时段已标记数据质量，并暂停进入积分与成效计算。"
            evidence = ["相邻分表无同步波动", "已标记质量状态", "不作为学生行为判断"]
        enriched.append(
            {
                **ev,
                "location": location,
                "time_range": f"{start_t}—{end_t}",
                "value": value,
                "baseline": baseline,
                "explanation": explanation,
                "evidence": evidence,
                "avg_power_w": round(avg_now, 1),
                "peak_power_w": round(peak["total_power_w"], 1) if peak else 0.0,
            }
        )
    return enriched


def aggregate(records: list[dict[str, Any]]) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    hourly: dict[tuple[str, str, int], dict[str, Any]] = {}
    daily: dict[tuple[str, str], dict[str, Any]] = {}
    for r in records:
        hour = r["slot"] // 4
        hk = (r["date"], r["dorm_id"], hour)
        if hk not in hourly:
            hourly[hk] = {
                "timestamp": f"{r['date']} {hour:02d}:00",
                "date": r["date"],
                "hour": f"{hour:02d}:00",
                "dorm_id": r["dorm_id"],
                "energy_kwh": 0.0,
                "avg_power_w": 0.0,
                "max_power_w": 0.0,
                "samples": 0,
                "is_weekend": r["is_weekend"],
            }
        h = hourly[hk]
        h["energy_kwh"] += r["interval_energy_kwh"]
        h["avg_power_w"] += r["total_power_w"]
        h["max_power_w"] = max(h["max_power_w"], r["total_power_w"])
        h["samples"] += 1

        dk = (r["date"], r["dorm_id"])
        if dk not in daily:
            daily[dk] = {
                "date": r["date"],
                "dorm_id": r["dorm_id"],
                "day_energy_kwh": 0.0,
                "peak_power_w": 0.0,
                "peak_time": "",
                "night_energy_kwh": 0.0,
                "is_weekend": r["is_weekend"],
            }
        d = daily[dk]
        d["day_energy_kwh"] += r["interval_energy_kwh"]
        if r["total_power_w"] > d["peak_power_w"]:
            d["peak_power_w"] = r["total_power_w"]
            d["peak_time"] = r["time"]
        if r["slot"] < RESTORE_SLOT or r["slot"] >= NIGHT_CUTOFF_SLOT:
            d["night_energy_kwh"] += r["interval_energy_kwh"]

    hourly_rows = []
    for key in sorted(hourly):
        h = hourly[key]
        hourly_rows.append(
            {
                **h,
                "energy_kwh": round(h["energy_kwh"], 4),
                "avg_power_w": round(h["avg_power_w"] / h["samples"], 1),
                "max_power_w": round(h["max_power_w"], 1),
            }
        )
    daily_rows = [
        {
            **daily[k],
            "day_energy_kwh": round(daily[k]["day_energy_kwh"], 3),
            "peak_power_w": round(daily[k]["peak_power_w"], 1),
            "night_energy_kwh": round(daily[k]["night_energy_kwh"], 4),
        }
        for k in sorted(daily)
    ]
    return hourly_rows, daily_rows


def compute_tasks(profiles: list[dict[str, Any]], daily: list[dict[str, Any]]) -> list[dict[str, Any]]:
    buckets: dict[str, dict[str, float]] = {
        p["dorm_id"]: {"w1": 0.0, "w2": 0.0, "w3": 0.0, "w1wd": 0.0, "w2wd": 0.0} for p in profiles
    }
    for row in daily:
        week = week_of(date.fromisoformat(row["date"]))
        key = f"w{week}"
        buckets[row["dorm_id"]][key] += row["day_energy_kwh"]
        if row["is_weekend"] == 0 and week in (1, 2):
            buckets[row["dorm_id"]][f"w{week}wd"] += row["day_energy_kwh"]
    results = []
    by_id = {p["dorm_id"]: p for p in profiles}
    for dorm_id, vals in sorted(buckets.items()):
        p = by_id[dorm_id]
        change = ((vals["w2"] - vals["w1"]) / vals["w1"] * 100.0) if vals["w1"] else 0.0
        results.append(
            {
                "dorm_id": dorm_id,
                "room_name": p["room_name"],
                "behavior_type": p["behavior_type"],
                "is_participant": p["is_task_participant"],
                "week1_baseline_kwh": round(vals["w1"], 2),
                "week2_task_kwh": round(vals["w2"], 2),
                "week3_track_kwh": round(vals["w3"], 2),
                "week1_workday_kwh": round(vals["w1wd"], 3),
                "week2_workday_kwh": round(vals["w2wd"], 3),
                "week2_change_pct": round(change, 2),
                "week2_improvement_pct": round(-change, 2),
            }
        )
    return results


def management_summary(daily: list[dict[str, Any]]) -> list[dict[str, Any]]:
    by_day: dict[str, dict[str, Any]] = {}
    for row in daily:
        d = row["date"]
        if d not in by_day:
            by_day[d] = {
                "date": d,
                "building": BUILDING_NAME,
                "total_dorms": TOTAL_DORMS,
                "total_students": TOTAL_STUDENTS,
                "total_energy_kwh": 0.0,
                "min_dorm_kwh": 999.0,
                "max_dorm_kwh": 0.0,
                "is_weekend": row["is_weekend"],
            }
        item = by_day[d]
        item["total_energy_kwh"] += row["day_energy_kwh"]
        item["min_dorm_kwh"] = min(item["min_dorm_kwh"], row["day_energy_kwh"])
        item["max_dorm_kwh"] = max(item["max_dorm_kwh"], row["day_energy_kwh"])
    out = []
    for d, item in sorted(by_day.items()):
        total = item["total_energy_kwh"]
        out.append(
            {
                "date": d,
                "building": item["building"],
                "total_dorms": item["total_dorms"],
                "total_students": item["total_students"],
                "total_energy_kwh": round(total, 2),
                "avg_dorm_kwh": round(total / TOTAL_DORMS, 2),
                "min_dorm_kwh": round(item["min_dorm_kwh"], 2),
                "max_dorm_kwh": round(item["max_dorm_kwh"], 2),
                "carbon_kg": round(total * CARBON_FACTOR, 2),
                "is_weekend": item["is_weekend"],
            }
        )
    return out


def run_checks(
    records: list[dict[str, Any]],
    hourly: list[dict[str, Any]],
    daily: list[dict[str, Any]],
    tasks: list[dict[str, Any]],
    events: list[dict[str, Any]],
    profiles: list[dict[str, Any]],
) -> None:
    print(">>> 正在执行规则检查...")
    night_leak = sum(
        1 for r in records if (r["slot"] < RESTORE_SLOT or r["slot"] >= NIGHT_CUTOFF_SLOT) and r["total_power_w"] > 0
    )
    assert night_leak == 0, f"23:00 后仍有 {night_leak} 条非零负荷"
    print("  [PASS] 23:00—06:30 正常负荷归零")

    study = [r["total_power_w"] for r in records if r["is_weekend"] == 0 and 77 <= r["slot"] <= 84]
    peak = [r["total_power_w"] for r in records if r["is_weekend"] == 0 and 85 <= r["slot"] <= 91]
    avg_study, avg_peak = sum(study) / len(study), sum(peak) / len(peak)
    assert avg_study < avg_peak * 0.45, f"晚自习 {avg_study:.1f}W 未明显低于晚峰 {avg_peak:.1f}W"
    print(f"  [PASS] 晚自习 {avg_study:.1f}W < 晚峰 {avg_peak:.1f}W")

    class_p = [r["total_power_w"] for r in records if r["is_weekend"] == 0 and 34 <= r["slot"] <= 48]
    weekend_p = [r["total_power_w"] for r in records if r["is_weekend"] == 1 and 36 <= r["slot"] <= 72]
    avg_class, avg_wknd = sum(class_p) / len(class_p), sum(weekend_p) / len(weekend_p)
    assert avg_wknd > avg_class * 1.25, f"周末白天 {avg_wknd:.1f}W 未高于上课 {avg_class:.1f}W"
    print(f"  [PASS] 周末白天 {avg_wknd:.1f}W > 上课时段 {avg_class:.1f}W")

    weekday_kwh = [r["day_energy_kwh"] for r in daily if r["is_weekend"] == 0]
    weekend_kwh = [r["day_energy_kwh"] for r in daily if r["is_weekend"] == 1]
    avg_wd = sum(weekday_kwh) / len(weekday_kwh)
    assert 0.9 <= avg_wd <= 2.4, f"工作日均电量 {avg_wd:.2f} 不合理"
    over5 = sum(1 for r in daily if r["day_energy_kwh"] >= 5.0)
    event_days = {(e["dorm_id"], e["date"]) for e in events if e["type"] == "surge_power_cut"}
    unexplained = [
        r for r in daily if r["day_energy_kwh"] >= 5.0 and (r["dorm_id"], r["date"]) not in event_days
    ]
    assert len(unexplained) <= 2, f"过多无法解释的 5kWh+ 日：{len(unexplained)}"
    print(f"  [PASS] 工作日均 {avg_wd:.2f} kWh，周末均 {sum(weekend_kwh)/len(weekend_kwh):.2f} kWh，≥5kWh 日 {over5} 个")

    laptops = sum(p["laptop_count"] for p in profiles)
    desktops = sum(p["desktop_count"] for p in profiles)
    assert 118 <= laptops <= 140, f"笔记本 {laptops} 偏离 60% 口径"
    assert 18 <= desktops <= 24, f"台式机 {desktops} 偏离 10% 口径"
    print(f"  [PASS] 笔记本 {laptops} 台 / 台式机 {desktops} 台")

    parts = [t for t in tasks if t["is_participant"]]
    avg_imp = sum(t["week2_improvement_pct"] for t in parts) / len(parts)
    improved = sum(1 for t in parts if t["week2_improvement_pct"] > 2.0)
    worse = sum(1 for t in parts if t["week2_improvement_pct"] < -0.3)
    assert 3.5 <= avg_imp <= 8.5, f"任务组改善 {avg_imp:.2f}% 不在 4%–8% 附近"
    assert worse >= 1, "参与组缺少不降反升样本"
    print(f"  [PASS] 参与组改善 {avg_imp:.2f}%（明显下降 {improved}，不降反升 {worse}）")

    hashes = defaultdict(int)
    by_key: dict[tuple[str, str], list[float]] = defaultdict(list)
    for r in records:
        by_key[(r["dorm_id"], r["date"])].append(r["total_power_w"])
    for series in by_key.values():
        hashes[tuple(round(x, 1) for x in series)] += 1
    assert max(hashes.values()) == 1, "存在完全相同的日曲线"
    print("  [PASS] 宿舍日曲线互不复制")

    flagged = sum(1 for r in records if r["data_quality_flag"] != "normal")
    completeness = (len(records) - flagged) / len(records) * 100
    assert completeness >= 99.9, f"完整率 {completeness:.3f}% 过低"
    print(f"  [PASS] 数据完整率 {completeness:.3f}%")

    s15 = sum(r["interval_energy_kwh"] for r in records)
    sh = sum(r["energy_kwh"] for r in hourly)
    sd = sum(r["day_energy_kwh"] for r in daily)
    assert abs(s15 - sh) < 1 and abs(s15 - sd) < 1, "聚合不守恒"
    print(f"  [PASS] 15min/小时/日电量守恒（{s15:.2f} kWh）")
    assert 8 <= len(events) <= 12
    print(f"  [PASS] 事件数量 {len(events)}")


def lookup_daily(daily: list[dict[str, Any]], dorm_id: str, day: str) -> dict[str, Any]:
    return next(item for item in daily if item["dorm_id"] == dorm_id and item["date"] == day)


def floor_avg(daily: list[dict[str, Any]], profiles: list[dict[str, Any]], day: str, floor: int) -> float:
    ids = {p["dorm_id"] for p in profiles if p["floor"] == floor}
    rows = [r for r in daily if r["date"] == day and r["dorm_id"] in ids]
    return sum(r["day_energy_kwh"] for r in rows) / len(rows)


def building_hourly_trend(hourly: list[dict[str, Any]], profiles: list[dict[str, Any]], day: str) -> list[dict[str, Any]]:
    by_id = {p["dorm_id"]: p for p in profiles}
    acc: dict[str, dict[str, float]] = {}
    for row in hourly:
        if row["date"] != day:
            continue
        hour = row["hour"]
        if hour not in acc:
            acc[hour] = {"7号楼北楼": 0.0, "1层": 0.0, "2层": 0.0, "3层": 0.0, "4层": 0.0, "5层": 0.0, "6层": 0.0}
        acc[hour]["7号楼北楼"] += row["avg_power_w"]
        acc[hour][f"{by_id[row['dorm_id']]['floor']}层"] += row["avg_power_w"]
    return [{"label": hour, **{k: round(v) for k, v in acc[hour].items()}} for hour in sorted(acc)]


def day_curve(records: list[dict[str, Any]], dorm_id: str, day: str) -> list[dict[str, Any]]:
    return [
        {"time": r["time"], "slot": r["slot"], "power": r["total_power_w"], "occupancy": r["occupancy_est"]}
        for r in records
        if r["dorm_id"] == dorm_id and r["date"] == day
    ]


def week_points(
    daily: list[dict[str, Any]],
    profiles: list[dict[str, Any]],
    dorm_id: str,
    week_start: date,
) -> list[dict[str, Any]]:
    p = next(item for item in profiles if item["dorm_id"] == dorm_id)
    points = []
    for i in range(7):
        cur = week_start + timedelta(days=i)
        cur_s = cur.isoformat()
        row = lookup_daily(daily, dorm_id, cur_s)
        prev = previous_same_weekday(cur)
        baseline = lookup_daily(daily, dorm_id, prev.isoformat())["day_energy_kwh"] if prev else row["day_energy_kwh"]
        points.append(
            {
                "label": WEEKDAY_NAMES[i],
                "用电": round(row["day_energy_kwh"], 2),
                "自身基线": round(baseline, 2),
                "同层均值": round(floor_avg(daily, profiles, cur_s, p["floor"]), 2),
            }
        )
    return points


def month_points(tasks_row: dict[str, Any], floor_weeks: dict[str, float]) -> list[dict[str, Any]]:
    return [
        {
            "label": "第1周·基线",
            "用电": tasks_row["week1_baseline_kwh"],
            "自身基线": tasks_row["week1_baseline_kwh"],
            "同层均值": floor_weeks["w1"],
        },
        {
            "label": "第2周·任务",
            "用电": tasks_row["week2_task_kwh"],
            "自身基线": tasks_row["week1_baseline_kwh"],
            "同层均值": floor_weeks["w2"],
        },
        {
            "label": "第3周·跟踪",
            "用电": tasks_row["week3_track_kwh"],
            "自身基线": tasks_row["week1_baseline_kwh"],
            "同层均值": floor_weeks["w3"],
        },
    ]


def floor_week_avgs(daily: list[dict[str, Any]], profiles: list[dict[str, Any]], floor: int) -> dict[str, float]:
    ids = {p["dorm_id"] for p in profiles if p["floor"] == floor}
    acc = {"w1": 0.0, "w2": 0.0, "w3": 0.0}
    counts = {"w1": 0, "w2": 0, "w3": 0}
    for row in daily:
        if row["dorm_id"] not in ids:
            continue
        key = f"w{week_of(date.fromisoformat(row['date']))}"
        acc[key] += row["day_energy_kwh"]
        counts[key] += 1
    dorms_on_floor = max(1, len(ids))
    return {k: round(acc[k] / dorms_on_floor, 2) for k in acc}


def distribution_for_day(daily: list[dict[str, Any]], profiles: list[dict[str, Any]], day: str) -> list[dict[str, Any]]:
    prev = previous_same_weekday(date.fromisoformat(day))
    out = []
    for floor in range(1, 7):
        ids = {p["dorm_id"] for p in profiles if p["floor"] == floor}
        today = sum(r["day_energy_kwh"] for r in daily if r["date"] == day and r["dorm_id"] in ids)
        before = (
            sum(r["day_energy_kwh"] for r in daily if r["date"] == prev.isoformat() and r["dorm_id"] in ids)
            if prev
            else today
        )
        change = ((today - before) / before * 100.0) if before else 0.0
        out.append({"name": f"{floor}层 (6寝)", "value": round(today, 2), "change": round(change, 1)})
    return out


def week_series(mgmt: list[dict[str, Any]], week_start: date) -> list[dict[str, float | str]]:
    series = []
    for i in range(7):
        cur = (week_start + timedelta(days=i)).isoformat()
        row = next(item for item in mgmt if item["date"] == cur)
        series.append({"label": WEEKDAY_NAMES[i], "用电": row["total_energy_kwh"]})
    return series


def month_series(mgmt: list[dict[str, Any]]) -> list[dict[str, float | str]]:
    acc = {"第1周·基线": 0.0, "第2周·任务": 0.0, "第3周·跟踪": 0.0}
    for row in mgmt:
        acc[f"第{week_of(date.fromisoformat(row['date']))}周·" + ["", "基线", "任务", "跟踪"][week_of(date.fromisoformat(row["date"]))]] += row[
            "total_energy_kwh"
        ]
    # rebuild cleanly
    grouped = {1: 0.0, 2: 0.0, 3: 0.0}
    for row in mgmt:
        grouped[week_of(date.fromisoformat(row["date"]))] += row["total_energy_kwh"]
    return [
        {"label": "第1周·基线", "用电": round(grouped[1], 1)},
        {"label": "第2周·任务", "用电": round(grouped[2], 1)},
        {"label": "第3周·跟踪", "用电": round(grouped[3], 1)},
    ]


def to_school_event(ev: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": ev["id"],
        "title": ev["title"],
        "location": ev["location"],
        "time": f"{ev['date'][5:]} {ev['time_range'].split('—')[0]}",
        "severity": ev["severity"],
        "status": ev["status"],
        "value": ev["value"],
        "baseline": ev["baseline"],
        "explanation": ev["explanation"],
        "evidence": ev["evidence"],
    }


def build_scenario(
    *,
    sid: str,
    name: str,
    short_name: str,
    description: str,
    marker: str,
    audience: str,
    day: date,
    dorm: dict[str, Any],
    records: list[dict[str, Any]],
    hourly: list[dict[str, Any]],
    daily: list[dict[str, Any]],
    mgmt: list[dict[str, Any]],
    tasks: list[dict[str, Any]],
    events: list[dict[str, Any]],
    profiles: list[dict[str, Any]],
    activities: list[dict[str, Any]],
    completeness: float,
    student_meta: dict[str, Any],
) -> dict[str, Any]:
    day_s = day.isoformat()
    dorm_day = lookup_daily(daily, dorm["dorm_id"], day_s)
    task_row = next(item for item in tasks if item["dorm_id"] == dorm["dorm_id"])
    baseline = task_row["week1_workday_kwh"] / 5.0 if task_row["week1_workday_kwh"] else dorm_day["day_energy_kwh"]
    if sid == "task-improvement":
        today = task_row["week2_task_kwh"] / 7.0
        baseline = task_row["week1_baseline_kwh"] / 7.0
    else:
        today = dorm_day["day_energy_kwh"]
    delta = ((today - baseline) / baseline * 100.0) if baseline else 0.0
    bld = next(item for item in mgmt if item["date"] == day_s)
    prev = previous_same_weekday(day)
    prev_bld = next((item for item in mgmt if item["date"] == prev.isoformat()), bld) if prev else bld
    school_delta = ((bld["total_energy_kwh"] - prev_bld["total_energy_kwh"]) / prev_bld["total_energy_kwh"] * 100.0)
    week_start = day - timedelta(days=day.weekday())
    visible_events = [e for e in events if date.fromisoformat(e["date"]) <= day]
    visible_events = sorted(visible_events, key=lambda e: (e["date"], e["slot_start"]), reverse=True)
    primary = next((e for e in events if e["id"] == student_meta["event_id"]), None) if student_meta.get("event_id") else None
    school_events = []
    if primary:
        school_events.append(to_school_event(primary))
    for ev in visible_events:
        if primary and ev["id"] == primary["id"]:
            continue
        school_events.append(to_school_event(ev))
        if len(school_events) >= 5:
            break
    pending = sum(1 for e in visible_events if e["status"] == "待复核")
    floor_weeks = floor_week_avgs(daily, profiles, dorm["floor"])
    return {
        "id": sid,
        "audience": audience,
        "name": name,
        "shortName": short_name,
        "description": description,
        "marker": marker,
        "clock": {
            "date": day_s,
            "dateText": cn_date(day),
            "weekday": WEEKDAY_NAMES[day.weekday()],
            "updatedTo": "22:45",
        },
        "focusDorm": {
            "id": dorm["dorm_id"],
            "floor": dorm["floor"],
            "room": dorm["room_name"],
            "label": f"{BUILDING_NAME} · {dorm['floor']}层 · {dorm['dorm_id']}",
            "typeLabel": f"{BEHAVIOR_LABEL[dorm['behavior_type']]}（6人，{dorm['laptop_count']}台笔记本，{dorm['desktop_count']}台台式机）",
        },
        "student": {
            "today": round(today, 2),
            "baseline": round(baseline, 2),
            "delta": round(delta, 1),
            "carbon": round(today * CARBON_FACTOR, 2),
            "points": student_meta["points"],
            "level": student_meta["level"],
            "streak": student_meta["streak"],
            "peakTime": dorm_day["peak_time"],
            "peakPower": dorm_day["peak_power_w"],
            "weekTrend": week_points(daily, profiles, dorm["dorm_id"], week_start),
            "monthTrend": month_points(task_row, floor_weeks),
            "dayCurve": day_curve(records, dorm["dorm_id"], day_s),
            "anomaly": student_meta["anomaly"],
            "tasks": student_meta["tasks"],
        },
        "school": {
            "total": bld["total_energy_kwh"],
            "avgDorm": bld["avg_dorm_kwh"],
            "delta": round(school_delta, 1),
            "completeness": completeness,
            "peak": "22:15" if sid != "surge-power-cut" else "18:15",
            "alerts": min(len(visible_events), 6),
            "pendingReview": pending,
            "carbon": bld["carbon_kg"],
            "trend": building_hourly_trend(hourly, profiles, day_s),
            "distribution": distribution_for_day(daily, profiles, day_s),
            "weekSeries": week_series(mgmt, week_start),
            "monthSeries": month_series(mgmt),
            "events": school_events,
            "activities": activities,
        },
    }


def default_tasks() -> list[dict[str, Any]]:
    return [
        {
            "id": "light",
            "title": "离寝时完成「三秒回望」",
            "detail": "离开宿舍上晚自习或上课前，随手关闭主灯与排插。",
            "saving": "大约少用 0.04–0.06 kWh",
            "points": 10,
        },
        {
            "id": "standby",
            "title": "不用的充电器及时拔掉",
            "detail": "手机充饱后断开充电头，减少无人在时的空载微耗。",
            "saving": "大约少用 0.02–0.04 kWh",
            "points": 12,
        },
        {
            "id": "pc-sleep",
            "title": "离开座位时让电脑休眠",
            "detail": "合上笔记本或锁定屏幕，避免人走设备仍高功耗运转。",
            "saving": "大约少用 0.06–0.10 kWh",
            "points": 15,
        },
    ]


def export_csv(path: str, rows: list[dict[str, Any]], fields: list[str]) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8-sig", newline="") as fh:
        fh.write(",".join(fields) + "\n")
        for row in rows:
            fh.write(",".join(str(row.get(field, "")) for field in fields) + "\n")


def main() -> None:
    print(">>> 初始化宿舍画像与受控事件...")
    profiles = generate_dorm_profiles()
    raw_events = define_special_events()
    print(
        f"    笔记本 {sum(p['laptop_count'] for p in profiles)} 台，"
        f"台式机 {sum(p['desktop_count'] for p in profiles)} 台，"
        f"参与任务 {sum(1 for p in profiles if p['is_task_participant'])} 间"
    )

    records: list[dict[str, Any]] = []
    print(f">>> 生成 15 分钟主数据（{PERIOD_DAYS}×{TOTAL_DORMS}×{INTERVALS_PER_DAY}）...")
    for day_idx in range(PERIOD_DAYS):
        cur = START_DATE + timedelta(days=day_idx)
        for dorm in profiles:
            stay = weekend_occupancy(dorm, cur) if cur.weekday() >= 5 else 0
            for slot in range(INTERVALS_PER_DAY):
                records.append(simulate_interval(dorm, cur, slot, day_idx, raw_events, stay))
    inject_sparse_quality(records)
    print(f"    完成 {len(records)} 条")

    hourly, daily = aggregate(records)
    tasks = compute_tasks(profiles, daily)
    mgmt = management_summary(daily)
    events = enrich_events(raw_events, records, profiles)

    flagged = sum(1 for r in records if r["data_quality_flag"] != "normal")
    completeness = round((len(records) - flagged) / len(records) * 100, 2)
    parts = [t for t in tasks if t["is_participant"]]
    controls = [t for t in tasks if not t["is_participant"]]
    avg_part = sum(t["week2_improvement_pct"] for t in parts) / len(parts)
    avg_ctrl = sum(t["week2_improvement_pct"] for t in controls) / len(controls)
    improved = sum(1 for t in parts if t["week2_improvement_pct"] > 2)
    worse = sum(1 for t in parts if t["week2_improvement_pct"] < -0.3)
    flat = len(parts) - improved - worse

    run_checks(records, hourly, daily, tasks, events, profiles)

    demo_dorm = next(p for p in profiles if p["dorm_id"] == DEMO_DORM_ID)
    demo_day = lookup_daily(daily, DEMO_DORM_ID, DEMO_DATE.isoformat())
    demo_task = next(t for t in tasks if t["dorm_id"] == DEMO_DORM_ID)
    demo_base = demo_task["week1_workday_kwh"] / 5.0
    demo_delta = (demo_day["day_energy_kwh"] - demo_base) / demo_base * 100.0
    demo_mgmt = next(item for item in mgmt if item["date"] == DEMO_DATE.isoformat())

    demo_metrics = {
        "schemaVersion": "1.0.0",
        "generatedAt": datetime.now().isoformat(timespec="seconds"),
        "dataSource": "原型场景化仿真",
        "footnote": "基于正常春季教学期宿舍作息与设备边界生成，用于验证产品流程与规则，不代表真实节能业绩。",
        "sampleScope": {
            "building": BUILDING_NAME,
            "dormType": "6人间",
            "sampleDorms": TOTAL_DORMS,
            "sampleStudents": TOTAL_STUDENTS,
            "period": f"{START_DATE.isoformat()} ~ {END_DATE.isoformat()}",
            "periodDays": PERIOD_DAYS,
            "resolution": "15 min",
            "totalIntervalRecords": len(records),
            "dataCompletenessRate": completeness,
        },
        "powerSupplyConstraints": {
            "nightCutoffTime": "23:00",
            "morningRestoreTime": "06:30",
            "nightPowerW": 0.0,
            "heatingMethod": "北方集中供暖（无宿舍电采暖）",
            "acInstalled": False,
            "waterHeaterInstalled": False,
        },
        "demoAnchor": {
            "demoDate": DEMO_DATE.isoformat(),
            "demoDayOfWeek": "周三",
            "demoDormId": DEMO_DORM_ID,
            "demoDormFloor": demo_dorm["floor"],
            "demoDormRoom": demo_dorm["room_name"],
            "demoDormType": f"{BEHAVIOR_LABEL[demo_dorm['behavior_type']]}（6人，{demo_dorm['laptop_count']}台笔记本，{demo_dorm['desktop_count']}台台式机）",
            "demoDormTodayKwh": demo_day["day_energy_kwh"],
            "demoDormBaselineWorkdayKwh": round(demo_base, 2),
            "demoDormDeltaPercent": round(demo_delta, 1),
            "demoDormCarbonKg": round(demo_day["day_energy_kwh"] * CARBON_FACTOR, 2),
            "demoDormPeakPowerW": demo_day["peak_power_w"],
            "demoDormPeakTime": demo_day["peak_time"],
        },
        "buildingDemoDaySummary": {
            "totalEnergyKwh": demo_mgmt["total_energy_kwh"],
            "avgDormKwh": demo_mgmt["avg_dorm_kwh"],
            "minDormKwh": demo_mgmt["min_dorm_kwh"],
            "maxDormKwh": demo_mgmt["max_dorm_kwh"],
            "carbonKg": demo_mgmt["carbon_kg"],
            "peakPeriod": "21:20—23:00",
        },
        "lowCarbonTaskEvaluation": {
            "taskParticipantDorms": 18,
            "controlDorms": 18,
            "taskAvgImprovementPercent": round(avg_part, 2),
            "controlAvgImprovementPercent": round(avg_ctrl, 2),
            "improvedDormsCount": improved,
            "worseDormsCount": worse,
            "flatDormsCount": flat,
        },
        "eventsSummary": {
            "totalEvents": len(events),
            "lowCarbonTipsCount": sum(1 for e in events if e["category"] == "low_carbon_tip"),
            "highLoadWarningsCount": sum(1 for e in events if e["category"] == "high_load_warning"),
            "surgeCutEventsCount": sum(1 for e in events if e["category"] == "surge_cut_investigation"),
            "dataQualityEventsCount": sum(1 for e in events if e["category"] == "data_quality"),
            "pendingReviewCount": sum(1 for e in events if e["status"] == "待复核"),
        },
        "events": [
            {k: e[k] for k in ("id", "dorm_id", "date", "type", "category", "title", "location", "time_range", "severity", "status", "value", "baseline", "explanation", "evidence")}
            for e in events
        ],
    }

    part_avg_w1 = sum(t["week1_baseline_kwh"] for t in parts) / len(parts)
    part_avg_w2 = sum(t["week2_task_kwh"] for t in parts) / len(parts)
    part_avg_w3 = sum(t["week3_track_kwh"] for t in parts) / len(parts)
    activities = [
        {
            "id": "dorm-challenge-w2",
            "name": "寝室低碳挑战周（第2周）",
            "period": "2026-03-16 — 03-22",
            "participants": 108,
            "before": round(part_avg_w1, 2),
            "after": round(part_avg_w2, 2),
            "note": f"18 间参与寝室（108 人）平均改善 {avg_part:.2f}%；有的下降、有的几乎不变、少数略升，不代表确定因果。",
        },
        {
            "id": "light-off-action",
            "name": "离寝随手关灯专项",
            "period": "2026-03-16 — 03-22",
            "participants": 108,
            "before": round(part_avg_w1 / 7, 2),
            "after": round(part_avg_w2 / 7, 2),
            "note": "用日均用电观察离寝关灯习惯变化，改善幅度保持轻微、自然。",
        },
        {
            "id": "floor-habit-track",
            "name": "第3周习惯跟踪",
            "period": "2026-03-23 — 03-29",
            "participants": 108,
            "before": round(part_avg_w1, 2),
            "after": round(part_avg_w3, 2),
            "note": "任务结束后并不假设所有宿舍继续变好，只保留一部分习惯余波。",
        },
    ]

    by_id = {p["dorm_id"]: p for p in profiles}
    ev_by_id = {e["id"]: e for e in events}
    study_ev = ev_by_id["EVT-20260317-02"]
    high_ev = ev_by_id["EVT-20260318-05"]
    surge_ev = ev_by_id["EVT-20260320-07"]
    quality_ev = ev_by_id["EVT-20260318-08"]
    tasks_ui = default_tasks()

    scenarios = [
        build_scenario(
            sid="normal",
            name="正常教学日",
            short_name="正常日",
            description="春季工作日的真实作息：晨间小峰、上课低谷、午间回升、晚自习离寝回落、21:20 返寝主峰，23:00 断电归零。",
            marker="基线",
            audience="both",
            day=DEMO_DATE,
            dorm=demo_dorm,
            records=records,
            hourly=hourly,
            daily=daily,
            mgmt=mgmt,
            tasks=tasks,
            events=events,
            profiles=profiles,
            activities=activities,
            completeness=completeness,
            student_meta={
                "points": 386,
                "level": 3,
                "streak": 8,
                "event_id": None,
                "tasks": tasks_ui,
                "anomaly": {
                    "title": "今日用电处于自身合理区间",
                    "period": "全天",
                    "change": f"较近 7 个工作日基线 {demo_delta:+.1f}%",
                    "severity": "正常",
                    "explanation": "作息与用能符合该寝近期规律，晚自习时段负荷回落，23:00 准时归零。",
                    "confidence": 88,
                    "signals": ["晚自习时段负荷正常回落", "21:20 后出现当日主峰", "23:00 断电后功率为 0"],
                },
            },
        ),
        build_scenario(
            sid="study-light",
            name="晚自习离寝未关灯",
            short_name="自习未关灯",
            description="一年级晚自习离寝后主灯未关，形成一小段可解释的空耗，适合作为学生端轻提醒。",
            marker="轻提醒",
            audience="both",
            day=date(2026, 3, 17),
            dorm=demo_dorm,
            records=records,
            hourly=hourly,
            daily=daily,
            mgmt=mgmt,
            tasks=tasks,
            events=events,
            profiles=profiles,
            activities=activities,
            completeness=completeness,
            student_meta={
                "points": 368,
                "level": 3,
                "streak": 8,
                "event_id": study_ev["id"],
                "tasks": tasks_ui,
                "anomaly": {
                    "title": study_ev["title"],
                    "period": study_ev["time_range"],
                    "change": study_ev["value"],
                    "severity": "需留意",
                    "explanation": study_ev["explanation"],
                    "confidence": 86,
                    "signals": study_ev["evidence"],
                },
            },
        ),
        build_scenario(
            sid="evening-high",
            name="晚间持续高负荷",
            short_name="晚间高负荷",
            description="高电子设备型宿舍在返寝主峰时段持续高于自身基线，提示自查设备，不直接定性违规。",
            marker="需自查",
            audience="both",
            day=DEMO_DATE,
            dorm=by_id["7N-S26"],
            records=records,
            hourly=hourly,
            daily=daily,
            mgmt=mgmt,
            tasks=tasks,
            events=events,
            profiles=profiles,
            activities=activities,
            completeness=completeness,
            student_meta={
                "points": 342,
                "level": 3,
                "streak": 6,
                "event_id": high_ev["id"],
                "tasks": tasks_ui,
                "anomaly": {
                    "title": high_ev["title"],
                    "period": high_ev["time_range"],
                    "change": high_ev["value"],
                    "severity": "需留意",
                    "explanation": high_ev["explanation"],
                    "confidence": 84,
                    "signals": high_ev["evidence"],
                },
            },
        ),
        build_scenario(
            sid="surge-power-cut",
            name="瞬时高负荷并断电待核查",
            short_name="断电待核查",
            description="短时功率跃升后回路归零，只作为学校人工复核线索，不替代空开，也不点名具体电器。",
            marker="需复核",
            audience="both",
            day=date(2026, 3, 20),
            dorm=by_id["7N-S08"],
            records=records,
            hourly=hourly,
            daily=daily,
            mgmt=mgmt,
            tasks=tasks,
            events=events,
            profiles=profiles,
            activities=activities,
            completeness=completeness,
            student_meta={
                "points": 318,
                "level": 3,
                "streak": 5,
                "event_id": surge_ev["id"],
                "tasks": tasks_ui,
                "anomaly": {
                    "title": surge_ev["title"],
                    "period": surge_ev["time_range"],
                    "change": surge_ev["value"],
                    "severity": "需留意",
                    "explanation": surge_ev["explanation"],
                    "confidence": 91,
                    "signals": surge_ev["evidence"],
                },
            },
        ),
        build_scenario(
            sid="task-improvement",
            name="低碳任务前后变化",
            short_name="任务反馈",
            description="第 1 周基线、第 2 周任务、第 3 周跟踪。参与宿舍有好有坏，用来证明产品能记录变化，而不是证明已经节电很多。",
            marker="行动反馈",
            audience="both",
            day=DEMO_DATE,
            dorm=demo_dorm,
            records=records,
            hourly=hourly,
            daily=daily,
            mgmt=mgmt,
            tasks=tasks,
            events=events,
            profiles=profiles,
            activities=activities,
            completeness=completeness,
            student_meta={
                "points": 452,
                "level": 4,
                "streak": 9,
                "event_id": None,
                "tasks": tasks_ui,
                "anomaly": {
                    "title": "本周相对自身基线有所改善",
                    "period": "第2周汇总",
                    "change": f"较第 1 周 {demo_task['week2_improvement_pct']:+.1f}%",
                    "severity": "正常",
                    "explanation": "离寝关灯和减少无效待机后，本周用电低于自身第 1 周基线。这是行为反馈记录，不是节电业绩。",
                    "confidence": 82,
                    "signals": ["与自身第 1 周对比，而不是全楼排名", "连续数据完整有效", "同层均值仅作辅助参考"],
                },
            },
        ),
        build_scenario(
            sid="data-quality",
            name="数据质量异常",
            short_name="数据异常",
            description="管理端技术演示：采集跳变先标质量，再决定是否进入提醒和积分。",
            marker="质量标记",
            audience="school",
            day=DEMO_DATE,
            dorm=by_id["7N-S31"],
            records=records,
            hourly=hourly,
            daily=daily,
            mgmt=mgmt,
            tasks=tasks,
            events=events,
            profiles=profiles,
            activities=activities,
            completeness=completeness,
            student_meta={
                "points": 360,
                "level": 3,
                "streak": 8,
                "event_id": quality_ev["id"],
                "tasks": tasks_ui,
                "anomaly": {
                    "title": quality_ev["title"],
                    "period": quality_ev["time_range"],
                    "change": quality_ev["value"],
                    "severity": "需留意",
                    "explanation": quality_ev["explanation"],
                    "confidence": 90,
                    "signals": quality_ev["evidence"],
                },
            },
        ),
    ]

    web_pack = {
        "schemaVersion": "1.0.0",
        "generatedAt": demo_metrics["generatedAt"],
        "dataSource": "原型场景化仿真",
        "footnote": demo_metrics["footnote"],
        "clock": {
            "demoDate": DEMO_DATE.isoformat(),
            "dateText": cn_date(DEMO_DATE),
            "weekday": "周三",
            "updatedTo": "22:45",
            "weekRange": "2026 年 3 月 16 日 — 3 月 22 日",
            "periodRange": "2026 年 3 月 9 日 — 3 月 29 日",
        },
        "sample": demo_metrics["sampleScope"],
        "metrics": {
            "demoDormId": DEMO_DORM_ID,
            "demoDormTodayKwh": demo_day["day_energy_kwh"],
            "demoDormBaselineKwh": round(demo_base, 2),
            "demoDormDeltaPercent": round(demo_delta, 1),
            "buildingTodayKwh": demo_mgmt["total_energy_kwh"],
            "avgDormKwh": demo_mgmt["avg_dorm_kwh"],
            "peakPeriod": "21:20—23:00",
            "taskDorms": 18,
            "taskAvgImprovement": round(avg_part, 2),
            "controlAvgImprovement": round(avg_ctrl, 2),
            "eventCount": len(events),
            "pendingReviewCount": demo_metrics["eventsSummary"]["pendingReviewCount"],
            "completeness": completeness,
        },
        "activities": activities,
        "events": demo_metrics["events"],
        "scenarios": scenarios,
    }

    facts_locked = {
        "schemaVersion": "1.0.0",
        "lastUpdated": "2026-08-14",
        "project": {
            "name": "青能管家",
            "fullTitle": "青能管家——基于校园用能数据的高校宿舍低碳生活服务平台",
            "track": "消费新业态新模式新场景专项赛——创新组",
            "stage": "软件 MVP / 原型验证阶段",
            "oneLiner": "复用高校已有宿舍分户用能数据，把后台计量转化为学生看得懂、愿参与、有反馈的低碳生活服务。",
            "directUsers": ["高校住宿学生"],
            "payingCustomers": ["高校（学校付费、学生免费，B2B2C 模式）"],
            "hasRealDataAccess": False,
            "hasPilot": False,
            "hasRevenue": False,
            "corePrinciple": "不重造电表、不重做配电系统，在已有分户计量数据上增加学生服务层与行为反馈层。",
        },
        "simulationFacts": {
            "referenceBuilding": BUILDING_NAME,
            "dormType": "6人间",
            "sampleDorms": TOTAL_DORMS,
            "sampleStudents": TOTAL_STUDENTS,
            "period": "2026-03-09 ～ 2026-03-29（正常春季教学期 21 天）",
            "resolution": "15 min",
            "powerCutoff": "23:00 准时断电（照明与墙插停电），功率严格归零；06:30 恢复供电",
            "appliancesBoundary": "无空调、北方集中供暖无电采暖、集中锅炉供热公共浴室无宿舍电热水器",
            "weekdaySchedule": "早间小峰(07:30-08:30) → 上课低谷 → 午间小峰(12:40-13:50) → 晚自习离寝低谷(19:20-21:00) → 返寝主峰(21:20-23:00) → 23:00 归零",
            "weekendSchedule": "约一半外出/一半在寝，白天负荷高于工作日，无晚自习低谷，晚间仍有高峰，23:00 归零",
            "taskEvaluation": f"18 间参与宿舍平均改善 {avg_part:.2f}%，对照 {avg_ctrl:.2f}%；明显下降 {improved}、基本持平 {flat}、略升 {worse}",
            "demoDate": DEMO_DATE.isoformat(),
            "demoDorm": f"{DEMO_DORM_ID} ({demo_dorm['floor']}层 {demo_dorm['room_name']})",
        },
        "fiveScenarios": [
            {"id": "normal", "name": "正常教学日", "kicker": "基线"},
            {"id": "study-light", "name": "晚自习离寝未关灯", "kicker": "轻提醒"},
            {"id": "evening-high", "name": "晚间持续高负荷", "kicker": "需自查"},
            {"id": "surge-power-cut", "name": "瞬时高负荷并断电待核查", "kicker": "需复核"},
            {"id": "task-improvement", "name": "低碳任务前后变化", "kicker": "行动反馈"},
        ],
        "safetyBoundary": "辅助识别异常用能模式与高负荷线索，提示自查与供人工复核；不替代空开与漏保，不承诺防火或杜绝事故。",
    }

    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    output_dir = os.path.join(base_dir, "data", "simulation")
    web_data_dir = os.path.join(base_dir, "prototype", "apps", "web", "src", "data")
    os.makedirs(output_dir, exist_ok=True)
    os.makedirs(web_data_dir, exist_ok=True)

    export_csv(
        os.path.join(output_dir, "01_dorm_profile.csv"),
        profiles,
        [
            "dorm_id",
            "floor",
            "room_name",
            "student_count",
            "behavior_type",
            "laptop_count",
            "desktop_count",
            "weekend_stay_profile",
            "weekend_stay_prob",
            "light_off_discipline",
            "baseline_level",
            "is_task_participant",
            "task_efficacy",
        ],
    )
    export_csv(
        os.path.join(output_dir, "02_power_15min.csv"),
        records,
        [
            "timestamp",
            "date",
            "time",
            "slot",
            "dorm_id",
            "power_available",
            "occupancy_est",
            "lighting_power_w",
            "laptop_power_w",
            "desktop_power_w",
            "phone_charge_power_w",
            "small_device_power_w",
            "total_power_w",
            "interval_energy_kwh",
            "is_weekend",
            "is_class_period",
            "is_evening_study",
            "data_quality_flag",
        ],
    )
    export_csv(
        os.path.join(output_dir, "03_power_hourly.csv"),
        hourly,
        ["timestamp", "date", "hour", "dorm_id", "energy_kwh", "avg_power_w", "max_power_w", "is_weekend"],
    )
    export_csv(
        os.path.join(output_dir, "04_power_daily.csv"),
        daily,
        ["date", "dorm_id", "day_energy_kwh", "peak_power_w", "peak_time", "night_energy_kwh", "is_weekend"],
    )
    export_csv(
        os.path.join(output_dir, "05_events.csv"),
        events,
        ["id", "dorm_id", "date", "type", "category", "title", "location", "time_range", "severity", "status", "value", "baseline", "explanation"],
    )
    export_csv(
        os.path.join(output_dir, "06_lowcarbon_tasks.csv"),
        tasks,
        [
            "dorm_id",
            "room_name",
            "behavior_type",
            "is_participant",
            "week1_baseline_kwh",
            "week2_task_kwh",
            "week3_track_kwh",
            "week2_change_pct",
            "week2_improvement_pct",
        ],
    )
    export_csv(
        os.path.join(output_dir, "07_management_summary.csv"),
        mgmt,
        ["date", "building", "total_dorms", "total_students", "total_energy_kwh", "avg_dorm_kwh", "min_dorm_kwh", "max_dorm_kwh", "carbon_kg", "is_weekend"],
    )

    for name, payload in (
        (os.path.join(output_dir, "08_demo_metrics.json"), demo_metrics),
        (os.path.join(web_data_dir, "demo_metrics.json"), demo_metrics),
        (os.path.join(web_data_dir, "webDemoPack.json"), web_pack),
        (os.path.join(output_dir, "project_facts_locked.json"), facts_locked),
        (os.path.join(base_dir, "project-facts.json"), facts_locked),
    ):
        with open(name, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)

    stale = os.path.join(web_data_dir, "generatedCurves.json")
    if os.path.exists(stale):
        os.remove(stale)

    print(">>> 导出完成")
    print(f"    演示宿舍 {DEMO_DORM_ID} @ {DEMO_DATE}: {demo_day['day_energy_kwh']} kWh，基线变化 {demo_delta:+.1f}%")
    print(f"    楼栋当日 {demo_mgmt['total_energy_kwh']} kWh，寝均 {demo_mgmt['avg_dorm_kwh']} kWh")
    print(f"    任务组改善 {avg_part:.2f}% / 对照 {avg_ctrl:.2f}%")


if __name__ == "__main__":
    main()
