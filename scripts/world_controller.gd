class_name WorldController
extends Node2D

signal state_changed
signal toast_emitted(msg: String, tone: String)
signal interact_elder_requested

const LPC_DIR_TO_ROW: Array[int] = [2, 0, 1, 3] # 0=down, 1=up, 2=left, 3=right

const BIOME_PALETTES: Dictionary = {
	"bamboo": {
		"base": Color("#6f8b74"), "patch_a": Color("#65816b"), "patch_b": Color("#7a957e"),
		"accent_a": Color("#55705b"), "accent_b": Color("#93a993"),
		"path_base": Color("#979f96"), "path_edge": Color("#7e8980"),
		"prop_tint": Color(0.88, 0.92, 0.88), "weather": Color(0.98, 0.78, 0.84, 0.8),
	},
	"meadow": {
		"base": Color("#7e9372"), "patch_a": Color("#728867"), "patch_b": Color("#899d7d"),
		"accent_a": Color("#5f7455"), "accent_b": Color("#d1c7a3"),
		"path_base": Color("#a39986"), "path_edge": Color("#8a806e"),
		"prop_tint": Color(0.9, 0.92, 0.86), "weather": Color(0.96, 0.96, 0.82, 0.5),
	},
	"swamp": {
		"base": Color("#4b5259"), "patch_a": Color("#414950"), "patch_b": Color("#565d65"),
		"accent_a": Color("#36414a"), "accent_b": Color("#6d677a"),
		"path_base": Color("#636870"), "path_edge": Color("#4f555d"),
		"prop_tint": Color(0.75, 0.78, 0.84), "weather": Color(0.7, 0.65, 0.85, 0.55),
	},
	"volcano": {
		"base": Color("#4a3f40"), "patch_a": Color("#3e3436"), "patch_b": Color("#574a4b"),
		"accent_a": Color("#964734"), "accent_b": Color("#c26d43"),
		"path_base": Color("#5d5152"), "path_edge": Color("#463b3c"),
		"prop_tint": Color(0.85, 0.74, 0.7), "weather": Color(0.96, 0.74, 0.36, 0.82),
	},
	"snow": {
		"base": Color("#c7d2dc"), "patch_a": Color("#bac7d3"), "patch_b": Color("#d4dee7"),
		"accent_a": Color("#7b9ab5"), "accent_b": Color("#edf4f9"),
		"path_base": Color("#aebbc8"), "path_edge": Color("#95a5b5"),
		"prop_tint": Color(0.9, 0.94, 0.98), "weather": Color(1.0, 1.0, 1.0, 0.88),
	},
}

const LPC_ENEMY_TEXTURES: Dictionary = {
	"bandit": "res://assets/lpc/bandit.png",
	"skeleton": "res://assets/lpc/skeleton.png",
	"boss_fox": "res://assets/lpc/boss_fox.png",
}

const NA_MONSTER_TEXTURES: Dictionary = {
	"fox": "res://assets/na/monsters/fox.png",
	"wolf": "res://assets/na/monsters/wolf.png",
	"bat": "res://assets/na/monsters/bat.png",
	"lava_golem": "res://assets/na/monsters/lava.png",
	"fire_demon": "res://assets/na/monsters/flam.png",
	"ice_wraith": "res://assets/na/monsters/ice_wraith.png",
	"thunder_guard": "res://assets/na/monsters/dragon_guard.png",
	"boss_volcano": "res://assets/na/boss/boss_volcano.png",
	"boss_dragon": "res://assets/na/boss/boss_ice.png",
}

@onready var cam: Camera2D = $Camera2D

var ground_layer: Node2D
var formation_layer: Node2D
var ysort_layer: Node2D
var vfx_layer: Node2D
var weather_particles: CPUParticles2D

var logged_in: bool = false
var paused: bool = false
var elapsed_time: float = 0.0
var shake_amount: float = 0.0

var account: Dictionary = {}
var stats: Dictionary = {"max_hp": 140, "max_mp": 90, "atk": 16, "def": 4}
var current_map_id: String = "thanhvan"

# Player runtime state
var hero_root: Node2D
var hero_sprite: Sprite2D
var hero_sword: Sprite2D
var hero_name_label: Label
var hero_realm_label: Label
var hero_meditate_formation: FormationNode
var orbit_swords: Array[Sprite2D] = []

var player_pos: Vector2 = Vector2(420, 700)
var player_vel: Vector2 = Vector2.ZERO
var player_dir: int = 0 # 0=down, 1=up, 2=left, 3=right
var player_facing: int = 1
var player_walk_cycle: float = 0.0
var player_hp: float = 140.0
var player_mp: float = 90.0
var player_flying: bool = false
var player_meditating: bool = false
var player_auto_farm: bool = false
var player_ascend_timer: float = 0.0
var player_invuln_timer: float = 0.0
var player_attack_anim: float = 0.0
var skill_cds: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]

# World runtime collections
var solid_obstacles: Array[Dictionary] = []
var enemies: Array[Dictionary] = []
var projectiles: Array[Dictionary] = []
var loot_drops: Array[Dictionary] = []
var floating_texts: Array[Dictionary] = []
var target_enemy_uid: int = -1
var _next_uid: int = 1
var _respawn_timer: float = 0.0
var _boss_respawn_timer: float = 0.0
var _autosave_timer: float = 0.0
var _ground_cache: Dictionary = {}

func _ready() -> void:
	ground_layer = Node2D.new()
	ground_layer.z_index = -20
	add_child(ground_layer)

	formation_layer = Node2D.new()
	formation_layer.z_index = -5
	add_child(formation_layer)

	ysort_layer = Node2D.new()
	ysort_layer.y_sort_enabled = true
	add_child(ysort_layer)

	vfx_layer = Node2D.new()
	vfx_layer.z_index = 25
	add_child(vfx_layer)

	weather_particles = CPUParticles2D.new()
	weather_particles.z_index = 40
	weather_particles.amount = 48
	weather_particles.lifetime = 6.0
	weather_particles.preprocess = 4.0
	weather_particles.emission_shape = CPUParticles2D.EMISSION_SHAPE_RECTANGLE
	weather_particles.emission_rect_extents = Vector2(720, 20)
	weather_particles.direction = Vector2(0.25, 1.0)
	weather_particles.spread = 18.0
	weather_particles.gravity = Vector2(0, 8)
	weather_particles.initial_velocity_min = 38.0
	weather_particles.initial_velocity_max = 78.0
	weather_particles.scale_amount_min = 2.0
	weather_particles.scale_amount_max = 4.0
	add_child(weather_particles)

	_build_hero_nodes()
	load_map("thanhvan", false)

