extends Node

# 16 Exact Cultivation Realms
const REALMS: Array[Dictionary] = [
	{"idx": 0, "name": "Thối Thể Cảnh", "short": "Thối Thể", "req": 120, "hp": 140, "mp": 90, "atk": 16, "def": 4, "swords": 0, "color": Color("#cbd5e1")},
	{"idx": 1, "name": "Luyện Khí Cảnh", "short": "Luyện Khí", "req": 320, "hp": 220, "mp": 130, "atk": 25, "def": 7, "swords": 0, "color": Color("#86efac")},
	{"idx": 2, "name": "Trúc Cơ Cảnh", "short": "Trúc Cơ", "req": 750, "hp": 340, "mp": 190, "atk": 38, "def": 12, "swords": 1, "color": Color("#5eead4")},
	{"idx": 3, "name": "Thần Hồn Cảnh", "short": "Thần Hồn", "req": 1500, "hp": 490, "mp": 260, "atk": 54, "def": 18, "swords": 1, "color": Color("#7dd3fc")},
	{"idx": 4, "name": "Tiên Thiên Cảnh", "short": "Tiên Thiên", "req": 2800, "hp": 680, "mp": 340, "atk": 76, "def": 25, "swords": 2, "color": Color("#60a5fa")},
	{"idx": 5, "name": "Kim Đan Cảnh", "short": "Kim Đan", "req": 5200, "hp": 960, "mp": 450, "atk": 108, "def": 36, "swords": 2, "color": Color("#fde047")},
	{"idx": 6, "name": "Nguyên Anh Cảnh", "short": "Nguyên Anh", "req": 9200, "hp": 1340, "mp": 580, "atk": 148, "def": 50, "swords": 3, "color": Color("#fbbf24")},
	{"idx": 7, "name": "Hóa Thần Cảnh", "short": "Hóa Thần", "req": 16000, "hp": 1850, "mp": 740, "atk": 205, "def": 68, "swords": 3, "color": Color("#fb923c")},
	{"idx": 8, "name": "Long Đạo Cảnh", "short": "Long Đạo", "req": 27000, "hp": 2550, "mp": 940, "atk": 280, "def": 92, "swords": 4, "color": Color("#f87171")},
	{"idx": 9, "name": "Hậu Thổ Cảnh", "short": "Hậu Thổ", "req": 44000, "hp": 3480, "mp": 1180, "atk": 380, "def": 124, "swords": 4, "color": Color("#d97706")},
	{"idx": 10, "name": "Thương Hải Cảnh", "short": "Thương Hải", "req": 72000, "hp": 4700, "mp": 1480, "atk": 510, "def": 165, "swords": 5, "color": Color("#38bdf8")},
	{"idx": 11, "name": "Luân Hồi Cảnh", "short": "Luân Hồi", "req": 115000, "hp": 6350, "mp": 1850, "atk": 685, "def": 220, "swords": 5, "color": Color("#c084fc")},
	{"idx": 12, "name": "Thương Khung Cảnh", "short": "Thương Khung", "req": 185000, "hp": 8600, "mp": 2300, "atk": 920, "def": 295, "swords": 6, "color": Color("#818cf8")},
	{"idx": 13, "name": "Thiên Hoàng Cảnh", "short": "Thiên Hoàng", "req": 295000, "hp": 11600, "mp": 2900, "atk": 1240, "def": 395, "swords": 6, "color": Color("#f472b6")},
	{"idx": 14, "name": "Chân Tiên Cảnh", "short": "Chân Tiên", "req": 480000, "hp": 15800, "mp": 3650, "atk": 1680, "def": 530, "swords": 7, "color": Color("#fef08a")},
	{"idx": 15, "name": "Quy Khư Cảnh (Tiên Đế)", "short": "Quy Khư", "req": 0, "hp": 22000, "mp": 4800, "atk": 2350, "def": 740, "swords": 8, "color": Color("#fffbeb")},
]

