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
		"desc": "Kiếm khí thanh thoát, trận pháp Bát Quái, khống chế băng hàn & vạn kiếm quy tông.",
		"sprite": "res://assets/lpc/tien.png",
		"default_wpn": "wpn_qingfeng",
		"color": Color("#5eead4"),
		"accent": Color("#38bdf8"),
		"hp_mul": 1.0,
		"mp_mul": 1.2,
		"atk_mul": 1.08,
		"skills": [
			{"slot": 0, "name": "Thanh Phong Kiếm", "key": "1/J", "mp": 0, "cd": 0.35, "unlock": 0, "mult": 1.05, "kind": "slash", "color": Color("#5eead4")},
			{"slot": 1, "name": "Hàn Băng Kiếm Khí", "key": "2/K", "mp": 14, "cd": 2.4, "unlock": 0, "mult": 1.65, "kind": "proj_ice", "color": Color("#7dd3fc")},
			{"slot": 2, "name": "Tụ Linh Bát Quái Trận", "key": "3/L", "mp": 0, "cd": 1.0, "unlock": 0, "mult": 0.0, "kind": "meditate", "color": Color("#56d6b0")},
			{"slot": 3, "name": "Vạn Kiếm Quy Tông", "key": "4/U", "mp": 32, "cd": 6.5, "unlock": 1, "mult": 2.45, "kind": "sword_rain", "color": Color("#38bdf8")},
			{"slot": 4, "name": "Băng Phong Thiên Địa", "key": "5/I", "mp": 38, "cd": 8.0, "unlock": 2, "mult": 2.1, "kind": "ice_nova", "color": Color("#bae6fd")},
			{"slot": 5, "name": "Tiên Đế Kiếm Vực", "key": "6/O", "mp": 55, "cd": 18.0, "unlock": 4, "mult": 2.9, "kind": "ascend", "color": Color("#fde047")},
		],
	},
	"ma": {
		"id": "ma",
		"name": "Ma Đạo",
		"title": "Hắc Huyết Ma Tôn",
		"desc": "Sát thương bạo kích cực đại, hút sinh lực, huyết lôi oanh kích & thuấn di đoạt mệnh.",
		"sprite": "res://assets/lpc/ma.png",
		"default_wpn": "wpn_blood_blade",
		"color": Color("#f87171"),
		"accent": Color("#c084fc"),
		"hp_mul": 1.06,
		"mp_mul": 0.95,
		"atk_mul": 1.2,
		"skills": [
			{"slot": 0, "name": "Huyết Đao Trảm", "key": "1/J", "mp": 0, "cd": 0.36, "unlock": 0, "mult": 1.15, "kind": "claw", "color": Color("#f87171")},
			{"slot": 1, "name": "Ma Trảo Nhiếp Hồn", "key": "2/K", "mp": 15, "cd": 2.6, "unlock": 0, "mult": 1.75, "kind": "proj_claw", "color": Color("#ef4444")},
			{"slot": 2, "name": "Huyết Ma Hộ Thể", "key": "3/L", "mp": 0, "cd": 1.0, "unlock": 0, "mult": 0.0, "kind": "meditate", "color": Color("#dc2626")},
			{"slot": 3, "name": "Cửu Thiên Huyết Lôi", "key": "4/U", "mp": 34, "cd": 6.5, "unlock": 1, "mult": 2.6, "kind": "lightning", "color": Color("#c084fc")},
			{"slot": 4, "name": "Ám Ảnh Đoạt Mệnh", "key": "5/I", "mp": 36, "cd": 7.5, "unlock": 2, "mult": 2.8, "kind": "blink_crit", "color": Color("#f43f5e")},
			{"slot": 5, "name": "Ma Tôn Chân Thân", "key": "6/O", "mp": 55, "cd": 18.0, "unlock": 4, "mult": 3.1, "kind": "ascend", "color": Color("#a855f7")},
		],
	},
	"yeu": {
		"id": "yeu",
		"name": "Yêu Đạo",
		"title": "Băng Hồ Tiên Yêu",
		"desc": "Thân pháp linh hoạt, yêu hỏa đốt cháy diện rộng, bão lốc càn quét & hấp thu linh khí.",
		"sprite": "res://assets/lpc/yeu.png",
		"default_wpn": "wpn_quykhu",
		"color": Color("#fbbf24"),
		"accent": Color("#38bdf8"),
		"hp_mul": 1.15,
		"mp_mul": 1.1,
		"atk_mul": 1.05,
		"skills": [
			{"slot": 0, "name": "Hồ Linh Toàn Trảm", "key": "1/J", "mp": 0, "cd": 0.34, "unlock": 0, "mult": 1.08, "kind": "circular_slash", "color": Color("#fbbf24")},
			{"slot": 1, "name": "Yêu Hỏa Liên Châu", "key": "2/K", "mp": 14, "cd": 2.3, "unlock": 0, "mult": 1.7, "kind": "proj_fire", "color": Color("#fb923c")},
			{"slot": 2, "name": "Hồ Tiên Tụ Khí", "key": "3/L", "mp": 0, "cd": 1.0, "unlock": 0, "mult": 0.0, "kind": "meditate", "color": Color("#38bdf8")},
			{"slot": 3, "name": "Địa Hỏa Phần Thiên", "key": "4/U", "mp": 32, "cd": 6.5, "unlock": 1, "mult": 2.4, "kind": "lava_spike", "color": Color("#f97316")},
			{"slot": 4, "name": "Cửu Vĩ Cuồng Phong", "key": "5/I", "mp": 38, "cd": 8.0, "unlock": 2, "mult": 2.35, "kind": "tornado", "color": Color("#fcd34d")},
			{"slot": 5, "name": "Yêu Hoàng Giáng Lâm", "key": "6/O", "mp": 55, "cd": 18.0, "unlock": 4, "mult": 2.95, "kind": "ascend", "color": Color("#38bdf8")},
		],
	},
}