func _build_hero_nodes() -> void:
	hero_root = Node2D.new()
	hero_root.position = player_pos
	ysort_layer.add_child(hero_root)

	# Ground shadow
	var shadow := Polygon2D.new()
	var pts := PackedVector2Array()
	for i in range(16):
		var a := (float(i) / 16.0) * TAU
		pts.append(Vector2(cos(a) * 20.0, sin(a) * 7.5))
	shadow.polygon = pts
	shadow.color = Color(0.06, 0.08, 0.1, 0.42)
	hero_root.add_child(shadow)

	hero_sprite = Sprite2D.new()
	hero_sprite.texture = load("res://assets/lpc/tien.png")
	hero_sprite.hframes = 9
	hero_sprite.vframes = 4
	hero_sprite.scale = Vector2(1.5, 1.5)
	hero_sprite.position = Vector2(0, -42)
	hero_root.add_child(hero_sprite)

	hero_sword = Sprite2D.new()
	hero_sword.texture = load("res://assets/na/items/wpn_qingfeng.png")
	hero_sword.scale = Vector2(1.75, 1.75)
	hero_sword.position = Vector2(-28, -42)
	hero_root.add_child(hero_sword)

	hero_name_label = Label.new()
	hero_name_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hero_name_label.position = Vector2(-95, -104)
	hero_name_label.size = Vector2(190, 20)
	hero_name_label.add_theme_font_size_override("font_size", 13)
	hero_name_label.add_theme_color_override("font_color", Color.WHITE)
	hero_name_label.add_theme_color_override("font_outline_color", Color("#140d0a"))
	hero_name_label.add_theme_constant_override("outline_size", 4)
	hero_root.add_child(hero_name_label)

	hero_realm_label = Label.new()
	hero_realm_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	hero_realm_label.position = Vector2(-110, -120)
	hero_realm_label.size = Vector2(220, 18)
	hero_realm_label.add_theme_font_size_override("font_size", 11)
	hero_realm_label.add_theme_color_override("font_outline_color", Color("#140d0a"))
	hero_realm_label.add_theme_constant_override("outline_size", 4)
	hero_root.add_child(hero_realm_label)

	hero_meditate_formation = FormationNode.new()
	hero_meditate_formation.setup(130.0, Color("#56d6b0"), 1.3, 0.82)
	hero_meditate_formation.visible = false
	formation_layer.add_child(hero_meditate_formation)

func load_account(acc: Dictionary) -> void:
	account = acc.duplicate(true)
	logged_in = true
	paused = false
	stats = GameData.compute_stats(account)
	player_hp = float(stats["max_hp"])
	player_mp = float(stats["max_mp"])
	player_flying = false
	player_meditating = false
	player_auto_farm = false
	player_ascend_timer = 0.0
	skill_cds = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]

	var pdef: Dictionary = GameData.get_path_def(String(account["path"]))
	hero_sprite.texture = load(String(pdef["sprite"]))
	_refresh_hero_visuals()
	load_map(String(account.get("map_id", "thanhvan")), true)
	toast_emitted.emit("Chào mừng Đạo Hữu %s nhập thế!" % String(account["character_name"]), "gold")
	state_changed.emit()

func logout() -> void:
	save_now()
	logged_in = false
	paused = false
	player_auto_farm = false
	player_meditating = false
	hero_meditate_formation.visible = false
	load_map("thanhvan", false)
	state_changed.emit()

func save_now() -> void:
	if not logged_in or account.is_empty():
		return
	account["map_id"] = current_map_id
	SaveManager.upsert_account(account)

func _refresh_hero_visuals() -> void:
	if account.is_empty():
		return
	var realm: Dictionary = GameData.get_realm(int(account["realm_index"]))
	var pdef: Dictionary = GameData.get_path_def(String(account["path"]))
	hero_name_label.text = String(account["character_name"])
	hero_realm_label.text = "[%s · %s]" % [String(realm["short"]), String(pdef["name"])]
	hero_realm_label.add_theme_color_override("font_color", realm["color"])

	var equip: Dictionary = account.get("equipment", {})
	var wpn_id := String(equip.get("weapon", ""))
	if wpn_id == "":
		wpn_id = String(pdef["default_wpn"])
	var wpn_tex: Texture2D = load("res://assets/na/items/%s.png" % wpn_id)
	if wpn_tex != null:
		hero_sword.texture = wpn_tex

	# Rebuild orbiting spirit swords matching current realm!
	for sw in orbit_swords:
		sw.queue_free()
	orbit_swords.clear()
	var count: int = int(realm["swords"]) + (3 if player_ascend_timer > 0.0 else 0)
	for i in range(count):
		var sw := Sprite2D.new()
		sw.texture = hero_sword.texture
		sw.scale = Vector2(1.15, 1.15)
		sw.modulate = Color(1.0, 1.0, 1.0, 0.9)
		hero_root.add_child(sw)
		orbit_swords.append(sw)

func _get_biome_ground_texture(biome: String) -> ImageTexture:
	if _ground_cache.has(biome):
		return _ground_cache[biome]
	var pal: Dictionary = BIOME_PALETTES.get(biome, BIOME_PALETTES["bamboo"])
	var size := 256
	var img := Image.create(size, size, false, Image.FORMAT_RGBA8)
	img.fill(pal["base"])

	var rng := RandomNumberGenerator.new()
	rng.seed = hash(biome) + 2026

	# Soft organic low-contrast patches (zero harsh checkerboard!)
	for i in range(68):
		var px := rng.randi_range(0, 126) * 2
		var py := rng.randi_range(0, 126) * 2
		var pw := rng.randi_range(4, 16) * 2
		var ph := rng.randi_range(2, 6) * 2
		var col: Color = pal["patch_a"] if (i % 2 == 0) else pal["patch_b"]
		_fill_wrap_rect(img, px, py, pw, ph, col)

	if biome == "snow":
		# Delicate vertical ice-frost tufts inspired directly by Heaven's Relic!
		for i in range(44):
			var cx := rng.randi_range(2, 120) * 2
			var cy := rng.randi_range(8, 124) * 2
			var cnt := rng.randi_range(2, 4)
			for k in range(cnt):
				var bx := (cx + k * 4) % size
				var bh := rng.randi_range(3, 9) * 2
				_fill_wrap_rect(img, bx, cy - bh, 2, bh, pal["accent_a"])
				_fill_wrap_rect(img, bx, cy - bh, 2, maxi(2, int(bh * 0.45)), pal["accent_b"])
				_fill_wrap_rect(img, bx - 2, cy - 2, 6, 2, Color("#5e7e99"))
	elif biome == "volcano":
		for i in range(24):
			var cx := rng.randi_range(0, 120) * 2
			var cy := rng.randi_range(0, 124) * 2
			var ln := rng.randi_range(4, 12) * 2
			_fill_wrap_rect(img, cx, cy, ln, 2, pal["accent_a"])
			if i % 3 == 0:
				_fill_wrap_rect(img, cx + 2, cy, maxi(4, int(ln * 0.45)), 2, pal["accent_b"])
	else:
		for i in range(78):
			var cx := rng.randi_range(0, 124) * 2
			var cy := rng.randi_range(0, 124) * 2
			_fill_wrap_rect(img, cx, cy, 2, 4, pal["accent_a"])
			_fill_wrap_rect(img, cx + 4, cy + 2, 2, 4, pal["accent_a"])
			if i % 5 == 0:
				_fill_wrap_rect(img, cx + 2, cy - 2, 2, 2, pal["accent_b"])

	var tex := ImageTexture.create_from_image(img)
	_ground_cache[biome] = tex
	return tex

func _fill_wrap_rect(img: Image, x: int, y: int, w: int, h: int, col: Color) -> void:
	var sz := img.get_width()
	for dy in range(h):
		var yy := (y + dy + sz) % sz
		for dx in range(w):
			var xx := (x + dx + sz) % sz
			img.set_pixel(xx, yy, col)