const PATHS: Dictionary = {
	"tien": {
		"id": "tien",
		"name": "Tiên Đạo",
		"title": "Bạch Y Kiếm Tiên",
		"desc": "Kiếm khí thanh thoát, chưởng sóng tiên lực, khống chế băng hàn & Vạn Kiếm Quy Tông.",
		"sprite": "res://assets/hd/hero_tien.png",
		"default_wpn": "wpn_qingfeng",
		"color": Color("#5eead4"),
		"accent": Color("#38bdf8"),
		"hp_mul": 1.0,
		"mp_mul": 1.2,
		"atk_mul": 1.08,
		"skills": [
			{"slot": 0, "name": "Thanh Phong Trảm", "short": "Kiếm Trảm", "key": "1/J", "mp": 0, "cd": 0.30, "unlock": 0, "mult": 1.08, "kind": "slash", "color": Color("#5eead4")},
			{"slot": 1, "name": "Kiếm Khí Chưởng", "short": "Kiếm Chưởng", "key": "2/K", "mp": 14, "cd": 2.0, "unlock": 0, "mult": 1.75, "kind": "wave_cyan", "color": Color("#38bdf8")},
			{"slot": 2, "name": "Gồng Tụ Linh Khí", "short": "Gồng Khí", "key": "3/L", "mp": 0, "cd": 0.8, "unlock": 0, "mult": 0.0, "kind": "charge_ki", "color": Color("#56d6b0")},
			{"slot": 3, "name": "Vạn Kiếm Quy Tông", "short": "Vạn Kiếm", "key": "4/U", "mp": 30, "cd": 5.5, "unlock": 1, "mult": 2.55, "kind": "sword_rain", "color": Color("#7dd3fc")},
			{"slot": 4, "name": "Băng Phong Thiên Địa", "short": "Băng Phong", "key": "5/I", "mp": 36, "cd": 7.0, "unlock": 2, "mult": 2.2, "kind": "ice_nova", "color": Color("#bae6fd")},
			{"slot": 5, "name": "Tiên Đế Chân Thân", "short": "Chân Thân", "key": "6/O", "mp": 52, "cd": 16.0, "unlock": 4, "mult": 3.0, "kind": "ascend", "color": Color("#fde047")},
		],
	},
	"ma": {
		"id": "ma",
		"name": "Ma Đạo",
		"title": "Hắc Huyết Ma Tôn",
		"desc": "Sát thương bạo kích cực đại, hút sinh lực, huyết lôi oanh kích & dịch chuyển đoạt mệnh.",
		"sprite": "res://assets/hd/hero_ma.png",
		"default_wpn": "wpn_blood_blade",
		"color": Color("#f87171"),
		"accent": Color("#c084fc"),
		"hp_mul": 1.06,
		"mp_mul": 0.95,
		"atk_mul": 1.22,
		"skills": [
			{"slot": 0, "name": "Huyết Đao Trảm", "short": "Huyết Đao", "key": "1/J", "mp": 0, "cd": 0.32, "unlock": 0, "mult": 1.18, "kind": "slash_red", "color": Color("#f87171")},
			{"slot": 1, "name": "Huyết Ma Chưởng", "short": "Ma Chưởng", "key": "2/K", "mp": 15, "cd": 2.2, "unlock": 0, "mult": 1.85, "kind": "wave_crimson", "color": Color("#ef4444")},
			{"slot": 2, "name": "Gồng Huyết Ma Khí", "short": "Gồng Ma", "key": "3/L", "mp": 0, "cd": 0.8, "unlock": 0, "mult": 0.0, "kind": "charge_ki", "color": Color("#dc2626")},
			{"slot": 3, "name": "Cửu Thiên Huyết Lôi", "short": "Huyết Lôi", "key": "4/U", "mp": 32, "cd": 5.8, "unlock": 1, "mult": 2.7, "kind": "lightning", "color": Color("#c084fc")},
			{"slot": 4, "name": "Dịch Chuyển Đoạt Mệnh", "short": "Thuấn Di", "key": "5/I", "mp": 34, "cd": 6.5, "unlock": 2, "mult": 2.9, "kind": "blink_crit", "color": Color("#f43f5e")},
			{"slot": 5, "name": "Ma Tôn Chân Thân", "short": "Ma Thân", "key": "6/O", "mp": 52, "cd": 16.0, "unlock": 4, "mult": 3.2, "kind": "ascend", "color": Color("#a855f7")},
		],
	},
	"yeu": {
		"id": "yeu",
		"name": "Yêu Đạo",
		"title": "Băng Hồ Tiên Yêu",
		"desc": "Thân pháp khinh công nhanh nhẹn, cầu hồ hỏa, lốc xoáy băng tuyết & Yêu Hoàng giáng lâm.",
		"sprite": "res://assets/hd/hero_yeu.png",
		"default_wpn": "wpn_quykhu",
		"color": Color("#fbbf24"),
		"accent": Color("#38bdf8"),
		"hp_mul": 1.14,
		"mp_mul": 1.12,
		"atk_mul": 1.06,
		"skills": [
			{"slot": 0, "name": "Hồ Linh Toàn Trảm", "short": "Hồ Trảm", "key": "1/J", "mp": 0, "cd": 0.28, "unlock": 0, "mult": 1.1, "kind": "slash_ice", "color": Color("#7dd3fc")},
			{"slot": 1, "name": "Yêu Hỏa Liên Châu", "short": "Yêu Hỏa", "key": "2/K", "mp": 14, "cd": 2.0, "unlock": 0, "mult": 1.8, "kind": "wave_gold", "color": Color("#fbbf24")},
			{"slot": 2, "name": "Gồng Hồ Tiên Khí", "short": "Gồng Hồ", "key": "3/L", "mp": 0, "cd": 0.8, "unlock": 0, "mult": 0.0, "kind": "charge_ki", "color": Color("#38bdf8")},
			{"slot": 3, "name": "Địa Hỏa Phần Thiên", "short": "Địa Hỏa", "key": "4/U", "mp": 30, "cd": 5.6, "unlock": 1, "mult": 2.5, "kind": "flame_pillars", "color": Color("#fb923c")},
			{"slot": 4, "name": "Cửu Vĩ Cuồng Phong", "short": "Cuồng Phong", "key": "5/I", "mp": 35, "cd": 6.8, "unlock": 2, "mult": 2.45, "kind": "tornado", "color": Color("#fde047")},
			{"slot": 5, "name": "Yêu Hoàng Giáng Lâm", "short": "Yêu Hoàng", "key": "6/O", "mp": 52, "cd": 16.0, "unlock": 4, "mult": 3.05, "kind": "ascend", "color": Color("#38bdf8")},
		],
	},
}