const MAPS: Dictionary = {
	"thanhvan": {
		"id": "thanhvan",
		"name": "Thanh Vân Tông",
		"subtitle": "Sơn Môn · Luyện Khí",
		"biome": "bamboo",
		"min_realm": 0,
		"width": 2200,
		"height": 1400,
		"safe_zone": {"x": 420.0, "y": 700.0, "r": 185.0},
		"npc": {"x": 360.0, "y": 650.0, "name": "Mặc Lão · Chưởng Môn"},
		"portals": [
			{"x": 2050.0, "y": 700.0, "target": "lacnguyen", "label": "→ Lạc Nguyên Quốc"},
		],
		"enemies": [
			{"name": "Linh Hồ Sơ Kỳ", "visual": "fox", "hp": 85, "atk": 11, "tu_vi": 28, "stone": 12, "boss": false},
			{"name": "Sơn Tặc Kiếm Khách", "visual": "bandit", "hp": 135, "atk": 16, "tu_vi": 42, "stone": 18, "boss": false},
		],
		"boss": {"name": "Cửu Vĩ Yêu Hồ Vương", "visual": "boss_fox", "hp": 920, "atk": 38, "tu_vi": 340, "stone": 160, "color": Color("#56d6b0")},
	},
	"lacnguyen": {
		"id": "lacnguyen",
		"name": "Lạc Nguyên Quốc",
		"subtitle": "Vòng 0 · Trúc Cơ",
		"biome": "meadow",
		"min_realm": 1,
		"width": 2200,
		"height": 1400,
		"portals": [
			{"x": 150.0, "y": 700.0, "target": "thanhvan", "label": "← Thanh Vân Tông"},
			{"x": 2050.0, "y": 700.0, "target": "utrach", "label": "→ U Trạch Quốc"},
		],
		"enemies": [
			{"name": "Thương Lang Yêu", "visual": "wolf", "hp": 260, "atk": 28, "tu_vi": 88, "stone": 38, "boss": false},
			{"name": "Hắc Y Tán Tu", "visual": "bandit", "hp": 340, "atk": 34, "tu_vi": 118, "stone": 52, "boss": false},
		],
		"boss": {"name": "Yêu Hồ Đại Tướng", "visual": "boss_fox", "hp": 2400, "atk": 76, "tu_vi": 850, "stone": 380, "color": Color("#fde047")},
	},
	"utrach": {
		"id": "utrach",
		"name": "U Trạch Quốc",
		"subtitle": "Vòng 1 · Thần Hồn",
		"biome": "swamp",
		"min_realm": 2,
		"width": 2200,
		"height": 1400,
		"portals": [
			{"x": 150.0, "y": 700.0, "target": "lacnguyen", "label": "← Lạc Nguyên Quốc"},
			{"x": 2050.0, "y": 700.0, "target": "xichmach", "label": "→ Xích Mạch Quốc"},
		],
		"enemies": [
			{"name": "Thi Âm Cốt Cung", "visual": "skeleton", "hp": 680, "atk": 62, "tu_vi": 240, "stone": 95, "boss": false},
			{"name": "U Minh Huyết Bức", "visual": "bat", "hp": 580, "atk": 56, "tu_vi": 210, "stone": 82, "boss": false},
		],
		"boss": {"name": "Thi Âm Ma Chủ", "visual": "boss_fox", "hp": 6200, "atk": 165, "tu_vi": 2200, "stone": 920, "color": Color("#c084fc")},
	},
	"xichmach": {
		"id": "xichmach",
		"name": "Xích Mạch Quốc",
		"subtitle": "Vòng 2 · Kim Đan",
		"biome": "volcano",
		"min_realm": 4,
		"width": 2200,
		"height": 1400,
		"portals": [
			{"x": 150.0, "y": 700.0, "target": "utrach", "label": "← U Trạch Quốc"},
			{"x": 2050.0, "y": 700.0, "target": "hanphach", "label": "→ Hàn Phách Quốc"},
		],
		"enemies": [
			{"name": "Dung Nham Thạch Yêu", "visual": "lava_golem", "hp": 1850, "atk": 135, "tu_vi": 680, "stone": 240, "boss": false},
			{"name": "Xích Viêm Ma Tướng", "visual": "fire_demon", "hp": 2200, "atk": 155, "tu_vi": 820, "stone": 300, "boss": false},
		],
		"boss": {"name": "Viêm Long Ma Tôn", "visual": "boss_volcano", "hp": 18000, "atk": 380, "tu_vi": 6800, "stone": 2400, "color": Color("#fb923c")},
	},
	"hanphach": {
		"id": "hanphach",
		"name": "Hàn Phách Quốc",
		"subtitle": "Vòng 3 · Nguyên Anh+",
		"biome": "snow",
		"min_realm": 6,
		"width": 2200,
		"height": 1400,
		"portals": [
			{"x": 150.0, "y": 700.0, "target": "xichmach", "label": "← Xích Mạch Quốc"},
		],
		"enemies": [
			{"name": "Hàn Băng Tuyết Linh", "visual": "ice_wraith", "hp": 5400, "atk": 310, "tu_vi": 2200, "stone": 680, "boss": false},
			{"name": "Tuyết Sơn Hộ Vệ", "visual": "thunder_guard", "hp": 6800, "atk": 360, "tu_vi": 2800, "stone": 840, "boss": false},
		],
		"boss": {"name": "Băng Phách Cửu Vĩ Tiên", "visual": "boss_fox", "hp": 52000, "atk": 840, "tu_vi": 19500, "stone": 6200, "color": Color("#56d6b0")},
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