func load_map(map_id: String, show_hero: bool = true) -> void:
	if not GameData.MAPS.has(map_id):
		map_id = "thanhvan"
	current_map_id = map_id
	var mdef: Dictionary = GameData.MAPS[map_id]
	var biome: String = String(mdef["biome"])
	var pal: Dictionary = BIOME_PALETTES[biome]
	var mw: float = float(mdef["width"])
	var mh: float = float(mdef["height"])

	# Clear old map nodes (keep hero_root and hero_meditate_formation!)
	for c in ground_layer.get_children():
		c.queue_free()
	for c in formation_layer.get_children():
		if c != hero_meditate_formation:
			c.queue_free()
	for c in ysort_layer.get_children():
		if c != hero_root:
			c.queue_free()
	for c in vfx_layer.get_children():
		c.queue_free()

	solid_obstacles.clear()
	enemies.clear()
	projectiles.clear()
	loot_drops.clear()
	floating_texts.clear()
	target_enemy_uid = -1

	# 1. Seamless GPU-tiled soft ground sprite (ZERO CPU lag!)
	var ground_spr := Sprite2D.new()
	ground_spr.texture = _get_biome_ground_texture(biome)
	ground_spr.texture_repeat = CanvasItem.TEXTURE_REPEAT_ENABLED
	ground_spr.centered = false
	ground_spr.region_enabled = true
	ground_spr.region_rect = Rect2(0, 0, mw, mh)
	ground_layer.add_child(ground_spr)

	# Soft temple stone road
	var road_edge := ColorRect.new()
	road_edge.color = pal["path_edge"]
	road_edge.position = Vector2(0, mh * 0.5 - 48)
	road_edge.size = Vector2(mw, 96)
	ground_layer.add_child(road_edge)

	var road := ColorRect.new()
	road.color = pal["path_base"]
	road.position = Vector2(0, mh * 0.5 - 42)
	road.size = Vector2(mw, 84)
	ground_layer.add_child(road)

	# 2. Safe zone plaza + Grand Xianxia Formation + Elder NPC (in Thanh Vân Tông)
	if mdef.has("safe_zone"):
		var sz: Dictionary = mdef["safe_zone"]
		var sz_pos := Vector2(float(sz["x"]), float(sz["y"]))
		var f := FormationNode.new()
		f.position = sz_pos
		f.setup(float(sz["r"]), Color("#4db894"), 0.35, 0.62)
		formation_layer.add_child(f)

	if mdef.has("npc"):
		var npc: Dictionary = mdef["npc"]
		_spawn_elder_npc(Vector2(float(npc["x"]), float(npc["y"])), String(npc["name"]))

	# 3. Portals
	for pt in mdef["portals"]:
		var ppos := Vector2(float(pt["x"]), float(pt["y"]))
		var pf := FormationNode.new()
		pf.position = ppos
		pf.setup(64.0, Color("#56d6b0"), 1.3, 0.85)
		formation_layer.add_child(pf)
		var lbl := Label.new()
		lbl.text = String(pt["label"]) + "\n[E] Truyền Tống"
		lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		lbl.position = ppos + Vector2(-90, -78)
		lbl.size = Vector2(180, 36)
		lbl.add_theme_font_size_override("font_size", 12)
		lbl.add_theme_color_override("font_color", Color("#fde047"))
		lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
		lbl.add_theme_constant_override("outline_size", 4)
		formation_layer.add_child(lbl)

	# 4. Biome trees, snow pines, cherry blossoms & Oriental shrines (GPU Sprite2D.modulate — 0 lag!)
	_populate_props(mdef, pal["prop_tint"])

	# 5. Spawn enemies & Boss
	for i in range(10):
		_spawn_random_enemy(mdef)
	_spawn_boss(mdef)

	# 6. Configure Weather CPUParticles2D
	weather_particles.color = pal["weather"]
	weather_particles.emitting = biome in ["snow", "bamboo", "volcano"]
	if biome == "volcano":
		weather_particles.direction = Vector2(0.1, -1.0)
		weather_particles.gravity = Vector2(0, -14)
	else:
		weather_particles.direction = Vector2(0.25, 1.0)
		weather_particles.gravity = Vector2(0, 8)

	# Place hero
	hero_root.visible = show_hero
	if mdef.has("safe_zone"):
		player_pos = Vector2(float(mdef["safe_zone"]["x"]) + 20.0, float(mdef["safe_zone"]["y"]) + 10.0)
	else:
		player_pos = Vector2(280.0, mh * 0.5)
	hero_root.position = player_pos

	cam.limit_left = 0
	cam.limit_top = 0
	cam.limit_right = int(mw)
	cam.limit_bottom = int(mh)
	cam.position = player_pos
	state_changed.emit()

func _spawn_elder_npc(pos: Vector2, npc_name: String) -> void:
	var n := Node2D.new()
	n.position = pos
	ysort_layer.add_child(n)

	var spr := Sprite2D.new()
	spr.texture = load("res://assets/lpc/elder.png")
	spr.hframes = 9
	spr.vframes = 4
	spr.frame = 2 * 9 # Down idle
	spr.scale = Vector2(1.48, 1.48)
	spr.position = Vector2(0, -42)
	n.add_child(spr)

	var lbl := Label.new()
	lbl.text = npc_name + "\n[E] Tiên Bảo Các"
	lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	lbl.position = Vector2(-100, -110)
	lbl.size = Vector2(200, 36)
	lbl.add_theme_font_size_override("font_size", 12)
	lbl.add_theme_color_override("font_color", Color("#fde047"))
	lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	lbl.add_theme_constant_override("outline_size", 4)
	n.add_child(lbl)