const MAPS: Dictionary = {
	"thanhvan": {
		"id": "thanhvan",
		"name": "Thanh Vân Tông",
		"subtitle": "Sơn Môn · Luyện Khí",
		"biome": "bamboo",
		"bg": "res://assets/hd/bg_thanhvan.jpg",
		"top_col": Color("#6abf59"), "top_hi": Color("#9ce079"), "rock_col": Color("#6d6259"), "rock_dark": Color("#463f3a"),
		"min_realm": 0,
		"width": 2600.0,
		"safe_x_max": 580.0,
		"npc": {"x": 360.0, "name": "Mặc Lão · Chưởng Môn"},
		"portals": [
			{"x": 2480.0, "target": "lacnguyen", "label": "Sang Lạc Nguyên Quốc →"},
		],
		"platforms": [
			{"x": 640.0, "y": 480.0, "w": 270.0},
			{"x": 1030.0, "y": 365.0, "w": 290.0},
			{"x": 1440.0, "y": 485.0, "w": 260.0},
			{"x": 1820.0, "y": 370.0, "w": 300.0},
			{"x": 2160.0, "y": 490.0, "w": 230.0},
		],
		"enemies": [
			{"name": "Thanh Phong Yêu Lang", "visual": "wolf", "hp": 95, "atk": 11, "tu_vi": 32, "stone": 14},
			{"name": "Tà Tu Kiếm Khách", "visual": "cultivator", "hp": 145, "atk": 16, "tu_vi": 46, "stone": 20},
		],
		"boss": {"name": "Cửu Vĩ Yêu Hồ Vương", "visual": "boss_fox", "hp": 980, "atk": 36, "tu_vi": 360, "stone": 170, "color": Color("#fde047")},
	},
	"lacnguyen": {
		"id": "lacnguyen",
		"name": "Lạc Nguyên Quốc",
		"subtitle": "Vòng 0 · Trúc Cơ",
		"biome": "meadow",
		"bg": "res://assets/hd/bg_lacnguyen.jpg",
		"top_col": Color("#7ac754"), "top_hi": Color("#b2eb82"), "rock_col": Color("#8b6e52"), "rock_dark": Color("#594433"),
		"min_realm": 1,
		"width": 2600.0,
		"safe_x_max": 300.0,
		"portals": [
			{"x": 110.0, "target": "thanhvan", "label": "← Về Thanh Vân Tông"},
			{"x": 2480.0, "target": "utrach", "label": "Sang U Trạch Quốc →"},
		],
		"platforms": [
			{"x": 480.0, "y": 485.0, "w": 260.0},
			{"x": 860.0, "y": 365.0, "w": 290.0},
			{"x": 1280.0, "y": 475.0, "w": 310.0},
			{"x": 1720.0, "y": 355.0, "w": 290.0},
			{"x": 2080.0, "y": 485.0, "w": 250.0},
		],
		"enemies": [
			{"name": "Thương Lang Yêu Vương", "visual": "wolf", "hp": 280, "atk": 28, "tu_vi": 95, "stone": 42},
			{"name": "Hắc Y Tán Tu", "visual": "cultivator", "hp": 360, "atk": 34, "tu_vi": 125, "stone": 56},
		],
		"boss": {"name": "Cửu Vĩ Thiên Hồ", "visual": "boss_fox", "hp": 2500, "atk": 76, "tu_vi": 900, "stone": 400, "color": Color("#fbbf24")},
	},
	"utrach": {
		"id": "utrach",
		"name": "U Trạch Quốc",
		"subtitle": "Vòng 1 · Thần Hồn",
		"biome": "swamp",
		"bg": "res://assets/hd/bg_utrach.jpg",
		"top_col": Color("#4d8a78"), "top_hi": Color("#70b59e"), "rock_col": Color("#444a57"), "rock_dark": Color("#2a2e38"),
		"min_realm": 2,
		"width": 2600.0,
		"safe_x_max": 300.0,
		"portals": [
			{"x": 110.0, "target": "lacnguyen", "label": "← Về Lạc Nguyên Quốc"},
			{"x": 2480.0, "target": "xichmach", "label": "Sang Xích Mạch Quốc →"},
		],
		"platforms": [
			{"x": 500.0, "y": 480.0, "w": 280.0},
			{"x": 920.0, "y": 355.0, "w": 280.0},
			{"x": 1350.0, "y": 470.0, "w": 290.0},
			{"x": 1760.0, "y": 350.0, "w": 300.0},
			{"x": 2120.0, "y": 480.0, "w": 240.0},
		],
		"enemies": [
			{"name": "U Minh Tà Kiếm", "visual": "cultivator", "hp": 720, "atk": 62, "tu_vi": 260, "stone": 105},
			{"name": "Huyền Âm Yêu Lang", "visual": "wolf", "hp": 620, "atk": 56, "tu_vi": 225, "stone": 90},
		],
		"boss": {"name": "U Minh Yêu Hậu", "visual": "boss_fox", "hp": 6400, "atk": 165, "tu_vi": 2300, "stone": 960, "color": Color("#c084fc")},
	},
	"xichmach": {
		"id": "xichmach",
		"name": "Xích Mạch Quốc",
		"subtitle": "Vòng 2 · Kim Đan",
		"biome": "volcano",
		"bg": "res://assets/hd/bg_xichmach.jpg",
		"top_col": Color("#c25938"), "top_hi": Color("#f5934c"), "rock_col": Color("#4a3a3a"), "rock_dark": Color("#2b2022"),
		"min_realm": 4,
		"width": 2600.0,
		"safe_x_max": 300.0,
		"portals": [
			{"x": 110.0, "target": "utrach", "label": "← Về U Trạch Quốc"},
			{"x": 2480.0, "target": "hanphach", "label": "Sang Hàn Phách Quốc →"},
		],
		"platforms": [
			{"x": 490.0, "y": 480.0, "w": 270.0},
			{"x": 910.0, "y": 360.0, "w": 290.0},
			{"x": 1340.0, "y": 475.0, "w": 300.0},
			{"x": 1750.0, "y": 355.0, "w": 300.0},
			{"x": 2110.0, "y": 480.0, "w": 240.0},
		],
		"enemies": [
			{"name": "Xích Viêm Kiếm Ma", "visual": "cultivator", "hp": 1950, "atk": 140, "tu_vi": 720, "stone": 260},
			{"name": "Hỏa Ngục Yêu Lang", "visual": "wolf", "hp": 1750, "atk": 130, "tu_vi": 660, "stone": 240},
		],
		"boss": {"name": "Viêm Long Ma Tôn", "visual": "boss_dragon", "hp": 18500, "atk": 380, "tu_vi": 7000, "stone": 2500, "color": Color("#fb923c")},
	},
	"hanphach": {
		"id": "hanphach",
		"name": "Hàn Phách Quốc",
		"subtitle": "Vòng 3 · Nguyên Anh+",
		"biome": "snow",
		"bg": "res://assets/hd/bg_hanphach.jpg",
		"top_col": Color("#e4f1fa"), "top_hi": Color("#ffffff"), "rock_col": Color("#6d869c"), "rock_dark": Color("#475c70"),
		"min_realm": 6,
		"width": 2600.0,
		"safe_x_max": 300.0,
		"portals": [
			{"x": 110.0, "target": "xichmach", "label": "← Về Xích Mạch Quốc"},
		],
		"platforms": [
			{"x": 500.0, "y": 480.0, "w": 280.0},
			{"x": 920.0, "y": 355.0, "w": 300.0},
			{"x": 1360.0, "y": 475.0, "w": 290.0},
			{"x": 1780.0, "y": 350.0, "w": 300.0},
			{"x": 2130.0, "y": 485.0, "w": 240.0},
		],
		"enemies": [
			{"name": "Hàn Băng Yêu Lang", "visual": "wolf", "hp": 5400, "atk": 310, "tu_vi": 2250, "stone": 700},
			{"name": "Tuyết Sơn Tà Kiếm", "visual": "cultivator", "hp": 6800, "atk": 360, "tu_vi": 2850, "stone": 860},
		],
		"boss": {"name": "Huyền Băng Thần Long", "visual": "boss_dragon", "hp": 52000, "atk": 840, "tu_vi": 19500, "stone": 6200, "color": Color("#38bdf8")},
	},
}