func _populate_props(mdef: Dictionary, tint: Color) -> void:
	var biome: String = String(mdef["biome"])
	var mw: float = float(mdef["width"])
	var mh: float = float(mdef["height"])
	var nature_tex: Texture2D = load("res://assets/na/tiles/TilesetNature.png")
	var house_tex: Texture2D = load("res://assets/na/tiles/TilesetHouse.png")

	# Oriental Shrine + Pavilion + Torii Gate in Thanh Vân Tông
	if biome == "bamboo" and mdef.has("safe_zone"):
		var sz: Dictionary = mdef["safe_zone"]
		var sx := float(sz["x"])
		var sy := float(sz["y"])
		_add_prop(house_tex, Rect2(192, 0, 64, 48), Vector2(sx - 10, sy - 115), 2.6, tint, 48.0)
		_add_prop(house_tex, Rect2(256, 0, 48, 48), Vector2(sx - 165, sy - 25), 2.4, tint, 38.0)
		_add_prop(house_tex, Rect2(0, 80, 32, 32), Vector2(sx + float(sz["r"]) + 16, sy), 2.5, tint, 0.0)
		_add_prop(nature_tex, Rect2(0, 288, 48, 48), Vector2(sx - 205, sy - 145), 2.0, tint, 20.0)
		_add_prop(nature_tex, Rect2(0, 288, 48, 48), Vector2(sx + 175, sy - 150), 2.0, tint, 20.0)

	var catalog := {
		"bamboo": [
			{"r": Rect2(32, 0, 32, 32), "s": 2.4, "rad": 18.0},
			{"r": Rect2(0, 32, 64, 48), "s": 1.9, "rad": 26.0},
			{"r": Rect2(0, 288, 48, 48), "s": 1.95, "rad": 20.0},
			{"r": Rect2(176, 128, 16, 48), "s": 2.1, "rad": 10.0},
		],
		"meadow": [
			{"r": Rect2(48, 288, 48, 48), "s": 1.95, "rad": 20.0},
			{"r": Rect2(144, 288, 48, 48), "s": 1.95, "rad": 20.0},
			{"r": Rect2(272, 160, 64, 48), "s": 1.7, "rad": 22.0},
		],
		"swamp": [
			{"r": Rect2(64, 0, 32, 32), "s": 2.4, "rad": 18.0},
			{"r": Rect2(0, 80, 64, 48), "s": 1.9, "rad": 26.0},
			{"r": Rect2(32, 224, 16, 16), "s": 2.4, "rad": 0.0},
		],
		"volcano": [
			{"r": Rect2(64, 0, 32, 32), "s": 2.4, "rad": 18.0},
			{"r": Rect2(272, 160, 64, 48), "s": 1.8, "rad": 24.0},
			{"r": Rect2(0, 224, 16, 16), "s": 2.5, "rad": 0.0},
		],
		"snow": [
			{"r": Rect2(128, 0, 32, 32), "s": 2.5, "rad": 18.0},
			{"r": Rect2(160, 0, 32, 32), "s": 2.5, "rad": 18.0},
			{"r": Rect2(128, 80, 64, 48), "s": 2.0, "rad": 28.0},
			{"r": Rect2(96, 288, 48, 48), "s": 1.95, "rad": 20.0},
			{"r": Rect2(16, 224, 16, 16), "s": 2.4, "rad": 0.0},
		],
	}
	var pool: Array = catalog.get(biome, catalog["bamboo"])
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(biome) * 17 + 99

	for i in range(62):
		var px := rng.randf_range(90.0, mw - 90.0)
		var py := rng.randf_range(110.0, mh - 110.0)
		if absf(py - mh * 0.5) < 95.0:
			continue
		if mdef.has("safe_zone"):
			var sz: Dictionary = mdef["safe_zone"]
			if Vector2(px, py).distance_to(Vector2(float(sz["x"]), float(sz["y"]))) < float(sz["r"]) + 60.0:
				continue
		var tpl: Dictionary = pool[rng.randi() % pool.size()]
		_add_prop(nature_tex, tpl["r"], Vector2(px, py), float(tpl["s"]), tint, float(tpl["rad"]))

func _add_prop(tex: Texture2D, reg: Rect2, pos: Vector2, sc: float, tint: Color, solid_rad: float) -> void:
	var n := Node2D.new()
	n.position = pos
	ysort_layer.add_child(n)

	var spr := Sprite2D.new()
	spr.texture = tex
	spr.region_enabled = true
	spr.region_rect = reg
	spr.scale = Vector2(sc, sc)
	spr.modulate = tint
	spr.position = Vector2(0, -reg.size.y * sc * 0.48)
	n.add_child(spr)

	if solid_rad > 0.0:
		solid_obstacles.append({"pos": pos, "r": solid_rad})

func _spawn_random_enemy(mdef: Dictionary) -> void:
	var list: Array = mdef["enemies"]
	var tpl: Dictionary = list[randi() % list.size()]
	var mw: float = float(mdef["width"])
	var mh: float = float(mdef["height"])
	var pos := Vector2(randf_range(760.0, mw - 240.0), randf_range(160.0, mh - 160.0))
	_create_enemy_entity(tpl, pos, false)

func _spawn_boss(mdef: Dictionary) -> void:
	var tpl: Dictionary = mdef["boss"]
	var pos := Vector2(float(mdef["width"]) - 360.0, float(mdef["height"]) * 0.5)
	_create_enemy_entity(tpl, pos, true)

func _create_enemy_entity(tpl: Dictionary, pos: Vector2, is_boss: bool) -> void:
	var uid := _next_uid
	_next_uid += 1
	var vis: String = String(tpl["visual"])
	var root := Node2D.new()
	root.position = pos
	ysort_layer.add_child(root)

	var spr := Sprite2D.new()
	var is_lpc := LPC_ENEMY_TEXTURES.has(vis)
	var is_boss_sheet := is_boss and not is_lpc
	var top_offset := 56.0

	if is_lpc:
		spr.texture = load(String(LPC_ENEMY_TEXTURES[vis]))
		spr.hframes = 9
		spr.vframes = 4
		spr.frame = 2 * 9
		var sc := 1.82 if is_boss else 1.44
		spr.scale = Vector2(sc, sc)
		spr.position = Vector2(0, -42.0 * (sc / 1.5))
		top_offset = 108.0 if is_boss else 82.0
	elif is_boss_sheet:
		spr.texture = load(String(NA_MONSTER_TEXTURES.get(vis, "res://assets/na/boss/boss_volcano.png")))
		spr.hframes = 5
		spr.vframes = 1
		spr.scale = Vector2(2.1, 2.1)
		spr.position = Vector2(0, -48)
		top_offset = 108.0
	else:
		spr.texture = load(String(NA_MONSTER_TEXTURES.get(vis, "res://assets/na/monsters/fox.png")))
		spr.hframes = 4
		spr.vframes = 4
		spr.scale = Vector2(2.4, 2.4)
		spr.position = Vector2(0, -20)
		top_offset = 50.0
	root.add_child(spr)

	var boss_form: FormationNode = null
	if is_boss:
		boss_form = FormationNode.new()
		boss_form.position = pos
		boss_form.setup(150.0, tpl.get("color", Color("#56d6b0")), -0.75, 0.72)
		formation_layer.add_child(boss_form)

	var bar_w := 92.0 if is_boss else 48.0
	var hp_bg := ColorRect.new()
	hp_bg.color = Color("#140d0a")
	hp_bg.position = Vector2(-bar_w * 0.5 - 1, -top_offset - 1)
	hp_bg.size = Vector2(bar_w + 2, 7 if is_boss else 5)
	root.add_child(hp_bg)

	var hp_fill := ColorRect.new()
	hp_fill.color = Color("#f59e0b") if is_boss else Color("#dc2626")
	hp_fill.position = Vector2(-bar_w * 0.5, -top_offset)
	hp_fill.size = Vector2(bar_w, 5 if is_boss else 3)
	root.add_child(hp_fill)

	var name_lbl := Label.new()
	name_lbl.text = String(tpl["name"])
	name_lbl.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	name_lbl.position = Vector2(-100, -top_offset - 20)
	name_lbl.size = Vector2(200, 18)
	name_lbl.add_theme_font_size_override("font_size", 12 if is_boss else 10)
	name_lbl.add_theme_color_override("font_color", Color("#fde047") if is_boss else Color.WHITE)
	name_lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	name_lbl.add_theme_constant_override("outline_size", 3)
	root.add_child(name_lbl)

	enemies.append({
		"uid": uid,
		"name": String(tpl["name"]),
		"visual": vis,
		"is_boss": is_boss,
		"is_lpc": is_lpc,
		"is_boss_sheet": is_boss_sheet,
		"root": root,
		"spr": spr,
		"hp_fill": hp_fill,
		"bar_w": bar_w,
		"boss_form": boss_form,
		"pos": pos,
		"home": pos,
		"hp": float(tpl["hp"]),
		"max_hp": float(tpl["hp"]),
		"atk": float(tpl["atk"]),
		"tu_vi": int(tpl["tu_vi"]),
		"stone": int(tpl["stone"]),
		"dir": 0,
		"anim": 0.0,
		"atk_cd": 0.8,
		"hit_flash": 0.0,
		"freeze": 0.0,
	})

func _process(delta: float) -> void:
	elapsed_time += delta
	if shake_amount > 0.0:
		shake_amount = maxf(0.0, shake_amount - delta * 24.0)

	# Keep ambient weather centered on camera
	weather_particles.position = cam.position + Vector2(0, -380)

	if not logged_in:
		# Peaceful camera pan over Thanh Vân Tông behind the Title Screen
		cam.position = Vector2(560.0 + sin(elapsed_time * 0.25) * 140.0, 680.0)
		return

	if paused:
		return

	_autosave_timer += delta
	if _autosave_timer >= 12.0:
		_autosave_timer = 0.0
		save_now()

	_update_player(delta)
	_update_enemies(delta)
	_update_projectiles(delta)
	_update_loot(delta)
	_update_floating_texts(delta)
	_update_respawns(delta)

	var shake_off := Vector2(randf_range(-shake_amount, shake_amount), randf_range(-shake_amount, shake_amount)) if shake_amount > 0.1 else Vector2.ZERO
	cam.position = player_pos + shake_off
	state_changed.emit()

func _update_player(delta: float) -> void:
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	var mw: float = float(mdef["width"])
	var mh: float = float(mdef["height"])

	for i in range(6):
		if skill_cds[i] > 0.0:
			skill_cds[i] = maxf(0.0, skill_cds[i] - delta)
	if player_invuln_timer > 0.0:
		player_invuln_timer = maxf(0.0, player_invuln_timer - delta)
	if player_attack_anim > 0.0:
		player_attack_anim = maxf(0.0, player_attack_anim - delta)
	if player_ascend_timer > 0.0:
		player_ascend_timer = maxf(0.0, player_ascend_timer - delta)
		if player_ascend_timer == 0.0:
			_refresh_hero_visuals()

	# Natural MP / HP regen + Meditation Tu Vi gain
	var mp_regen := 18.0 if player_meditating else 6.0
	var hp_regen := float(stats["max_hp"]) * (0.08 if player_meditating else 0.012)
	player_mp = minf(float(stats["max_mp"]), player_mp + mp_regen * delta)
	player_hp = minf(float(stats["max_hp"]), player_hp + hp_regen * delta)
	if player_meditating:
		account["tu_vi"] = int(account["tu_vi"]) + int(maxf(1.0, (2.0 + float(account["realm_index"])) * delta * 6.0))

	# Movement input (WASD / Arrow keys — 100% Keyboard!)
	var move := Vector2.ZERO
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP):
		move.y -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN):
		move.y += 1.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT):
		move.x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT):
		move.x += 1.0

	if move.length_squared() > 0.01:
		player_meditating = false
		move = move.normalized()
	elif player_auto_farm and not enemies.is_empty():
		var tgt := _find_nearest_enemy()
		if not tgt.is_empty():
			target_enemy_uid = int(tgt["uid"])
			var diff: Vector2 = tgt["pos"] - player_pos
			if diff.length() > 88.0:
				move = diff.normalized()
			else:
				_face_vec(diff)
				for s in [5, 4, 3, 1, 0]:
					if cast_skill(s):
						break

	var speed := 320.0 if player_flying else 225.0
	if player_ascend_timer > 0.0:
		speed *= 1.18
	player_vel = move * speed

	if move.length_squared() > 0.01:
		_face_vec(move)
		var next_pos := player_pos + player_vel * delta
		next_pos.x = clampf(next_pos.x, 42.0, mw - 42.0)
		next_pos.y = clampf(next_pos.y, 64.0, mh - 42.0)
		if not player_flying:
			for obs in solid_obstacles:
				var opos: Vector2 = obs["pos"]
				var min_d: float = float(obs["r"]) + 16.0
				var diff := next_pos - opos
				if diff.length() < min_d and diff.length() > 0.01:
					next_pos = opos + diff.normalized() * min_d
		player_pos = next_pos
		player_walk_cycle += delta * 10.0

	# Update Hero GPU visuals
	var hover := (20.0 + sin(elapsed_time * 6.0) * 4.0) if player_flying else ((7.0 + sin(elapsed_time * 4.0) * 2.0) if player_meditating else 0.0)
	var lunge := sin((player_attack_anim / 0.22) * PI) * 8.0 if player_attack_anim > 0.0 else 0.0
	var lunge_vec := Vector2.ZERO
	if player_dir == 3:
		lunge_vec.x = lunge
	elif player_dir == 2:
		lunge_vec.x = -lunge
	elif player_dir == 0:
		lunge_vec.y = lunge
	else:
		lunge_vec.y = -lunge

	hero_root.position = player_pos
	var lpc_row := LPC_DIR_TO_ROW[player_dir]
	var col := 0 if (player_flying or player_meditating or player_vel.length() < 10.0) else (1 + (int(player_walk_cycle) % 8))
	hero_sprite.frame = lpc_row * 9 + col
	hero_sprite.position = Vector2(0, -42.0 - hover) + lunge_vec
	hero_sprite.modulate = Color(1, 1, 1, 0.65) if (player_invuln_timer > 0.0 and int(elapsed_time * 22.0) % 2 == 0) else Color.WHITE

	# Floating vertical Spirit Sword (or horizontal under feet when Ngự Kiếm Phi Hành!)
	if player_flying:
		hero_sword.rotation = PI * 0.5
		hero_sword.position = Vector2(0, -hover + 4.0)
	else:
		hero_sword.rotation = 0.0
		hero_sword.position = Vector2(-player_facing * 29.0, -44.0 + sin(elapsed_time * 4.5) * 4.0) + lunge_vec * 1.4

	# Orbiting Spirit Swords
	for i in range(orbit_swords.size()):
		var ang := elapsed_time * (4.2 if player_ascend_timer > 0.0 else 2.1) + (float(i) / float(orbit_swords.size())) * TAU
		orbit_swords[i].position = Vector2(cos(ang) * 48.0, -38.0 - hover + sin(ang) * 22.0)
		orbit_swords[i].rotation = ang + PI * 0.5

	hero_meditate_formation.visible = player_meditating or player_ascend_timer > 0.0
	hero_meditate_formation.position = player_pos

func _face_vec(v: Vector2) -> void:
	if absf(v.x) > absf(v.y):
		player_dir = 3 if v.x > 0 else 2
		player_facing = 1 if v.x > 0 else -1
	else:
		player_dir = 0 if v.y > 0 else 1

func _find_nearest_enemy() -> Dictionary:
	var best: Dictionary = {}
	var best_d := 999999.0
	for e in enemies:
		var d := player_pos.distance_to(e["pos"])
		if d < best_d:
			best_d = d
			best = e
	return best

func _get_target_or_nearest() -> Dictionary:
	for e in enemies:
		if int(e["uid"]) == target_enemy_uid:
			return e
	return _find_nearest_enemy()

func cycle_target() -> void:
	if enemies.is_empty():
		target_enemy_uid = -1
		return
	var idx := -1
	for i in range(enemies.size()):
		if int(enemies[i]["uid"]) == target_enemy_uid:
			idx = i
			break
	target_enemy_uid = int(enemies[(idx + 1) % enemies.size()]["uid"])

func toggle_fly() -> void:
	player_flying = not player_flying
	player_meditating = false
	toast_emitted.emit("Ngự Kiếm Phi Hành: BẬT (+40% tốc độ)" if player_flying else "Hạ Kiếm xuống đất", "info")