const MAP_ORDER: Array[String] = ["thanhvan", "lacnguyen", "utrach", "xichmach", "hanphach"]

const SHOP_ITEMS: Array[Dictionary] = [
	{"id": "wpn_qingfeng", "name": "Thanh Phong Linh Kiếm", "slot": "weapon", "cost": 60, "atk": 18, "hp": 0, "mp": 15, "def": 0, "icon": "res://assets/na/items/wpn_qingfeng.png"},
	{"id": "wpn_blood_blade", "name": "Huyết Sát Ma Đao", "slot": "weapon", "cost": 260, "atk": 52, "hp": 40, "mp": 0, "def": 0, "icon": "res://assets/na/items/wpn_blood_blade.png"},
	{"id": "wpn_purple_thunder", "name": "Tử Tiêu Thần Kiếm", "slot": "weapon", "cost": 1100, "atk": 145, "hp": 120, "mp": 80, "def": 10, "icon": "res://assets/na/items/wpn_purple_thunder.png"},
	{"id": "wpn_quykhu", "name": "Quy Khư Đế Kiếm", "slot": "weapon", "cost": 4800, "atk": 420, "hp": 450, "mp": 260, "def": 35, "icon": "res://assets/na/items/wpn_quykhu.png"},
	{"id": "arm_qinglian", "name": "Thanh Vân Đạo Bào", "slot": "armor", "cost": 80, "atk": 0, "hp": 120, "mp": 30, "def": 12, "icon": "res://assets/na/items/arm_qinglian.png"},
	{"id": "arm_xuanwu", "name": "Huyền Thiết Tiên Giáp", "slot": "armor", "cost": 420, "atk": 15, "hp": 380, "mp": 90, "def": 38, "icon": "res://assets/na/items/arm_xuanwu.png"},
	{"id": "pen_jade", "name": "Băng Tâm Ngọc Bội", "slot": "pendant", "cost": 160, "atk": 14, "hp": 80, "mp": 110, "def": 8, "icon": "res://assets/na/items/pen_jade.png"},
	{"id": "rel_bagua", "name": "Bát Quái Hỗn Độn Ấn", "slot": "relic", "cost": 680, "atk": 85, "hp": 220, "mp": 180, "def": 24, "icon": "res://assets/na/items/rel_bagua.png"},
	{"id": "mnt_jade_sword", "name": "Thanh Liên Phi Kiếm", "slot": "mount", "cost": 220, "atk": 22, "hp": 100, "mp": 80, "def": 10, "icon": "res://assets/na/items/mnt_jade_sword.png"},
	{"id": "bot_wind", "name": "Lăng Ba Hành Ngoa", "slot": "boots", "cost": 140, "atk": 10, "hp": 90, "mp": 40, "def": 16, "icon": "res://assets/na/items/bot_wind.png"},
	{"id": "elx_1", "name": "Hồi Nguyên Linh Đan (+3 bình)", "slot": "elixir", "cost": 45, "atk": 0, "hp": 0, "mp": 0, "def": 0, "icon": "res://assets/na/items/elx_1.png"},
]