func toggle_auto_farm() -> void:
	player_auto_farm = not player_auto_farm
	toast_emitted.emit("Tự Động Tu Luyện: BẬT" if player_auto_farm else "Tự Động Tu Luyện: TẮT", "info")

func use_elixir() -> void:
	var cnt := int(account.get("elixirs", 0))
	if cnt <= 0:
		toast_emitted.emit("Hết Hồi Nguyên Linh Đan! Hãy mua thêm ở Tiên Các [B].", "danger")
		return
	account["elixirs"] = cnt - 1
	player_hp = minf(float(stats["max_hp"]), player_hp + float(stats["max_hp"]) * 0.55)
	player_mp = minf(float(stats["max_mp"]), player_mp + float(stats["max_mp"]) * 0.55)
	VfxSprite.spawn(vfx_layer, "aura", player_pos + Vector2(0, -34))
	_spawn_floating_text(player_pos + Vector2(0, -64), "+Linh Đan!", Color("#86efac"))
	state_changed.emit()

func interact_nearby() -> void:
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	if mdef.has("npc"):
		var npc_pos := Vector2(float(mdef["npc"]["x"]), float(mdef["npc"]["y"]))
		if player_pos.distance_to(npc_pos) < 130.0:
			interact_elder_requested.emit()
			return
	for pt in mdef["portals"]:
		var ppos := Vector2(float(pt["x"]), float(pt["y"]))
		if player_pos.distance_to(ppos) < 110.0:
			teleport_to_map(String(pt["target"]))
			return

func teleport_to_map(target_id: String) -> void:
	var mdef: Dictionary = GameData.MAPS.get(target_id, {})
	if mdef.is_empty():
		return
	var req := int(mdef["min_realm"])
	if int(account["realm_index"]) < req:
		var rname := String(GameData.get_realm(req)["name"])
		toast_emitted.emit("Cảnh giới chưa đủ! Cần đạt %s để vào %s." % [rname, String(mdef["name"])], "danger")
		return
	load_map(target_id, true)
	toast_emitted.emit("Truyền tống đến %s!" % String(mdef["name"]), "gold")

func cast_skill(slot: int) -> bool:
	if not logged_in or paused or slot < 0 or slot >= 6:
		return false
	var pdef: Dictionary = GameData.get_path_def(String(account["path"]))
	var sdef: Dictionary = pdef["skills"][slot]
	if int(account["realm_index"]) < int(sdef["unlock"]):
		toast_emitted.emit("Chiêu %s mở khóa ở %s!" % [String(sdef["name"]), String(GameData.get_realm(int(sdef["unlock"]))["name"])], "danger")
		return false
	if skill_cds[slot] > 0.0:
		return false
	var mp_cost := float(sdef["mp"])
	if player_mp < mp_cost:
		return false

	var kind := String(sdef["kind"])
	if kind == "meditate":
		player_meditating = not player_meditating
		player_flying = false
		skill_cds[slot] = 0.8
		hero_meditate_formation.ring_color = sdef["color"]
		toast_emitted.emit("Kích hoạt %s — Hồi Linh Lực & tăng Tu Vi!" % String(sdef["name"]) if player_meditating else "Thu hồi trận pháp", "info")
		return true

	player_meditating = false
	player_mp -= mp_cost
	skill_cds[slot] = float(sdef["cd"])
	player_attack_anim = 0.22

	var atk_mult := float(sdef["mult"]) * (1.45 if player_ascend_timer > 0.0 else 1.0)
	var base_dmg := float(stats["atk"]) * atk_mult
	var tgt := _get_target_or_nearest()
	var aim_dir := Vector2(player_facing, 0)
	if not tgt.is_empty() and player_pos.distance_to(tgt["pos"]) < 480.0:
		aim_dir = (tgt["pos"] - player_pos).normalized()
		_face_vec(aim_dir)

	match kind:
		"slash", "claw", "circular_slash":
			VfxSprite.spawn(vfx_layer, kind, player_pos + aim_dir * 46.0 + Vector2(0, -24), aim_dir.angle())
			_damage_in_radius(player_pos + aim_dir * 52.0, 108.0, base_dmg, false, sdef["color"])
		"proj_ice", "proj_claw", "proj_fire":
			_spawn_projectile(player_pos + Vector2(0, -28), aim_dir, base_dmg, kind, sdef["color"])
		"sword_rain":
			var center: Vector2 = tgt["pos"] if not tgt.is_empty() else (player_pos + aim_dir * 130.0)
			_spawn_temp_formation(center, 125.0, sdef["color"], 1.4)
			for i in range(6):
				var a := (float(i) / 6.0) * TAU
				var p := center + Vector2(cos(a) * 68.0, sin(a) * 42.0)
				VfxSprite.spawn(vfx_layer, "water_pillar", p + Vector2(0, -34), 0.0, 0.85)
			_damage_in_radius(center, 150.0, base_dmg, false, sdef["color"])
			shake_amount = 6.0
		"ice_nova":
			_spawn_temp_formation(player_pos, 150.0, sdef["color"], 1.5)
			for i in range(6):
				var a := (float(i) / 6.0) * TAU
				VfxSprite.spawn(vfx_layer, "ice", player_pos + Vector2(cos(a) * 90.0, sin(a) * 56.0))
			_damage_in_radius(player_pos, 185.0, base_dmg, true, sdef["color"])
			shake_amount = 5.0
		"lightning":
			var center: Vector2 = tgt["pos"] if not tgt.is_empty() else (player_pos + aim_dir * 130.0)
			_spawn_temp_formation(center, 130.0, sdef["color"], 1.2)
			for i in range(4):
				var a := (float(i) / 4.0) * TAU + 0.4
				VfxSprite.spawn(vfx_layer, "thunder", center + Vector2(cos(a) * 52.0, sin(a) * 32.0 - 44.0))
			_damage_in_radius(center, 165.0, base_dmg, false, sdef["color"])
			shake_amount = 8.0
		"blink_crit":
			VfxSprite.spawn(vfx_layer, "circle_spark", player_pos + Vector2(0, -24))
			if not tgt.is_empty():
				player_pos = tgt["pos"] - aim_dir * 42.0
			else:
				player_pos += aim_dir * 160.0
			VfxSprite.spawn(vfx_layer, "claw", player_pos + aim_dir * 32.0 + Vector2(0, -24), aim_dir.angle(), 1.35)
			_damage_in_radius(player_pos + aim_dir * 32.0, 125.0, base_dmg * 1.25, false, sdef["color"])
			shake_amount = 7.0
		"lava_spike":
			var center: Vector2 = tgt["pos"] if not tgt.is_empty() else (player_pos + aim_dir * 130.0)
			_spawn_temp_formation(center, 135.0, sdef["color"], 1.3)
			for i in range(5):
				var a := (float(i) / 5.0) * TAU
				var p := center + Vector2(cos(a) * 58.0, sin(a) * 36.0)
				VfxSprite.spawn(vfx_layer, "rock_spike", p + Vector2(0, -18))
				VfxSprite.spawn(vfx_layer, "flam", p + Vector2(0, -32))
			_damage_in_radius(center, 160.0, base_dmg, false, sdef["color"])
			shake_amount = 7.0
		"tornado":
			_spawn_temp_formation(player_pos, 145.0, sdef["color"], 1.4)
			VfxSprite.spawn(vfx_layer, "boost", player_pos + Vector2(0, -26), 0.0, 1.4)
			VfxSprite.spawn(vfx_layer, "circle_orange", player_pos + Vector2(0, -14), 0.0, 1.5)
			_damage_in_radius(player_pos, 185.0, base_dmg, false, sdef["color"])
			shake_amount = 6.0
		"ascend":
			player_ascend_timer = 10.0
			_refresh_hero_visuals()
			_spawn_temp_formation(player_pos, 180.0, sdef["color"], 1.8)
			VfxSprite.spawn(vfx_layer, "explosion", player_pos + Vector2(0, -24), 0.0, 1.4)
			_damage_in_radius(player_pos, 220.0, base_dmg, false, sdef["color"])
			toast_emitted.emit("%s kích hoạt — Công +45%%, +3 Phi Kiếm (10s)!" % String(sdef["name"]), "realm")
			shake_amount = 9.0

	return true

func _spawn_temp_formation(pos: Vector2, r: float, col: Color, dur: float) -> void:
	var f := FormationNode.new()
	f.position = pos
	f.setup(r, col, 1.5, 0.85, dur)
	formation_layer.add_child(f)

func _spawn_projectile(pos: Vector2, dir: Vector2, dmg: float, kind: String, col: Color) -> void:
	var spr := Sprite2D.new()
	var tex_path := "res://assets/na/fx/proj_ice.png"
	var frames := 9
	if kind == "proj_fire":
		tex_path = "res://assets/na/fx/proj_fireball.png"
		frames = 4
	elif kind == "proj_claw":
		tex_path = "res://assets/na/fx/proj_shuriken.png"
		frames = 2
	spr.texture = load(tex_path)
	spr.hframes = frames
	spr.scale = Vector2(2.4, 2.4)
	spr.position = pos
	spr.rotation = dir.angle()
	vfx_layer.add_child(spr)
	projectiles.append({
		"spr": spr, "pos": pos, "vel": dir * 560.0, "dmg": dmg,
		"kind": kind, "col": col, "life": 1.1, "frames": frames,
	})

func _damage_in_radius(center: Vector2, radius: float, raw_dmg: float, freeze_hit: bool, col: Color) -> void:
	for i in range(enemies.size() - 1, -1, -1):
		var e := enemies[i]
		if center.distance_to(e["pos"]) <= radius:
			_hit_enemy(e, raw_dmg, freeze_hit, col)

func _hit_enemy(e: Dictionary, raw_dmg: float, freeze_hit: bool, col: Color) -> void:
	var is_crit := randf() < 0.22
	var dmg := raw_dmg * (1.65 if is_crit else randf_range(0.92, 1.08))
	e["hp"] = float(e["hp"]) - dmg
	e["hit_flash"] = 0.14
	if freeze_hit:
		e["freeze"] = 2.6
	var label := ("%d!" % int(dmg)) if is_crit else ("%d" % int(dmg))
	_spawn_floating_text(e["pos"] + Vector2(randf_range(-16, 16), -68), label, Color("#fde047") if is_crit else col)

	if String(account["path"]) == "ma":
		player_hp = minf(float(stats["max_hp"]), player_hp + dmg * 0.06)

	if float(e["hp"]) <= 0.0:
		_kill_enemy(e)

func _kill_enemy(e: Dictionary) -> void:
	VfxSprite.spawn(vfx_layer, "explosion", e["pos"] + Vector2(0, -24))
	account["tu_vi"] = int(account["tu_vi"]) + int(e["tu_vi"])
	account["spirit_stones"] = int(account["spirit_stones"]) + int(e["stone"])
	if bool(e["is_boss"]):
		account["boss_kills"] = int(account.get("boss_kills", 0)) + 1
		account["elixirs"] = int(account.get("elixirs", 0)) + 2
		_boss_respawn_timer = 18.0
		toast_emitted.emit("Hạ gục %s! +%d Tu Vi, +%d Linh Thạch, +2 Linh Đan!" % [String(e["name"]), int(e["tu_vi"]), int(e["stone"])], "gold")
	else:
		account["kills"] = int(account.get("kills", 0)) + 1
		_spawn_loot(e["pos"], int(e["stone"]))

	if e["boss_form"] != null:
		e["boss_form"].queue_free()
	e["root"].queue_free()
	enemies.erase(e)
	if int(e["uid"]) == target_enemy_uid:
		target_enemy_uid = -1

func _spawn_loot(pos: Vector2, stone_val: int) -> void:
	var cr := ColorRect.new()
	cr.color = Color("#56d6b0")
	cr.size = Vector2(8, 8)
	cr.position = pos - Vector2(4, 4)
	vfx_layer.add_child(cr)
	loot_drops.append({"node": cr, "pos": pos, "stone": maxi(2, int(stone_val * 0.25)), "life": 12.0})

func _update_enemies(delta: float) -> void:
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	var in_safe := false
	if mdef.has("safe_zone"):
		var sz: Dictionary = mdef["safe_zone"]
		in_safe = player_pos.distance_to(Vector2(float(sz["x"]), float(sz["y"]))) < float(sz["r"])

	for e in enemies:
		e["anim"] = float(e["anim"]) + delta
		if float(e["hit_flash"]) > 0.0:
			e["hit_flash"] = maxf(0.0, float(e["hit_flash"]) - delta)
		if float(e["freeze"]) > 0.0:
			e["freeze"] = maxf(0.0, float(e["freeze"]) - delta)

		var spr: Sprite2D = e["spr"]
		if float(e["hit_flash"]) > 0.0:
			spr.modulate = Color(2.4, 2.4, 2.4)
		elif float(e["freeze"]) > 0.0:
			spr.modulate = Color(0.55, 0.85, 1.35)
		else:
			spr.modulate = Color.WHITE

		var pos: Vector2 = e["pos"]
		var dist := pos.distance_to(player_pos)
		var moving := false

		if float(e["freeze"]) <= 0.0:
			if not in_safe and dist < (460.0 if bool(e["is_boss"]) else 310.0) and dist > 48.0:
				var dir := (player_pos - pos).normalized()
				var spd := 98.0 if bool(e["is_boss"]) else 86.0
				pos += dir * spd * delta
				moving = true
				if absf(dir.x) > absf(dir.y):
					e["dir"] = 3 if dir.x > 0 else 2
				else:
					e["dir"] = 0 if dir.y > 0 else 1
			elif not in_safe and dist <= 56.0:
				e["atk_cd"] = float(e["atk_cd"]) - delta
				if float(e["atk_cd"]) <= 0.0:
					e["atk_cd"] = 1.15
					if player_invuln_timer <= 0.0:
						var taken := maxf(2.0, float(e["atk"]) - float(stats["def"]) * 0.6)
						player_hp -= taken
						player_invuln_timer = 0.45
						_spawn_floating_text(player_pos + Vector2(0, -76), "-%d" % int(taken), Color("#f87171"))
						if player_hp <= 0.0:
							player_hp = float(stats["max_hp"])
							player_mp = float(stats["max_mp"])
							load_map("thanhvan", true)
							toast_emitted.emit("Trọng thương! Đã hộ tống về Thanh Vân Tông hồi phục.", "danger")
							return

		e["pos"] = pos
		e["root"].position = pos
		if e["boss_form"] != null:
			e["boss_form"].position = pos

		# Animate enemy sprite frame
		if bool(e["is_lpc"]):
			var row := LPC_DIR_TO_ROW[int(e["dir"])]
			var col := (1 + (int(float(e["anim"]) * 8.0) % 8)) if moving else 0
			spr.frame = row * 9 + col
		elif bool(e["is_boss_sheet"]):
			spr.frame = int(float(e["anim"]) * 6.0) % spr.hframes
		else:
			var row := int(float(e["anim"]) * 6.0) % 4
			spr.frame = row * 4 + int(e["dir"])

		# Update HP bar width
		var ratio := clampf(float(e["hp"]) / maxf(1.0, float(e["max_hp"])), 0.0, 1.0)
		e["hp_fill"].size.x = float(e["bar_w"]) * ratio