func get_realm(idx: int) -> Dictionary:
	return REALMS[clampi(idx, 0, REALMS.size() - 1)]

func get_path_def(path_id: String) -> Dictionary:
	return PATHS.get(path_id, PATHS["tien"])

func get_item(item_id: String) -> Dictionary:
	for it in SHOP_ITEMS:
		if it["id"] == item_id:
			return it
	return {}

func compute_stats(acc: Dictionary) -> Dictionary:
	var realm: Dictionary = get_realm(int(acc.get("realm_index", 0)))
	var pdef: Dictionary = get_path_def(String(acc.get("path", "tien")))
	var max_hp: float = float(realm["hp"]) * float(pdef["hp_mul"])
	var max_mp: float = float(realm["mp"]) * float(pdef["mp_mul"])
	var atk: float = float(realm["atk"]) * float(pdef["atk_mul"])
	var defense: float = float(realm["def"])

	var equip: Dictionary = acc.get("equipment", {})
	for slot in equip.keys():
		var item_id := String(equip[slot])
		if item_id != "":
			var it := get_item(item_id)
			if not it.is_empty():
				atk += float(it["atk"])
				max_hp += float(it["hp"])
				max_mp += float(it["mp"])
				defense += float(it["def"])

	return {
		"max_hp": int(round(max_hp)),
		"max_mp": int(round(max_mp)),
		"atk": int(round(atk)),
		"def": int(round(defense)),
	}