func _update_projectiles(delta: float) -> void:
	for i in range(projectiles.size() - 1, -1, -1):
		var pr := projectiles[i]
		pr["life"] = float(pr["life"]) - delta
		pr["pos"] = Vector2(pr["pos"]) + Vector2(pr["vel"]) * delta
		var spr: Sprite2D = pr["spr"]
		spr.position = pr["pos"]
		spr.frame = int(elapsed_time * 14.0) % int(pr["frames"])
		if String(pr["kind"]) == "proj_claw":
			spr.rotation += delta * 14.0

		var hit := false
		for e in enemies:
			if Vector2(pr["pos"]).distance_to(e["pos"]) < 42.0:
				_hit_enemy(e, float(pr["dmg"]), String(pr["kind"]) == "proj_ice", pr["col"])
				VfxSprite.spawn(vfx_layer, "explosion" if String(pr["kind"]) == "proj_fire" else "circle_spark", pr["pos"], 0.0, 0.75)
				hit = true
				break

		if hit or float(pr["life"]) <= 0.0:
			spr.queue_free()
			projectiles.remove_at(i)

func _update_loot(delta: float) -> void:
	for i in range(loot_drops.size() - 1, -1, -1):
		var l := loot_drops[i]
		l["life"] = float(l["life"]) - delta
		var pos: Vector2 = l["pos"]
		if pos.distance_to(player_pos) < 120.0:
			pos = pos.lerp(player_pos, clampf(delta * 8.0, 0.0, 1.0))
			l["pos"] = pos
		l["node"].position = pos + Vector2(-4, -4 + sin(elapsed_time * 5.0) * 3.0)
		if pos.distance_to(player_pos) < 26.0:
			account["spirit_stones"] = int(account["spirit_stones"]) + int(l["stone"])
			l["node"].queue_free()
			loot_drops.remove_at(i)
		elif float(l["life"]) <= 0.0:
			l["node"].queue_free()
			loot_drops.remove_at(i)

func _spawn_floating_text(pos: Vector2, txt: String, col: Color) -> void:
	var lbl := Label.new()
	lbl.text = txt
	lbl.position = pos
	lbl.add_theme_font_size_override("font_size", 15)
	lbl.add_theme_color_override("font_color", col)
	lbl.add_theme_color_override("font_outline_color", Color("#140d0a"))
	lbl.add_theme_constant_override("outline_size", 4)
	vfx_layer.add_child(lbl)
	floating_texts.append({"node": lbl, "life": 0.85, "max": 0.85})

func _update_floating_texts(delta: float) -> void:
	for i in range(floating_texts.size() - 1, -1, -1):
		var ft := floating_texts[i]
		ft["life"] = float(ft["life"]) - delta
		var lbl: Label = ft["node"]
		lbl.position.y -= 36.0 * delta
		lbl.modulate.a = clampf(float(ft["life"]) / float(ft["max"]), 0.0, 1.0)
		if float(ft["life"]) <= 0.0:
			lbl.queue_free()
			floating_texts.remove_at(i)

func _update_respawns(delta: float) -> void:
	var mdef: Dictionary = GameData.MAPS[current_map_id]
	var normal_count := 0
	var has_boss := false
	for e in enemies:
		if bool(e["is_boss"]):
			has_boss = true
		else:
			normal_count += 1
	if normal_count < 10:
		_respawn_timer += delta
		if _respawn_timer >= 2.2:
			_respawn_timer = 0.0
			_spawn_random_enemy(mdef)
	if not has_boss:
		_boss_respawn_timer -= delta
		if _boss_respawn_timer <= 0.0:
			_spawn_boss(mdef)
			toast_emitted.emit("Boss %s đã tái xuất!" % String(mdef["boss"]["name"]), "danger")

func can_breakthrough() -> bool:
	if account.is_empty():
		return false
	var idx := int(account["realm_index"])
	if idx >= GameData.REALMS.size() - 1:
		return false
	var req := int(GameData.get_realm(idx)["req"])
	return int(account["tu_vi"]) >= req

func attempt_breakthrough() -> bool:
	if not can_breakthrough():
		toast_emitted.emit("Tu Vi chưa đủ để đột phá cảnh giới!", "danger")
		return false
	var idx := int(account["realm_index"])
	var req := int(GameData.get_realm(idx)["req"])
	account["tu_vi"] = int(account["tu_vi"]) - req
	account["realm_index"] = idx + 1
	stats = GameData.compute_stats(account)
	player_hp = float(stats["max_hp"])
	player_mp = float(stats["max_mp"])
	_refresh_hero_visuals()
	_spawn_temp_formation(player_pos, 185.0, Color("#fde047"), 2.4)
	VfxSprite.spawn(vfx_layer, "thunder", player_pos + Vector2(0, -60), 0.0, 1.5)
	save_now()
	toast_emitted.emit("ĐỘT PHÁ THÀNH CÔNG! Tấn thăng %s!" % String(GameData.get_realm(idx + 1)["name"]), "realm")
	state_changed.emit()
	return true

func buy_or_equip_item(item_id: String) -> void:
	var it := GameData.get_item(item_id)
	if it.is_empty():
		return
	var slot := String(it["slot"])
	var owned: Array = account.get("owned_items", [])
	if slot == "elixir":
		var cost := int(it["cost"])
		if int(account["spirit_stones"]) < cost:
			toast_emitted.emit("Không đủ Linh Thạch!", "danger")
			return
		account["spirit_stones"] = int(account["spirit_stones"]) - cost
		account["elixirs"] = int(account.get("elixirs", 0)) + 3
		save_now()
		toast_emitted.emit("Đã mua +3 Hồi Nguyên Linh Đan!", "gold")
		state_changed.emit()
		return

	if not owned.has(item_id):
		var cost := int(it["cost"])
		if int(account["spirit_stones"]) < cost:
			toast_emitted.emit("Không đủ Linh Thạch để thỉnh %s!" % String(it["name"]), "danger")
			return
		account["spirit_stones"] = int(account["spirit_stones"]) - cost
		owned.append(item_id)
		account["owned_items"] = owned
		toast_emitted.emit("Đã mua & trang bị %s!" % String(it["name"]), "gold")
	else:
		toast_emitted.emit("Đã trang bị %s!" % String(it["name"]), "info")

	account["equipment"][slot] = item_id
	stats = GameData.compute_stats(account)
	player_hp = minf(player_hp, float(stats["max_hp"]))
	player_mp = minf(player_mp, float(stats["max_mp"]))
	_refresh_hero_visuals()
	save_now()
	state_changed.emit()
